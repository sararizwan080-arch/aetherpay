import prisma from '../config/db';
import { eventQueue } from '../infrastructure/Queue';
import { logger } from '../utils/logger';
import { redisService } from '../services/redisService';

const RELAY_LOCK_KEY = 'aetherpay:locks:outbox-relay';
const LOCK_TTL = 30000; // 30 seconds
const RELAY_INTERVAL_MS = 5000; // 5 seconds (Enterprise Grade latency)

/**
 * Start High-Frequency Outbox Relay
 */
export const startOutboxRelay = () => {
    logger.info(`🔄 Outbox Relay Worker started (Interval: ${RELAY_INTERVAL_MS}ms)`);

    // Use setInterval for simplicity in this Node process, 
    // or we could use BullMQ repeatable jobs if we had a dedicated relay queue.
    setInterval(async () => {
        const redis = redisService.getClient();

        // 🛡️ A+ REQUIREMENT: Distributed Locking
        // Prevents multiple instances from processing the same outbox events
        const lockAcquired = await redis.set(RELAY_LOCK_KEY, 'locked', 'PX', LOCK_TTL, 'NX');

        if (!lockAcquired) {
            return; // Another instance is already relaying
        }

        try {
            await runRelayCycle();
        } catch (error: any) {
            logger.error('Outbox Relay Cycle Failed', { error: error.message });
        } finally {
            // Optional: Release lock early or wait for TTL
            await redis.del(RELAY_LOCK_KEY);
        }
    }, RELAY_INTERVAL_MS);
};

async function runRelayCycle() {
    // 1. Find PENDING events older than 2s (give immediate relay a chance)
    const stuckEvents = await prisma.outboxEvent.findMany({
        where: {
            status: 'PENDING',
            createdAt: {
                lt: new Date(Date.now() - 2000)
            },
            attempts: { lt: 10 }
        },
        take: 100,
        orderBy: { createdAt: 'asc' }
    });

    if (stuckEvents.length === 0) return;

    logger.info(`[OutboxRelay] Processing ${stuckEvents.length} events...`);

    for (const event of stuckEvents) {
        try {
            // Push to Redis Queue for reliable asynchronous execution
            await eventQueue.add(event.type, event.payload, {
                jobId: `relay-${event.id}`, // Distributed deduplication
                attempts: 3,
                backoff: { type: 'exponential', delay: 1000 }
            });

            // Update DB Status
            await prisma.outboxEvent.update({
                where: { id: event.id },
                data: {
                    status: 'PROCESSED',
                    processedAt: new Date()
                }
            });
        } catch (error: any) {
            await prisma.outboxEvent.update({
                where: { id: event.id },
                data: {
                    attempts: { increment: 1 },
                    lastError: error.message
                }
            });
            logger.warn(`[OutboxRelay] Failed to relay event ${event.id}`, { error: error.message });
        }
    }
}
