/**
 * Stripe PSP Adapter
 * 
 * Implements webhook verification using Stripe's signature verification.
 */
import { Request } from 'express';
import Stripe from 'stripe';
import { IPSPAdapter, PSPCredentials, WebhookVerificationResult } from './IPSPAdapter';
import { logger } from '../utils/logger';

export class StripeAdapter implements IPSPAdapter {
    readonly pspType = 'STRIPE';

    async verifyWebhook(req: Request, credentials: PSPCredentials): Promise<WebhookVerificationResult> {
        const stripe = new Stripe(credentials.secretKey || '', {
            apiVersion: '2025-01-27.acacia' as any,
        });

        const sig = req.headers['stripe-signature'] as string;
        const webhookSecret = credentials.webhookSecret;

        if (!sig) {
            return { verified: false, error: 'Missing stripe-signature header' };
        }

        if (!webhookSecret) {
            return { verified: false, error: 'Missing webhook secret in PSP credentials' };
        }

        try {
            // Get raw body - should be Buffer from express.raw()
            const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));

            const event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);

            logger.info(`[StripeAdapter] Verified event: ${event.type}`);

            // Map Stripe events to our internal format
            let eventType = 'unknown';
            let transactionId: string | undefined;
            let pspReference: string | undefined;
            let merchantId: string | undefined;

            switch (event.type) {
                case 'payment_intent.succeeded':
                    eventType = 'payment.success';
                    const successIntent = event.data.object as Stripe.PaymentIntent;
                    transactionId = successIntent.metadata?.transactionId;
                    merchantId = successIntent.metadata?.merchantId;
                    pspReference = successIntent.id;
                    break;

                case 'payment_intent.payment_failed':
                    eventType = 'payment.failed';
                    const failedIntent = event.data.object as Stripe.PaymentIntent;
                    transactionId = failedIntent.metadata?.transactionId;
                    merchantId = failedIntent.metadata?.merchantId;
                    pspReference = failedIntent.id;
                    break;

                case 'charge.dispute.created':
                    eventType = 'dispute.created';
                    const dispute = event.data.object as Stripe.Dispute;
                    pspReference = dispute.payment_intent as string;
                    break;

                case 'charge.refunded':
                    eventType = 'refund.completed';
                    const refund = event.data.object as Stripe.Charge;
                    pspReference = refund.payment_intent as string;
                    break;

                default:
                    eventType = event.type;
            }

            return {
                verified: true,
                event: eventType,
                transactionId,
                pspReference,
                merchantId,
                rawPayload: event.data.object
            };

        } catch (err: any) {
            logger.error(`[StripeAdapter] Verification failed: ${err.message}`);
            return { verified: false, error: err.message };
        }
    }
}
