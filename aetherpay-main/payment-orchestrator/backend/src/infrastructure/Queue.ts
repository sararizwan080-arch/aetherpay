/**
 * Queue Service (BullMQ Wrapper)
 * 
 * Provides robust job queue functionality using Redis.
 * Handles event distribution and retries.
 * 
 * @module infrastructure/Queue
 */

import { Queue, Worker, QueueEvents } from 'bullmq';
import IORedis from 'ioredis';
import env from '../config/env';
import { logger } from '../utils/logger';

const redisConfig: any = {
    connection: new IORedis(env.REDIS_URL || 'redis://localhost:6379', {
        maxRetriesPerRequest: null // Required by BullMQ
    })
};

// Main Event Queue
export const eventQueue = new Queue('AetherPayEvents', redisConfig);

/**
 * Initialize Queue Worker
 * Processes jobs from the Redis queue.
 */
export const initWorker = (processor: (job: any) => Promise<void>) => {
    const worker = new Worker('AetherPayEvents', async job => {
        logger.debug(`Processing job ${job.id}: ${job.name}`);
        await processor(job);
    }, redisConfig);

    worker.on('completed', job => {
        logger.debug(`Job ${job.id} completed`);
    });

    worker.on('failed', (job, err) => {
        logger.error(`Job ${job?.id} failed`, { error: err.message });
    });

    return worker;
};
