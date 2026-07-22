import { PSPResult } from './transactionService';
import { logger } from '../utils/logger';

const MOLLIE_API = 'https://api.mollie.com/v2';

/**
 * Process payment via Mollie REST API
 */
export async function processMolliePayment(data: {
    amount: number;
    currency: string;
    description?: string;
    apiKey: string;
    profileId?: string;
}): Promise<PSPResult> {
    try {
        logger.info(`[MollieService] Processing payment`, { amount: data.amount, currency: data.currency });

        const response = await fetch(`${MOLLIE_API}/payments`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${data.apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                amount: {
                    currency: data.currency.toUpperCase(),
                    value: data.amount.toFixed(2),
                },
                description: data.description || 'AetherPay Transaction',
                redirectUrl: 'https://example.com/checkout/mollie-return',
                webhookUrl: 'https://example.com/api/webhooks/mollie',
                profileId: data.profileId,
                metadata: {
                    orchestrator: 'AetherPay'
                }
            }),
        });

        const payment = await response.json() as any;

        if (!response.ok) {
            throw new Error(payment.detail || payment.message || 'Mollie payment creation failed');
        }

        return {
            success: true,
            reference: payment.id,
            status: 'PENDING',
        };
    } catch (error: any) {
        logger.error('[MollieService] Error', { error: error.message });
        return {
            success: false,
            error: error.message,
            status: 'FAILED',
        };
    }
}

/**
 * Refund a Mollie payment
 */
export async function processMollieRefund(paymentId: string, amount: number, apiKey: string): Promise<PSPResult> {
    try {
        const response = await fetch(`${MOLLIE_API}/payments/${paymentId}/refunds`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                amount: {
                    currency: 'EUR',
                    value: amount.toFixed(2),
                },
            }),
        });

        const refund = await response.json() as any;

        return {
            success: response.ok,
            reference: refund.id,
            status: response.ok ? 'COMPLETED' : 'FAILED',
        };
    } catch (error: any) {
        logger.error('[MollieService] Refund Error', { error: error.message });
        return {
            success: false,
            error: error.message,
            status: 'FAILED',
        };
    }
}
