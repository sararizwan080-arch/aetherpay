import { metricsCollector } from './metricsCollector';
import { thompsonSampler } from './thompsonSampler';

interface RoutingContext {
    merchantId: string;
    amount: number;
    currency: string;
    cardBin?: string;
    country?: string;
    timeOfDay?: number;
}

interface SmartRoutingResult {
    pspId: string;
    confidence: number;
    reason: string;
    estimatedSuccessRate: number;
}

/**
 * Heuristic-Enhanced Routing Optimizer
 * Combines Thompson Sampling with context-aware scoring (NOT ML)
 */
export class RoutingOptimizer {
    /**
     * Select optimal PSP using heuristic scoring + Thompson Sampling
     */
    async selectOptimalPSP(
        candidatePSPs: string[],
        context: RoutingContext
    ): Promise<SmartRoutingResult> {
        // 1. Get real-time metrics for all candidates
        const metrics = metricsCollector.getAllMetrics();

        // 2. Update Thompson Sampler with latest data
        const updatePromises = candidatePSPs.map(pspId => {
            const pspMetrics = metrics.get(pspId);
            if (pspMetrics && pspMetrics.sampleSize > 0) {
                const successes = Math.round(pspMetrics.successRate * pspMetrics.sampleSize);
                const failures = pspMetrics.sampleSize - successes;
                return thompsonSampler.batchUpdate(pspId, successes, failures);
            }
            return Promise.resolve();
        });
        await Promise.all(updatePromises);

        // 3. Get Ranked Thompson Samples (Persistent)
        const thompsonScores = await thompsonSampler.rankPSPs(candidatePSPs);
        const thompsonMap = new Map(thompsonScores.map(s => [s.pspId, s.score]));

        // 4. Apply context-aware scoring (Bayesian Priors)
        const contextScores = await this.calculateContextScores(candidatePSPs, context);

        // 5. Combine Thompson Sampling with context
        const combinedScores = candidatePSPs.map(pspId => {
            const thompsonProb = thompsonMap.get(pspId) || 0.5;
            const contextScore = contextScores.get(pspId) || 0.5;

            // Weighted combination: 70% Thompson (Experience), 30% Context (Heuristics)
            const combinedScore = (thompsonProb * 0.7) + (contextScore * 0.3);

            return { pspId, score: combinedScore };
        });

        // 6. Select best PSP
        combinedScores.sort((a, b) => b.score - a.score);
        const best = combinedScores[0];

        // 6. Calculate confidence
        const secondBest = combinedScores[1];
        const confidence = secondBest ? (best.score - secondBest.score) : 1.0;

        // 7. Generate reason
        const reason = this.generateReason(best.pspId, context, metrics.get(best.pspId));

        return {
            pspId: best.pspId,
            confidence,
            reason,
            estimatedSuccessRate: best.score
        };
    }

    /**
     * Calculate context-aware scores for each PSP
     */
    private async calculateContextScores(
        pspIds: string[],
        context: RoutingContext
    ): Promise<Map<string, number>> {
        const scores = new Map<string, number>();

        for (const pspId of pspIds) {
            let score = 0.5; // Neutral baseline

            // BIN-based routing (if available)
            if (context.cardBin) {
                const binScore = await this.getBINScore(pspId, context.cardBin);
                score += binScore * 0.3;
            }

            // Geographic optimization
            if (context.country) {
                const geoScore = await this.getGeoScore(pspId, context.country);
                score += geoScore * 0.2;
            }

            // Amount-based optimization
            if (context.amount > 1000) {
                // High-value transactions: prioritize reliability
                const reliability = await thompsonSampler.getSuccessProbability(pspId);
                score += reliability * 0.3;
            } else {
                // Low-value: prioritize cost
                score += 0.2; // Simplified - would integrate cost data
            }

            // Time-of-day patterns
            if (context.timeOfDay !== undefined) {
                const timeScore = await this.getTimeScore(pspId, context.timeOfDay);
                score += timeScore * 0.2;
            }

            scores.set(pspId, Math.min(1.0, score));
        }

        return scores;
    }

    /**
     * Get BIN-specific performance score
     */
    private async getBINScore(pspId: string, cardBin: string): Promise<number> {
        const { binIntelligence } = await import('./binIntelligence');

        // Analyze the BIN
        const binInfo = binIntelligence.analyzeBIN(cardBin);

        // Check if this BIN has a preferred PSP
        if (binInfo.preferredPSP && pspId.includes(binInfo.preferredPSP)) {
            return 0.9; // High score for preferred PSP
        }

        // Regional matching: if PSP is optimized for BIN's country
        if (binInfo.country !== 'UNKNOWN') {
            // Check if PSP is regional specialist
            if (binInfo.country === 'BR' && pspId.includes('DLOCAL')) return 0.85;
            if (binInfo.country === 'NL' && pspId.includes('MOLLIE')) return 0.85;
            if (binInfo.country === 'US' && pspId.includes('STRIPE')) return 0.8;
        }

        // Issuer-specific optimization
        if (binInfo.issuer === 'AMEX' && pspId.includes('STRIPE')) {
            return 0.75; // Stripe handles Amex well
        }

        // TODO: Query actual BIN-specific metrics from database
        return 0.5; // Neutral score
    }

    /**
     * Get geographic performance score
     */
    private async getGeoScore(pspId: string, country: string): Promise<number> {
        // TODO: Query country-specific metrics
        // Simplified regional preferences
        const regionalPreferences: Record<string, Record<string, number>> = {
            'MOLLIE': { 'NL': 0.9, 'DE': 0.85, 'FR': 0.8 },
            'DLOCAL': { 'BR': 0.9, 'AR': 0.85, 'MX': 0.85 },
            'STRIPE': { 'US': 0.9, 'GB': 0.85 }
        };

        // Extract PSP type from ID (simplified)
        for (const [pspType, countries] of Object.entries(regionalPreferences)) {
            if (pspId.includes(pspType)) {
                return countries[country] || 0.5;
            }
        }

        return 0.5;
    }

    /**
     * Get time-of-day performance score
     */
    private async getTimeScore(pspId: string, hour: number): Promise<number> {
        // TODO: Query time-based metrics
        // For now, return neutral
        return 0.5;
    }

    /**
     * Generate human-readable routing reason
     */
    private generateReason(
        pspId: string,
        context: RoutingContext,
        metrics?: ReturnType<typeof metricsCollector.getMetrics>
    ): string {
        const reasons: string[] = [];

        if (metrics) {
            reasons.push(`${(metrics.successRate * 100).toFixed(1)}% success rate`);
            reasons.push(`${metrics.avgLatency.toFixed(0)}ms avg latency`);
        }

        if (context.country) {
            reasons.push(`optimized for ${context.country}`);
        }

        if (context.amount > 1000) {
            reasons.push('high-value reliability');
        }

        return reasons.length > 0 ? reasons.join(', ') : 'AI-selected optimal route';
    }

    /**
     * Detect PSP anomalies and auto-disable if needed
     */
    async detectAnomalies(pspId: string): Promise<{ isAnomaly: boolean; reason?: string }> {
        const current = metricsCollector.getMetrics(pspId);

        if (current.sampleSize < 10) {
            return { isAnomaly: false }; // Not enough data
        }

        const historical = await metricsCollector.loadHistoricalMetrics(pspId, 24);

        // Z-score test
        const zScore = (current.successRate - historical.avgSuccessRate) / historical.stdDev;

        if (zScore < -2) {
            return {
                isAnomaly: true,
                reason: `Success rate dropped to ${(current.successRate * 100).toFixed(1)}% (${Math.abs(zScore).toFixed(1)}σ below normal)`
            };
        }

        // Latency spike detection
        if (current.avgLatency > historical.avgLatency * 2) {
            return {
                isAnomaly: true,
                reason: `Latency spiked to ${current.avgLatency.toFixed(0)}ms (2x normal)`
            };
        }

        return { isAnomaly: false };
    }
}

// Singleton instance
export const routingOptimizer = new RoutingOptimizer();
