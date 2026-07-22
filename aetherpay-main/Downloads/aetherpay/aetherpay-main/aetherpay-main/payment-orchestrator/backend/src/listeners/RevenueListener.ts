/**
 * Revenue Listener
 * 
 * Listens for payment completion events and triggers revenue calculation asynchronously.
 * Decouples revenue logic from the critical payment path.
 * 
 * @module listeners/RevenueListener
 */

import { eventBus, EVENTS } from '../infrastructure/EventBus';
import revenueService from '../services/revenueService';
import { logger } from '../utils/logger';

export class RevenueListener {
    constructor() {
        this.setup();
    }

    private setup() {
        eventBus.on(EVENTS.PAYMENT.COMPLETED, this.handlePaymentCompleted.bind(this));
    }

    private async handlePaymentCompleted(payload: any) {
        try {
            const { transaction, result, log } = payload;

            // Only record revenue on success
            if (!result.success) return;

            // Check if this was a recovery (cascaded retry)
            // log is array of attempts, >1 means retry
            const isRecovery = log && log.length > 1;

            const fees = await revenueService.calculateFees(
                transaction.merchantId,
                Number(transaction.amount),
                isRecovery
            );

            await revenueService.recordRevenue(
                transaction.id,
                transaction.merchantId,
                fees
            );

            logger.info(`Revenue recorded for transaction ${transaction.id}`);

        } catch (error: any) {
            logger.error('Revenue Listener Error', { error: error.message });
        }
    }
}

// Singleton instance to ensure listener is attached once
export const revenueListener = new RevenueListener();
