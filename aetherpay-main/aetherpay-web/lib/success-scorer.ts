import { prisma } from './prisma';
import { cache } from './cache-service';

export interface ScorerContext {
    merchantId: string;
    currency: string;
    cardBrand?: string;
}

export interface pspHealth {
    pspId: string;
    score: number; // 0-100
    successRate: number;
    totalTransactions: number;
    isDegraded: boolean;
}

export class SuccessScorer {
    /**
     * Calculates health scores for all provided PSP candidates.
     */
    static async getHealthScores(candidates: any[], context: ScorerContext): Promise<Record<string, pspHealth>> {
        const scores: Record<string, pspHealth> = {};

        // Run in parallel for speed, though cache handles serialization
        await Promise.all(candidates.map(async (psp) => {
            scores[psp.id] = await this.calculatePspScore(psp.id, context);
        }));

        return scores;
    }

    private static async calculatePspScore(pspId: string, context: ScorerContext): Promise<pspHealth> {
        const { currency, cardBrand } = context;

        // Cache Key: Specific to PSP + Currency + Brand
        const cacheKey = `psp_health:${pspId}:${currency}:${cardBrand || 'any'}`;

        return cache.getOrSet(cacheKey, async () => {
            // --- The Heavy Lifting (DB Queries) ---

            // 1. Fetch historical data (Limit to last 30 days)
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

            // Global stats for this PSP
            const globalStats = await prisma.transaction.groupBy({
                by: ['status'],
                where: {
                    pspConnectionId: pspId,
                    createdAt: { gte: thirtyDaysAgo }
                },
                _count: true
            });

            // Context-specific stats (Currency + Brand)
            const contextStats = await prisma.transaction.groupBy({
                by: ['status'],
                where: {
                    pspConnectionId: pspId,
                    currency,
                    cardBrand,
                    createdAt: { gte: thirtyDaysAgo }
                },
                _count: true
            });

            // 2. Calculate Success Rates
            const getRate = (stats: any[]) => {
                const completed = stats.find(s => s.status === 'COMPLETED')?._count || 0;
                const failed = stats.find(s => s.status === 'FAILED')?._count || 0;
                const total = completed + failed;
                return total === 0 ? 0.95 : completed / total;
            };

            const globalRate = getRate(globalStats);
            const specificRate = getRate(contextStats);
            const totalTx = globalStats.reduce((acc, s) => acc + s._count, 0);

            // 3. Degradation Check (Short-lived cache for circuit breaker)
            const cbCacheKey = `psp_degraded:${pspId}`;
            const isDegraded = await cache.getOrSet(cbCacheKey, async () => {
                const recentTxs = await prisma.transaction.findMany({
                    where: { pspConnectionId: pspId },
                    orderBy: { createdAt: 'desc' },
                    take: 3
                });
                const recentFailures = recentTxs.filter(tx => tx.status === 'FAILED').length;
                return recentFailures >= 3 && recentTxs.length >= 3;
            }, 30); // 30 second TTL for circuit breaker

            // 4. Final Scoring Logic
            let finalRate = contextStats.length > 0
                ? (globalRate * 0.4) + (specificRate * 0.6)
                : globalRate;

            if (isDegraded) finalRate *= 0.1;
            const score = Math.round(finalRate * 100);

            return {
                pspId,
                score,
                successRate: finalRate,
                totalTransactions: totalTx,
                isDegraded
            };
        }, 300); // 5 minute TTL for the full score
    }

    /**
     * Sorts candidates by their health score.
     */
    static sortCandidates(candidates: any[], healthMap: Record<string, pspHealth>): any[] {
        return [...candidates].sort((a, b) => {
            const scoreA = healthMap[a.id]?.score || 0;
            const scoreB = healthMap[b.id]?.score || 0;

            // Primary sort by score
            if (scoreB !== scoreA) {
                return scoreB - scoreA;
            }

            // Secondary sort by existing priority (ties)
            return (b.priority || 0) - (a.priority || 0);
        });
    }
}
