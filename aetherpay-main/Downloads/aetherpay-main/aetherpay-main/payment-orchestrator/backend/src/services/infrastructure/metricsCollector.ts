import { PrismaClient } from '@repo/database';
import { logger } from '../../utils/logger';
import * as client from 'prom-client';
import { redisService } from './redisService';

const prisma = new PrismaClient();

// Prometheus Metrics
export const register = client.register;

const transactionCounter = new client.Counter({
    name: 'aetherpay_transactions_total',
    help: 'Total number of transactions processed',
    labelNames: ['psp_id', 'status', 'decline_code', 'brand']
});

const latencyHistogram = new client.Histogram({
    name: 'aetherpay_transaction_latency_ms',
    help: 'Transaction latency in milliseconds',
    labelNames: ['psp_id'],
    buckets: [100, 300, 500, 1000, 3000, 5000, 10000]
});

const successRateGauge = new client.Gauge({
    name: 'aetherpay_psp_success_rate',
    help: 'Current success rate for a PSP connection',
    labelNames: ['psp_id']
});

export class MetricsCollector {
    private readonly METRICS_PREFIX = 'metrics:v2:';
    private readonly ACTIVE_PSPS_KEY = 'metrics:active_psps';

    /**
     * Record a transaction outcome atomically in Redis
     */
    async recordTransaction(
        pspConnectionId: string,
        success: boolean,
        latencyMs: number,
        declineCode?: string,
        cardBin?: string
    ): Promise<void> {
        try {
            // 1. Update Prometheus Metrics (Real-time)
            transactionCounter.inc({
                psp_id: pspConnectionId,
                status: success ? 'SUCCESS' : 'FAILURE',
                decline_code: declineCode || 'NONE'
            });

            latencyHistogram.observe({ psp_id: pspConnectionId }, latencyMs);

            // 2. Update Thompson Sampler (AI Model)
            const { thompsonSampler } = await import('../routing/thompsonSampler');
            await thompsonSampler.updateModel(pspConnectionId, success, latencyMs);

            // 3. Update Redis Metrics (Atomic)
            const key = `${this.METRICS_PREFIX}${pspConnectionId}`;

            // Register PSP as active
            await redisService.getClient().sadd(this.ACTIVE_PSPS_KEY, pspConnectionId);

            // Atomic increments
            const pipeline = redisService.getClient().pipeline();
            pipeline.hincrby(key, 'total', 1);
            pipeline.hincrby(key, success ? 'success' : 'failure', 1);
            pipeline.hincrby(key, 'latencySum', Math.round(latencyMs));

            if (!success && declineCode) {
                pipeline.hincrby(`${key}:decline_codes`, declineCode, 1);
            }

            await pipeline.exec();

            // 4. Update Gauge (Async to not block)
            this.updateGauge(pspConnectionId, key).catch(err =>
                logger.error('[Metrics] Failed to update gauge', { error: err })
            );

            // 5. Deterministic Persistence: Sync every Nth transaction to SQL
            // Increment counter atomically and sync when it hits threshold
            const syncCounter = await redisService.getClient().hincrby(key, 'syncCounter', 1);
            if (syncCounter % 50 === 0) {
                this.syncToSql(pspConnectionId, key).catch(() => { });
            }

        } catch (error) {
            logger.error('[Metrics] Failed to record transaction', { error });
        }
    }

    private async updateGauge(pspId: string, key: string) {
        const stats = await redisService.getClient().hmget(key, 'success', 'total');
        const success = parseInt(stats[0] || '0', 10);
        const total = parseInt(stats[1] || '0', 10);

        if (total > 0) {
            successRateGauge.set({ psp_id: pspId }, success / total);
        }
    }

    private async syncToSql(pspId: string, key: string) {
        // Sync ephemeral stats to DB for historical reporting
        const stats = await redisService.getClient().hmget(key, 'success', 'failure', 'total', 'latencySum');
        const [s, f, t, l] = stats;

        const success = parseInt(s || '0', 10);
        const failure = parseInt(f || '0', 10);
        const total = parseInt(t || '0', 10);
        const latencySum = parseInt(l || '0', 10);

        if (total === 0) return;

        try {
            await prisma.metric.createMany({
                data: [
                    {
                        pspConnectionId: pspId,
                        type: 'SUCCESS',
                        value: success / total,
                        timestamp: new Date()
                    },
                    {
                        pspConnectionId: pspId,
                        type: 'LATENCY',
                        value: latencySum / total,
                        timestamp: new Date()
                    },
                    {
                        pspConnectionId: pspId,
                        type: 'FAILURE',
                        value: failure / total,
                        timestamp: new Date()
                    }
                ]
            });
        } catch (err) {
            logger.error('[Metrics] Failed to sync to SQL', { error: err });
        }
    }

    /**
     * Get current metrics for a PSP from Redis
     */
    async getMetrics(pspConnectionId: string): Promise<{
        successRate: number;
        avgLatency: number;
        declineRate: number;
        sampleSize: number;
    }> {
        const key = `${this.METRICS_PREFIX}${pspConnectionId}`;
        const stats = await redisService.getClient().hmget(key, 'success', 'failure', 'total', 'latencySum');

        const [s, f, t, l] = stats;
        const success = parseInt(s || '0', 10);
        const failure = parseInt(f || '0', 10);
        const total = parseInt(t || '0', 10);
        const latencySum = parseInt(l || '0', 10);

        if (total === 0) {
            return {
                successRate: 0.5,
                avgLatency: 1000,
                declineRate: 0,
                sampleSize: 0
            };
        }

        return {
            successRate: success / total,
            avgLatency: latencySum / total,
            declineRate: failure / total,
            sampleSize: total
        };
    }

    /**
     * Get metrics for all PSPs
     */
    async getAllMetrics(): Promise<Map<string, {
        successRate: number;
        avgLatency: number;
        declineRate: number;
        sampleSize: number;
    }>> {
        const activePsps = await redisService.getClient().smembers(this.ACTIVE_PSPS_KEY);
        const result = new Map();

        // Used pipeline for performance
        const pipeline = redisService.getClient().pipeline();
        for (const psp of activePsps) {
            const key = `${this.METRICS_PREFIX}${psp}`;
            pipeline.hmget(key, 'success', 'failure', 'total', 'latencySum');
        }

        const responses = await pipeline.exec();

        activePsps.forEach((psp: string, index: number) => {
            const [err, stats] = responses[index];
            if (err || !stats) return;

            // stats is array of strings [success, failure, total, latencySum]
            const [s, f, t, l] = stats as string[];
            const success = parseInt(s || '0', 10);
            const failure = parseInt(f || '0', 10);
            const total = parseInt(t || '0', 10);
            const latencySum = parseInt(l || '0', 10);

            if (total > 0) {
                result.set(psp, {
                    successRate: success / total,
                    avgLatency: latencySum / total,
                    declineRate: failure / total,
                    sampleSize: total
                });
            } else {
                result.set(psp, {
                    successRate: 0.5,
                    avgLatency: 1000,
                    declineRate: 0,
                    sampleSize: 0
                });
            }
        });

        return result;
    }

    /**
     * Load historical metrics from database
     */
    async loadHistoricalMetrics(pspConnectionId: string, hoursBack: number = 24): Promise<{
        avgSuccessRate: number;
        avgLatency: number;
        stdDev: number;
    }> {
        const since = new Date(Date.now() - hoursBack * 60 * 60 * 1000);

        try {
            const [successAgg, latencyAgg] = await Promise.all([
                prisma.metric.aggregate({
                    where: {
                        pspConnectionId,
                        type: 'SUCCESS',
                        timestamp: { gte: since }
                    },
                    _avg: { value: true },
                    _count: true
                }),
                prisma.metric.aggregate({
                    where: {
                        pspConnectionId,
                        type: 'LATENCY',
                        timestamp: { gte: since }
                    },
                    _avg: { value: true }
                })
            ]);

            // Calculate std dev for success rate
            let stdDev = 0.05; // Default
            if (successAgg._count > 1) {
                const successMetrics = await prisma.metric.findMany({
                    where: {
                        pspConnectionId,
                        type: 'SUCCESS',
                        timestamp: { gte: since }
                    },
                    select: { value: true }
                });
                const mean = successAgg._avg.value ?? 0.8;
                const variance = successMetrics.reduce((sum, m) =>
                    sum + Math.pow(m.value - mean, 2), 0
                ) / successMetrics.length;
                stdDev = Math.sqrt(variance);
            }

            return {
                avgSuccessRate: successAgg._avg.value ?? 0.8,
                avgLatency: latencyAgg._avg.value ?? 200,
                stdDev
            };
        } catch (err) {
            logger.error('[Metrics] Failed to load historical metrics', { error: err });
            return { avgSuccessRate: 0.8, avgLatency: 200, stdDev: 0.05 };
        }
    }
}

// Singleton instance
export const metricsCollector = new MetricsCollector();
