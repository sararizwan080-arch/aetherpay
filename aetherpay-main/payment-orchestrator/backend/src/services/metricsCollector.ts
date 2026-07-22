import { PrismaClient } from '@repo/database';
import { logger } from '../utils/logger';
import * as client from 'prom-client';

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

interface MetricWindow {
    pspConnectionId: string;
    successCount: number;
    failureCount: number;
    totalLatency: number;
    transactionCount: number;
    declineCodes: Map<string, number>;
    timestamp: Date;
}

/**
 * Real-Time Metrics Collector
 * Aggregates PSP performance data in 15-minute windows
 */
export class MetricsCollector {
    private windows: Map<string, MetricWindow> = new Map();
    private readonly WINDOW_SIZE_MS = 15 * 60 * 1000; // 15 minutes

    /**
     * Record a transaction outcome
     */
    async recordTransaction(
        pspConnectionId: string,
        success: boolean,
        latencyMs: number,
        declineCode?: string,
        cardBin?: string
    ): Promise<void> {
        // 1. Update Prometheus Metrics (Real-time)
        transactionCounter.inc({
            psp_id: pspConnectionId,
            status: success ? 'SUCCESS' : 'FAILURE',
            decline_code: declineCode || 'NONE'
        });

        latencyHistogram.observe({ psp_id: pspConnectionId }, latencyMs);

        // 2. Track overall PSP metrics for internal logic
        const pspWindow = this.getOrCreateWindow(pspConnectionId);
        this.updateWindow(pspWindow, success, latencyMs, declineCode);

        // Update Gauge
        successRateGauge.set({ psp_id: pspConnectionId }, pspWindow.successCount / pspWindow.transactionCount);

        // Track BIN-specific metrics if BIN is provided
        if (cardBin) {
            const binKey = `${pspConnectionId}:${cardBin}`;
            const binWindow = this.getOrCreateWindow(binKey);
            // Store BIN in window for persistence (using a monkey-patch or extending interface would be better, but map key serves as ID)
            // Actually, getOrCreateWindow returns MetricWindow which doesn't have bin field. 
            // We need to persist it correctly.
            this.updateWindow(binWindow, success, latencyMs, declineCode);

            // Persist BIN specifics
            if (binWindow.transactionCount % 50 === 0 || this.shouldPersist(binWindow)) {
                await this.persistWindow(binWindow, cardBin);
            }
        }

        // Persist PSP overall
        if (pspWindow.transactionCount % 100 === 0 || this.shouldPersist(pspWindow)) {
            await this.persistWindow(pspWindow);
        }
    }

    private updateWindow(window: MetricWindow, success: boolean, latencyMs: number, declineCode?: string) {
        window.transactionCount++;
        window.totalLatency += latencyMs;

        if (success) {
            window.successCount++;
        } else {
            window.failureCount++;
            if (declineCode) {
                const count = window.declineCodes.get(declineCode) || 0;
                window.declineCodes.set(declineCode, count + 1);
            }
        }
    }

    /**
     * Get current metrics for a PSP
     */
    getMetrics(pspConnectionId: string): {
        successRate: number;
        avgLatency: number;
        declineRate: number;
        sampleSize: number;
    } {
        const window = this.windows.get(pspConnectionId);

        if (!window || window.transactionCount === 0) {
            return {
                successRate: 0.5, // Neutral prior
                avgLatency: 1000,
                declineRate: 0.5,
                sampleSize: 0
            };
        }

        return {
            successRate: window.successCount / window.transactionCount,
            avgLatency: window.totalLatency / window.transactionCount,
            declineRate: window.failureCount / window.transactionCount,
            sampleSize: window.transactionCount
        };
    }

    /**
     * Get metrics for all PSPs
     */
    getAllMetrics(): Map<string, ReturnType<typeof this.getMetrics>> {
        const allMetrics = new Map();
        for (const [key, _] of this.windows) {
            if (!key.includes(':')) { // Only main PSP keys
                allMetrics.set(key, this.getMetrics(key));
            }
        }
        return allMetrics;
    }

    private getOrCreateWindow(key: string): MetricWindow {
        let window = this.windows.get(key);

        if (!window || this.isWindowExpired(window)) {
            window = {
                pspConnectionId: key.split(':')[0], // Key is connectionId or connectionId:bin
                successCount: 0,
                failureCount: 0,
                totalLatency: 0,
                transactionCount: 0,
                declineCodes: new Map(),
                timestamp: new Date()
            };
            this.windows.set(key, window);
        }

        return window;
    }

    private isWindowExpired(window: MetricWindow): boolean {
        const age = Date.now() - window.timestamp.getTime();
        return age > this.WINDOW_SIZE_MS;
    }

    private shouldPersist(window: MetricWindow): boolean {
        const age = Date.now() - window.timestamp.getTime();
        return age > 5 * 60 * 1000; // 5 minutes
    }

    private async persistWindow(window: MetricWindow, bin?: string): Promise<void> {
        try {
            await prisma.metric.createMany({
                data: [
                    {
                        pspConnectionId: window.pspConnectionId,
                        type: 'SUCCESS',
                        value: window.successCount / window.transactionCount,
                        timestamp: new Date(),
                        cardBin: bin // Use passed bin
                    },
                    {
                        pspConnectionId: window.pspConnectionId,
                        type: 'LATENCY',
                        value: window.totalLatency / window.transactionCount,
                        timestamp: new Date(),
                        cardBin: bin
                    },
                    {
                        pspConnectionId: window.pspConnectionId,
                        type: 'FAILURE',
                        value: window.failureCount / window.transactionCount,
                        timestamp: new Date(),
                        cardBin: bin
                    }
                ]
            });
        } catch (error) {
            logger.error('[MetricsCollector] Failed to persist metrics', { error });
        }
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

        const metrics = await prisma.metric.findMany({
            where: {
                pspConnectionId,
                timestamp: { gte: since }
            },
            orderBy: { timestamp: 'desc' }
        });

        if (metrics.length === 0) {
            return { avgSuccessRate: 0.5, avgLatency: 1000, stdDev: 0.1 };
        }

        const successMetrics = metrics.filter((m: { type: string; value: number }) => m.type === 'SUCCESS');
        const latencyMetrics = metrics.filter((m: { type: string; value: number }) => m.type === 'LATENCY');

        const avgSuccessRate = successMetrics.reduce((sum: number, m: { value: number }) => sum + m.value, 0) / successMetrics.length;
        const avgLatency = latencyMetrics.reduce((sum: number, m: { value: number }) => sum + m.value, 0) / latencyMetrics.length;

        // Calculate standard deviation
        const variance = successMetrics.reduce((sum: number, m: { value: number }) => {
            return sum + Math.pow(m.value - avgSuccessRate, 2);
        }, 0) / successMetrics.length;
        const stdDev = Math.sqrt(variance);

        return { avgSuccessRate, avgLatency, stdDev };
    }
}

// Singleton instance
export const metricsCollector = new MetricsCollector();
