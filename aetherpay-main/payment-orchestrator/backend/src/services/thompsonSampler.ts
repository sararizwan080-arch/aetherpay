import { redisService } from './redisService';
import { logger } from '../utils/logger';

/**
 * Multi-Objective Thompson Sampling — Heuristic-Enhanced PSP Ranking
 *
 * Optimizes for: Success Rate (Beta distribution), Transaction Cost, and Latency.
 * Persisted in Redis with per-merchant key segmentation.
 *
 * NOTE: This is a statistical optimization heuristic (Thompson Sampling),
 * not a machine learning model. It adapts to observed outcomes but doesn't
 * learn feature representations.
 */

// Lua script for atomic moving-average update (prevents race conditions)
const MOVING_AVG_LUA = `
local key = KEYS[1]
local field = ARGV[1]
local newValue = tonumber(ARGV[2])
local smoothing = tonumber(ARGV[3])
local current = redis.call('HGET', key, field)
local result
if current then
    result = tonumber(current) * (1 - smoothing) + newValue * smoothing
else
    result = newValue
end
redis.call('HSET', key, field, tostring(result))
return tostring(result)
`;

export class ThompsonSampler {
    private readonly KEY_PREFIX: string;

    // Weighted Objective Parameters
    private readonly WEIGHT_SUCCESS = 0.7;
    private readonly WEIGHT_COST = 0.2;
    private readonly WEIGHT_LATENCY = 0.1;

    private readonly PRIOR_ALPHA = 1;
    private readonly PRIOR_BETA = 1;
    private readonly SMOOTHING_FACTOR = 0.1;

    /**
     * @param merchantId — Optional per-merchant segmentation. If omitted, uses global model.
     */
    constructor(private readonly merchantId?: string) {
        const segment = merchantId ? `merchant:${merchantId}` : 'global';
        this.KEY_PREFIX = `aetherpay:ts:${segment}:`;
    }

    private get KEY_ALPHA() { return `${this.KEY_PREFIX}alpha`; }
    private get KEY_BETA() { return `${this.KEY_PREFIX}beta`; }
    private get KEY_COST() { return `${this.KEY_PREFIX}cost`; }
    private get KEY_LATENCY() { return `${this.KEY_PREFIX}latency`; }

    /**
     * Rank multiple PSPs using Multi-Objective Thompson Sampling
     */
    async rankPSPs(candidatePSPs: string[]): Promise<Array<{ pspId: string; score: number }>> {
        if (candidatePSPs.length === 0) return [];

        const redis = redisService.getClient();

        const [alphas, betas, costs, latencies] = await Promise.all([
            redis.hmget(this.KEY_ALPHA, ...candidatePSPs),
            redis.hmget(this.KEY_BETA, ...candidatePSPs),
            redis.hmget(this.KEY_COST, ...candidatePSPs),
            redis.hmget(this.KEY_LATENCY, ...candidatePSPs)
        ]);

        const parsedLatencies = latencies.map((l: string | null) => l ? parseFloat(l) : 500);
        const parsedCosts = costs.map((c: string | null) => c ? parseFloat(c) : 0.5);
        const maxLatency = Math.max(...parsedLatencies, 1);
        const maxCost = Math.max(...parsedCosts, 1);

        const scores: Array<{ pspId: string; score: number }> = [];

        for (let i = 0; i < candidatePSPs.length; i++) {
            const pspId = candidatePSPs[i];

            const alpha = parseFloat(alphas[i] || this.PRIOR_ALPHA.toString());
            const beta = parseFloat(betas[i] || this.PRIOR_BETA.toString());
            const successSample = this.sampleBeta(alpha, beta);

            const normalizedCost = 1 - (parsedCosts[i] / maxCost);
            const normalizedLatency = 1 - (parsedLatencies[i] / maxLatency);

            const score = (successSample * this.WEIGHT_SUCCESS) +
                (normalizedCost * this.WEIGHT_COST) +
                (normalizedLatency * this.WEIGHT_LATENCY);

            scores.push({ pspId, score });
        }

        return scores.sort((a, b) => b.score - a.score);
    }

    /**
     * Select the best PSP using Multi-Objective Thompson Sampling
     */
    async selectPSP(candidatePSPs: string[]): Promise<{ pspId: string; confidence: number }> {
        const ranked = await this.rankPSPs(candidatePSPs);
        if (ranked.length === 0) {
            return { pspId: '', confidence: 0 };
        }

        const best = ranked[0];
        const secondBestScore = ranked.length > 1 ? ranked[1].score : 0;
        const confidence = best.score - secondBestScore;

        return { pspId: best.pspId, confidence };
    }

    /**
     * Update model after transaction outcome.
     * Uses atomic Lua scripts for moving-average updates to prevent race conditions.
     */
    async updateModel(pspId: string, success: boolean, latencyMs?: number, cost?: number): Promise<void> {
        const redis = redisService.getClient();
        const pipeline = redis.pipeline();

        // Success/failure counts are already atomic via HINCRBY
        if (success) {
            pipeline.hincrby(this.KEY_ALPHA, pspId, 1);
        } else {
            pipeline.hincrby(this.KEY_BETA, pspId, 1);
        }

        await pipeline.exec();

        // Moving averages use Lua scripts for atomic read-modify-write
        const luaPromises: Promise<unknown>[] = [];

        if (latencyMs !== undefined) {
            luaPromises.push(
                redis.eval(MOVING_AVG_LUA, 1, this.KEY_LATENCY, pspId, latencyMs.toString(), this.SMOOTHING_FACTOR.toString())
            );
        }

        if (cost !== undefined) {
            luaPromises.push(
                redis.eval(MOVING_AVG_LUA, 1, this.KEY_COST, pspId, cost.toString(), this.SMOOTHING_FACTOR.toString())
            );
        }

        if (luaPromises.length > 0) {
            await Promise.all(luaPromises);
        }
    }

    /**
     * Batch update from historical data
     */
    async batchUpdate(pspId: string, successes: number, failures: number): Promise<void> {
        const redis = redisService.getClient();
        await Promise.all([
            redis.hincrby(this.KEY_ALPHA, pspId, successes),
            redis.hincrby(this.KEY_BETA, pspId, failures)
        ]);
    }

    /**
     * Get current success probability (mean of Beta distribution)
     */
    async getSuccessProbability(pspId: string): Promise<number> {
        const redis = redisService.getClient();
        const [alphaStr, betaStr] = await Promise.all([
            redis.hget(this.KEY_ALPHA, pspId),
            redis.hget(this.KEY_BETA, pspId)
        ]);

        const alpha = parseFloat(alphaStr || this.PRIOR_ALPHA.toString());
        const beta = parseFloat(betaStr || this.PRIOR_BETA.toString());

        return alpha / (alpha + beta);
    }

    // --- MATH HELPERS (Stateless, pure functions) ---

    private sampleBeta(alpha: number, beta: number): number {
        const x = this.sampleGamma(alpha);
        const y = this.sampleGamma(beta);
        return x / (x + y);
    }

    private sampleGamma(shape: number, scale: number = 1): number {
        if (shape < 1) {
            return this.sampleGamma(shape + 1, scale) * Math.pow(Math.random(), 1 / shape);
        }
        const d = shape - 1 / 3;
        const c = 1 / Math.sqrt(9 * d);
        while (true) {
            let x, v;
            do {
                x = this.sampleNormal(0, 1);
                v = 1 + c * x;
            } while (v <= 0);
            v = v * v * v;
            const u = Math.random();
            if (u < 1 - 0.0331 * x * x * x * x) return d * v * scale;
            if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v * scale;
        }
    }

    private sampleNormal(mean: number = 0, stdDev: number = 1): number {
        const u1 = Math.random();
        const u2 = Math.random();
        const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
        return z0 * stdDev + mean;
    }
}

/** Global singleton — used when no merchant-specific sampler is needed */
export const thompsonSampler = new ThompsonSampler();

/** Factory for per-merchant samplers */
export function createMerchantSampler(merchantId: string): ThompsonSampler {
    return new ThompsonSampler(merchantId);
}
