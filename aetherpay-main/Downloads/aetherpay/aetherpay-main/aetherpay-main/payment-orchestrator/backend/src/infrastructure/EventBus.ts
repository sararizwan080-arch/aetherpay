/**
 * Event Bus (Pub/Sub)
 * 
 * Centralized event hub to decouple services.
 * Uses Node.js EventEmitter for asynchronous message passing.
 * 
 * @module infrastructure/EventBus
 */

import { EventEmitter } from 'events';
import { logger } from '../utils/logger';
import { eventQueue } from './Queue';

class EventBus extends EventEmitter {
    constructor() {
        super();
        this.on('error', (error) => {
            logger.error('EventBus Error', { error });
        });
    }

    /**
     * Typed emit helper
     * @param event Event Name e.g. 'PAYMENT_COMPLETED'
     * @param payload Data payload
     */
    async publish(event: string, payload: any) {
        logger.debug(`Event Published to Queue: ${event}`, {
            payloadKeys: Object.keys(payload || {})
        });

        // Push to Redis Queue
        await eventQueue.add(event, payload, {
            attempts: 5,
            backoff: {
                type: 'exponential',
                delay: 1000
            },
            removeOnComplete: true
        });

        // Also emit locally for in-process listeners (optional, usually listeners move to workers)
        // this.emit(event, payload); 
    }
}

export const eventBus = new EventBus();

// Event Constants
export const EVENTS = {
    PAYMENT: {
        CREATED: 'payment.created',
        COMPLETED: 'payment.completed',
        FAILED: 'payment.failed'
    },
    ADMIN: {
        LOGIN: 'admin.login'
    }
} as const;
