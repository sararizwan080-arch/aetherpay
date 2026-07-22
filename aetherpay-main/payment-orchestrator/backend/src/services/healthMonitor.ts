/**
 * PSP Health Monitor
 * 
 * Real-time tracking of PSP health metrics for anomaly detection
 * and automatic failover.
 */
import prisma from '../config/db';
import { logger } from '../utils/logger';

// Health status thresholds
const THRESHOLDS = {
    HEALTHY: 0.95,      // >= 95% success rate
    DEGRADED: 0.85,     // >= 85% success rate
    CRITICAL: 0.70,     // >= 70% success rate (below = critical)
};

// Rolling window configuration
const WINDOW_SIZE_MS = 5 * 60 * 1000; // 5 minutes

export interface HealthStatus {
    pspConnectionId: string;
    status: 'HEALTHY' | 'DEGRADED' | 'CRITICAL';
    successRate: number;
    totalRequests: number;
    avgLatencyMs: number;
    lastUpdated: Date;
}

// In-memory buffer for real-time tracking (flushed to DB periodically)
interface MetricBuffer {
    requests: number;
    successes: number;
    failures: number;
    totalLatency: number;
}

class PSPHealthMonitor {
    private buffers: Map<string, MetricBuffer> = new Map();
    private flushInterval: NodeJS.Timeout | null = null;

    /**
     * Start the health monitor background job
     */
    start(): void {
        if (this.flushInterval) return;

        logger.info('Starting PSP health monitor');

        // Flush metrics to DB every minute
        this.flushInterval = setInterval(() => {
            this.flushMetrics().catch(err => {
                logger.error('Failed to flush health metrics', { error: err.message });
            });
        }, 60 * 1000);
    }

    /**
     * Stop the health monitor
     */
    stop(): void {
        if (this.flushInterval) {
            clearInterval(this.flushInterval);
            this.flushInterval = null;
        }
    }

    /**
     * Record a transaction result
     */
    record(pspConnectionId: string, success: boolean, latencyMs: number): void {
        let buffer = this.buffers.get(pspConnectionId);

        if (!buffer) {
            buffer = { requests: 0, successes: 0, failures: 0, totalLatency: 0 };
            this.buffers.set(pspConnectionId, buffer);
        }

        buffer.requests++;
        buffer.totalLatency += latencyMs;

        if (success) {
            buffer.successes++;
        } else {
            buffer.failures++;
        }
    }

    /**
     * Get current health status for all PSPs
     */
    async getAllStatus(): Promise<HealthStatus[]> {
        const recentMetrics = await prisma.pspHealthMetric.findMany({
            where: {
                windowEnd: { gte: new Date(Date.now() - WINDOW_SIZE_MS) },
            },
            orderBy: { windowEnd: 'desc' },
        });

        // Group by PSP and get latest
        const latestByPSP = new Map<string, HealthStatus>();

        for (const metric of recentMetrics) {
            if (!latestByPSP.has(metric.pspConnectionId)) {
                latestByPSP.set(metric.pspConnectionId, {
                    pspConnectionId: metric.pspConnectionId,
                    status: metric.status as 'HEALTHY' | 'DEGRADED' | 'CRITICAL',
                    successRate: metric.successRate,
                    totalRequests: metric.totalRequests,
                    avgLatencyMs: metric.avgLatencyMs,
                    lastUpdated: metric.createdAt,
                });
            }
        }

        // Merge with in-memory buffers for real-time accuracy
        for (const [pspId, buffer] of this.buffers) {
            if (buffer.requests > 0) {
                const successRate = buffer.successes / buffer.requests;
                const status = this.calculateStatus(successRate);
                const avgLatency = buffer.totalLatency / buffer.requests;

                const existing = latestByPSP.get(pspId);
                if (existing) {
                    // Combine with existing
                    existing.successRate = (existing.successRate + successRate) / 2;
                    existing.totalRequests += buffer.requests;
                    existing.status = this.calculateStatus(existing.successRate);
                    existing.lastUpdated = new Date();
                } else {
                    latestByPSP.set(pspId, {
                        pspConnectionId: pspId,
                        status,
                        successRate,
                        totalRequests: buffer.requests,
                        avgLatencyMs: avgLatency,
                        lastUpdated: new Date(),
                    });
                }
            }
        }

        return Array.from(latestByPSP.values());
    }

    /**
     * Get health status for a specific PSP
     */
    async getStatus(pspConnectionId: string): Promise<HealthStatus | null> {
        const allStatus = await this.getAllStatus();
        return allStatus.find(s => s.pspConnectionId === pspConnectionId) ?? null;
    }

    /**
     * Check if PSP is healthy enough to use
     */
    async isHealthy(pspConnectionId: string): Promise<boolean> {
        const status = await this.getStatus(pspConnectionId);
        if (!status) return true; // No data = assume healthy

        return status.status !== 'CRITICAL';
    }

    /**
     * Get healthy PSPs from a list
     */
    async filterHealthy(pspConnectionIds: string[]): Promise<string[]> {
        const allStatus = await this.getAllStatus();
        const statusMap = new Map(allStatus.map(s => [s.pspConnectionId, s]));

        return pspConnectionIds.filter(id => {
            const status = statusMap.get(id);
            return !status || status.status !== 'CRITICAL';
        });
    }

    /**
     * Flush in-memory metrics to database
     */
    private async flushMetrics(): Promise<void> {
        const now = new Date();
        const windowStart = new Date(now.getTime() - WINDOW_SIZE_MS);

        const promises: Promise<any>[] = [];

        for (const [pspConnectionId, buffer] of this.buffers) {
            if (buffer.requests === 0) continue;

            const successRate = buffer.successes / buffer.requests;
            const status = this.calculateStatus(successRate);
            const avgLatency = buffer.totalLatency / buffer.requests;

            promises.push(
                prisma.pspHealthMetric.create({
                    data: {
                        pspConnectionId,
                        windowStart,
                        windowEnd: now,
                        totalRequests: buffer.requests,
                        successCount: buffer.successes,
                        failureCount: buffer.failures,
                        avgLatencyMs: avgLatency,
                        successRate,
                        status,
                    },
                })
            );

            // Log status changes
            logger.info('PSP health metric flushed', {
                pspConnectionId,
                successRate: (successRate * 100).toFixed(1) + '%',
                status,
                requests: buffer.requests,
            });
        }

        await Promise.all(promises);

        // Clear buffers
        this.buffers.clear();
    }

    /**
     * Calculate status from success rate
     */
    private calculateStatus(successRate: number): 'HEALTHY' | 'DEGRADED' | 'CRITICAL' {
        if (successRate >= THRESHOLDS.HEALTHY) return 'HEALTHY';
        if (successRate >= THRESHOLDS.DEGRADED) return 'DEGRADED';
        return 'CRITICAL';
    }

    /**
     * Clean up old metrics (run daily)
     */
    async cleanupOldMetrics(retentionDays: number = 30): Promise<number> {
        const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);

        const result = await prisma.pspHealthMetric.deleteMany({
            where: { windowEnd: { lt: cutoff } },
        });

        logger.info('Cleaned up old health metrics', { deleted: result.count });
        return result.count;
    }
}

export const healthMonitor = new PSPHealthMonitor();
