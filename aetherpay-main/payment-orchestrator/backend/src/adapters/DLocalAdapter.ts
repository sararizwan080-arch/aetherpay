/**
 * dLocal PSP Adapter
 * 
 * Implements webhook verification using dLocal's HMAC-SHA256 signature.
 * 
 * dLocal Webhook Signature Format:
 * X-Signature header contains HMAC-SHA256 of the raw body using the webhook secret.
 */
import { Request } from 'express';
import crypto from 'crypto';
import { IPSPAdapter, PSPCredentials, WebhookVerificationResult } from './IPSPAdapter';
import { logger } from '../utils/logger';

export class DLocalAdapter implements IPSPAdapter {
    readonly pspType = 'DLOCAL';

    async verifyWebhook(req: Request, credentials: PSPCredentials): Promise<WebhookVerificationResult> {
        const signature = req.headers['x-signature'] as string || req.headers['x-dlocal-signature'] as string;
        const webhookSecret = credentials.webhookSecret;

        if (!signature) {
            return { verified: false, error: 'Missing X-Signature or X-DLocal-Signature header' };
        }

        if (!webhookSecret) {
            return { verified: false, error: 'Missing webhook secret in PSP credentials' };
        }

        try {
            // Get raw body
            const rawBody = Buffer.isBuffer(req.body) ? req.body.toString() : JSON.stringify(req.body);

            // Compute expected signature
            const expectedSignature = crypto
                .createHmac('sha256', webhookSecret)
                .update(rawBody)
                .digest('hex');

            // Constant-time comparison to prevent timing attacks
            const signatureBuffer = Buffer.from(signature.toLowerCase(), 'utf8');
            const expectedBuffer = Buffer.from(expectedSignature.toLowerCase(), 'utf8');

            if (signatureBuffer.length !== expectedBuffer.length) {
                return { verified: false, error: 'Signature length mismatch' };
            }

            if (!crypto.timingSafeEqual(signatureBuffer, expectedBuffer)) {
                logger.warn('[DLocalAdapter] Signature mismatch - possible forgery attempt');
                return { verified: false, error: 'Invalid signature' };
            }

            // Parse the payload
            const payload = typeof req.body === 'string' ? JSON.parse(req.body) :
                Buffer.isBuffer(req.body) ? JSON.parse(req.body.toString()) : req.body;

            logger.info(`[DLocalAdapter] Verified event: ${payload.type || payload.status}`);

            // Map dLocal events to our internal format
            // dLocal webhook structure: { id, type, api_version, data: { ... } }
            let eventType = 'unknown';
            let transactionId: string | undefined;
            let pspReference: string | undefined;
            let merchantId: string | undefined;

            const data = payload.data || payload;

            switch (payload.type || data.status) {
                case 'payment.approved':
                case 'APPROVED':
                case 'SUCCESS':
                    eventType = 'payment.success';
                    pspReference = data.id || data.payment_id;
                    transactionId = data.external_reference || data.order_id;
                    break;

                case 'payment.rejected':
                case 'REJECTED':
                case 'FAILED':
                    eventType = 'payment.failed';
                    pspReference = data.id || data.payment_id;
                    transactionId = data.external_reference || data.order_id;
                    break;

                case 'payment.pending':
                case 'PENDING':
                    eventType = 'payment.pending';
                    pspReference = data.id || data.payment_id;
                    transactionId = data.external_reference || data.order_id;
                    break;

                case 'chargeback.created':
                    eventType = 'dispute.created';
                    pspReference = data.payment_id;
                    break;

                case 'refund.approved':
                    eventType = 'refund.completed';
                    pspReference = data.payment_id;
                    break;

                default:
                    eventType = payload.type || 'dlocal.unknown';
            }

            return {
                verified: true,
                event: eventType,
                transactionId,
                pspReference,
                merchantId,
                rawPayload: payload
            };

        } catch (err: any) {
            logger.error(`[DLocalAdapter] Verification failed: ${err.message}`);
            return { verified: false, error: err.message };
        }
    }
}
