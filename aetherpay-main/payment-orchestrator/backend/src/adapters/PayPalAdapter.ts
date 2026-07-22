/**
 * PayPal PSP Adapter
 * 
 * Implements webhook verification using PayPal's signature verification.
 * @see https://developer.paypal.com/docs/api/webhooks/v1/#verify-webhook-signature
 */
import { Request } from 'express';
import { IPSPAdapter, PSPCredentials, WebhookVerificationResult } from './IPSPAdapter';
import { logger } from '../utils/logger';
import crypto from 'crypto';

export class PayPalAdapter implements IPSPAdapter {
    readonly pspType = 'PAYPAL';

    async verifyWebhook(req: Request, credentials: PSPCredentials): Promise<WebhookVerificationResult> {
        const webhookId = String(credentials.webhookId ?? '');
        const transmissionId = Array.isArray(req.headers['paypal-transmission-id'])
            ? req.headers['paypal-transmission-id'][0]
            : (req.headers['paypal-transmission-id'] as string | undefined) || '';
        const transmissionTime = Array.isArray(req.headers['paypal-transmission-time'])
            ? req.headers['paypal-transmission-time'][0]
            : (req.headers['paypal-transmission-time'] as string | undefined) || '';
        const certUrl = Array.isArray(req.headers['paypal-cert-url'])
            ? req.headers['paypal-cert-url'][0]
            : (req.headers['paypal-cert-url'] as string | undefined) || '';
        const authAlgo = Array.isArray(req.headers['paypal-auth-algo'])
            ? req.headers['paypal-auth-algo'][0]
            : (req.headers['paypal-auth-algo'] as string | undefined) || '';
        const transmissionSig = Array.isArray(req.headers['paypal-transmission-sig'])
            ? req.headers['paypal-transmission-sig'][0]
            : (req.headers['paypal-transmission-sig'] as string | undefined) || '';

        // Check required headers
        if (!transmissionId || !transmissionTime || !transmissionSig) {
            return { verified: false, error: 'Missing PayPal webhook headers' };
        }

        if (!webhookId) {
            return { verified: false, error: 'Missing webhook ID in PSP credentials' };
        }

        try {
            // Get raw body
            const rawBody = Buffer.isBuffer(req.body) ? req.body.toString() : JSON.stringify(req.body);

            // PayPal signature verification
            // In production, you would call PayPal's verify-webhook-signature API
            // For now, we do a simplified HMAC check if secret is available
            if (credentials.webhookSecret) {
                const webhookSecret = typeof credentials.webhookSecret === 'string'
                    ? credentials.webhookSecret
                    : String(credentials.webhookSecret ?? '');

                const expectedSignature = this.computeSignature(
                    transmissionId,
                    transmissionTime,
                    webhookId,
                    rawBody,
                    webhookSecret
                );

                const isValid = crypto.timingSafeEqual(
                    Buffer.from(transmissionSig),
                    Buffer.from(expectedSignature)
                );

                if (!isValid) {
                    logger.warn('[PayPalAdapter] Signature mismatch');
                    return { verified: false, error: 'Invalid PayPal signature' };
                }
            } else {
                // Fallback: Call PayPal API to verify (requires API credentials)
                const verified = await this.verifyViaApi(req, credentials);
                if (!verified) {
                    return { verified: false, error: 'PayPal API verification failed' };
                }
            }

            const event = JSON.parse(rawBody);
            logger.info(`[PayPalAdapter] Verified event: ${event.event_type}`);

            // Map PayPal events to internal format
            let eventType = 'unknown';
            let transactionId: string | undefined;
            let pspReference: string | undefined;

            switch (event.event_type) {
                case 'PAYMENT.CAPTURE.COMPLETED':
                    eventType = 'payment.success';
                    pspReference = event.resource?.id;
                    transactionId = event.resource?.custom_id;
                    break;

                case 'PAYMENT.CAPTURE.DENIED':
                case 'PAYMENT.CAPTURE.DECLINED':
                    eventType = 'payment.failed';
                    pspReference = event.resource?.id;
                    transactionId = event.resource?.custom_id;
                    break;

                case 'PAYMENT.CAPTURE.REFUNDED':
                    eventType = 'refund.completed';
                    pspReference = event.resource?.id;
                    break;

                case 'CUSTOMER.DISPUTE.CREATED':
                    eventType = 'dispute.created';
                    pspReference = event.resource?.disputed_transactions?.[0]?.seller_transaction_id;
                    break;

                default:
                    eventType = event.event_type;
            }

            return {
                verified: true,
                event: eventType,
                transactionId,
                pspReference,
                rawPayload: event
            };

        } catch (err: unknown) {
            const error = err instanceof Error ? err : new Error(String(err));
            logger.error(`[PayPalAdapter] Verification failed: ${error.message}`);
            return { verified: false, error: error.message };
        }
    }

    /**
     * Compute PayPal webhook signature
     */
    private computeSignature(
        transmissionId: string,
        transmissionTime: string,
        webhookId: string,
        rawBody: string,
        secret: string
    ): string {
        const signatureString = `${transmissionId}|${transmissionTime}|${webhookId}|${crypto.createHash('crc32').update(rawBody).digest('hex')}`;
        return crypto.createHmac('sha256', secret).update(signatureString).digest('base64');
    }

    /**
     * Verify webhook via PayPal API (fallback)
     */
    private async verifyViaApi(req: Request, credentials: PSPCredentials): Promise<boolean> {
        // In production, implement PayPal verify-webhook-signature API call
        // https://developer.paypal.com/docs/api/webhooks/v1/#verify-webhook-signature

        if (!credentials.clientId || !credentials.secretKey) {
            logger.warn('[PayPalAdapter] No API credentials for verification');
            return false;
        }

        // For now, log warning and return false (force explicit webhook secret)
        logger.warn('[PayPalAdapter] API verification not implemented - require webhook secret');
        return false;
    }
}
