/**
 * Fraud Listener
 * 
 * Listens for payment initiation events to run async fraud checks.
 * (Note: Sync checks are still needed for blocking, but logging/analysis can be async)
 * 
 * @module listeners/FraudListener
 */

import { eventBus, EVENTS } from '../infrastructure/EventBus';
import { logger } from '../utils/logger';

export class FraudListener {
    constructor() {
        this.setup();
    }

    private setup() {
        // Example: Log fraud check completion or train ML model asynchronously
        eventBus.on(EVENTS.PAYMENT.CREATED, this.handlePaymentCreated.bind(this));
    }

    private async handlePaymentCreated(payload: any) {
        // Placeholder for async ML training or logging
        logger.debug(`Fraud Listener received payment creation: ${payload.transactionId}`);
    }
}

export const fraudListener = new FraudListener();
