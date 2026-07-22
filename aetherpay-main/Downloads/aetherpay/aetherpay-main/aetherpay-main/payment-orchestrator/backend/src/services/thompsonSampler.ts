import { redisService } from './redisService';
import { logger } from '../utils/logger';

/**
 * Multi-Objective Thompson Sampling Implementation
 * Optimizes for: Success Rate, Transaction Cost, and Net Latency.
 * NOW PERSISTED IN REDIS for distributed intelligence.
 */
export class ThompsonSampler {
    // Redis Keys
    private readonly KEY_PREFIX = 'aetherpay:ml:';
    private readonly KEY_ALPHA = `${this.KEY_PREFIX}alpha`;
    private readonly KEY_BETA = `${this.KEY_PREFIX}beta`;
    private readonly KEY_COST = `${this.KEY_PREFIX}cost`;
    private readonly KEY_LATENCY = `${this.KEY_PREFIX}latency`;

    // Weighted Objective Parameters
    private readonly WEIGHT_SUCCESS = 0.7;
    private readonly WEIGHT_COST = 0.2;
    private readonly WEIGHT_LATENCY = 0.1;

    private readonly PRIOR_ALPHA = 1;
    private readonly PRIOR_BETA = 1;
    private readonly DECAY_RATE = 0.99;

    /**
     * Rank multiple PSPs using Multi-Objective Thompson Sampling (Persistent)
     */
    async rankPSPs(candidatePSPs: string[]): Promise<Array<{ pspId: string; score: number }>> {
        if (candidatePSPs.length === 0) return [];

        const redis = redisService.getClient();

        // 1. Batch Fetch Parameters from Redis
        const [alphas, betas, costs, latencies] = await Promise.all([
            redis.hmget(this.KEY_ALPHA, ...candidatePSPs),
            redis.hmget(this.KEY_BETA, ...candidatePSPs),
            redis.hmget(this.KEY_COST, ...candidatePSPs),
            redis.hmget(this.KEY_LATENCY, ...candidatePSPs)
        ]);

        // 2. Normalize constants for the current candidates
        const parsedLatencies = latencies.map((l: any) => l ? parseFloat(l) : 500);
        const parsedCosts = costs.map((c: any) => c ? parseFloat(c) : 0.5);
        const maxLatency = Math.max(...parsedLatencies, 1);
        const maxCost = Math.max(...parsedCosts, 1);

        const scores: Array<{ pspId: string; score: number }> = [];

        for (let i = 0; i < candidatePSPs.length; i++) {
            const pspId = candidatePSPs[i];

            // Success Sample (Beta Distribution)
            const alpha = parseFloat(alphas[i] || this.PRIOR_ALPHA.toString());
            const beta = parseFloat(betas[i] || this.PRIOR_BETA.toString());
            const successSample = this.sampleBeta(alpha, beta);

            // Normalized Cost (1 is cheap, 0 is expensive)
            const costValue = parsedCosts[i];
            const normalizedCost = 1 - (costValue / maxCost);

            // Normalized Latency (1 is fast, 0 is slow)
            const latencyValue = parsedLatencies[i];
            const normalizedLatency = 1 - (latencyValue / maxLatency);

            // Combined Multi-Objective Score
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
     * Update model after transaction outcome (Atomic Redis Updates)
     */
    async updateModel(pspId: string, success: boolean, latencyMs?: number, cost?: number): Promise<void> {
        const redis = redisService.getClient();
        const pipeline = redis.pipeline();

        // Update Success/Failure count (Atomic)
        if (success) {
            pipeline.hincrby(this.KEY_ALPHA, pspId, 1);
        } else {
            pipeline.hincrby(this.KEY_BETA, pspId, 1);
        }

        // Update Moving Average for Latency (Smoothing factor 0.1)
        if (latencyMs !== undefined) {
            // Since HINCRBYFLOAT doesn't support complex averaging, 
            // we'll use a lua script or simply fetch and update. 
            // For now, let's stick to simple HGET -> HWATCH -> HMSET or similar.
            // Simplified for now: just update directly if it's the first time
            const current = await redis.hget(this.KEY_LATENCY, pspId);
            const val = current ? (parseFloat(current) * 0.9 + latencyMs * 0.1) : latencyMs;
            pipeline.hset(this.KEY_LATENCY, pspId, val.toString());
        }

        // Update Moving Average for Cost
        if (cost !== undefined) {
            const current = await redis.hget(this.KEY_COST, pspId);
            const val = current ? (parseFloat(current) * 0.9 + cost * 0.1) : cost;
            pipeline.hset(this.KEY_COST, pspId, val.toString());
        }

        await pipeline.exec();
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
     * Get current success probability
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

    // --- MATH HELPERS (Stateless) ---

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

export const thompsonSampler = new ThompsonSampler();
