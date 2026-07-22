/**
 * Mollie PSP Adapter
 * 
 * Implements webhook verification using Mollie's API verification.
 * Mollie doesn't use signatures - instead we verify by fetching the payment status.
 * @see https://docs.mollie.com/overview/webhooks
 */
import { Request } from 'express';
import { IPSPAdapter, PSPCredentials, WebhookVerificationResult } from './IPSPAdapter';
import { logger } from '../utils/logger';

export class MollieAdapter implements IPSPAdapter {
    readonly pspType = 'MOLLIE';

    async verifyWebhook(req: Request, credentials: PSPCredentials): Promise<WebhookVerificationResult> {
        // Mollie sends a POST with just the payment ID in the body
        // We MUST verify by fetching the payment from Mollie's API

        const paymentId = req.body?.id;

        if (!paymentId) {
            return { verified: false, error: 'Missing payment ID in webhook body' };
        }

        if (!credentials.apiKey) {
            return { verified: false, error: 'Missing Mollie API key in credentials' };
        }

        try {
            // Fetch payment from Mollie to verify it exists and get its status
            const payment = await this.fetchPayment(paymentId, credentials.apiKey);

            if (!payment) {
                logger.warn(`[MollieAdapter] Payment ${paymentId} not found`);
                return { verified: false, error: 'Payment not found in Mollie' };
            }

            logger.info(`[MollieAdapter] Verified payment: ${paymentId}, status: ${payment.status}`);

            // Map Mollie status to internal event type
            let eventType = 'unknown';

            switch (payment.status) {
                case 'paid':
                    eventType = 'payment.success';
                    break;

                case 'failed':
                case 'canceled':
                case 'expired':
                    eventType = 'payment.failed';
                    break;

                case 'refunded':
                    eventType = 'refund.completed';
                    break;

                case 'pending':
                case 'open':
                case 'authorized':
                    eventType = 'payment.pending';
                    break;

                default:
                    eventType = `mollie.${payment.status}`;
            }

            // Extract transaction ID from metadata if available
            const transactionId = payment.metadata?.transactionId;
            const merchantId = payment.metadata?.merchantId;

            return {
                verified: true,
                event: eventType,
                transactionId,
                pspReference: paymentId,
                merchantId,
                rawPayload: payment
            };

        } catch (err: unknown) {
            const error = err instanceof Error ? err : new Error(String(err));
            logger.error(`[MollieAdapter] Verification failed: ${error.message}`);
            return { verified: false, error: error.message };
        }
    }

    /**
     * Fetch payment details from Mollie API
     */
    private async fetchPayment(paymentId: string, apiKey: string): Promise<MolliePayment | null> {
        const response = await fetch(`https://api.mollie.com/v2/payments/${paymentId}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            if (response.status === 404) {
                return null;
            }
            throw new Error(`Mollie API error: ${response.status} ${response.statusText}`);
        }

        return await response.json() as MolliePayment;
    }
}

interface MolliePayment {
    id: string;
    status: string;
    amount: { value: string; currency: string };
    metadata?: Record<string, string>;
    createdAt: string;
    paidAt?: string;
    canceledAt?: string;
    expiresAt?: string;
}
