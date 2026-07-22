/**
 * DigiCash PSP Adapter
 * 
 * Implements DigiCash payment gateway integration hidden behind AetherPay.
 * Handles webhook verification, transaction signing, and payment processing.
 * 
 * Transaction Key: BASE64(SHA256(public_key + nonce + private_key))
 */
import { Request } from 'express';
import crypto from 'crypto';
import { IPSPAdapter, PSPCredentials, WebhookVerificationResult } from './IPSPAdapter';
import { logger } from '../utils/logger';

export class DigiCashAdapter implements IPSPAdapter {
    readonly pspType = 'DIGICASH';
    
    private readonly DIGICASH_API_URL = process.env.DIGICASH_API_URL || 'https://gateway.digicash.cloud/api/transaction/apm';

    /**
     * Verify webhook signature from DigiCash
     * 
     * DigiCash uses HMAC-SHA256 signing with transaction sign field.
     * Sign is computed as: BASE64(SHA256(transaction_json)) signed with private key
     */
    async verifyWebhook(req: Request, credentials: PSPCredentials): Promise<WebhookVerificationResult> {
        try {
            const privateKey = credentials.secretKey || credentials.private_key;
            const body = req.body;

            if (!body || !body.transaction) {
                return { verified: false, error: 'Missing transaction in webhook payload' };
            }

            const txn = body.transaction;
            const providedSign = txn.sign;

            if (!providedSign) {
                return { verified: false, error: 'Missing transaction sign' };
            }

            // Reconstruct the sign payload
            const txnJson = JSON.stringify({
                uid: txn.uid,
                merchant_reference_id: txn.merchant_reference_id,
                amount: txn.amount,
                currency: txn.currency,
                authorization_code: txn.authorization_code,
                status: txn.status,
                descriptor: txn.descriptor,
                timestamp: txn.timestamp,
                correlation_id: txn.correlation_id,
                error: txn.error
            });

            const signingKey = String(privateKey ?? '');
            const computedSign = crypto
                .createHmac('sha256', signingKey)
                .update(txnJson)
                .digest('base64');

            const signatureMatch = computedSign === providedSign;

            // Map DigiCash status codes to internal event types
            const statusCode = txn.status?.code || '';
            let eventType = 'payment.pending';

            if (['200'].includes(statusCode)) {
                eventType = 'payment.success';
            } else if (['300', '301', '400', '500'].includes(statusCode)) {
                eventType = 'payment.failed';
            } else if (['800', '900', '001', '002', '600'].includes(statusCode)) {
                eventType = 'payment.pending';
            }

            return {
                verified: signatureMatch,
                event: eventType,
                transactionId: txn.merchant_reference_id,     // Our internal reference
                pspReference: txn.uid,                         // DigiCash's transaction ID
                merchantId: req.body.merchant_id,
                rawPayload: body,
                error: signatureMatch ? undefined : 'Invalid signature'
            };
        } catch (err: any) {
            logger.error('[DigiCashAdapter] Webhook verification error', { error: err.message });
            return { verified: false, error: err.message };
        }
    }

    /**
     * Process a payment and create a checkout session
     */
    async processPayment(data: any, credentials: PSPCredentials): Promise<any> {
        try {
            const publicKey = String(credentials.apiKey || credentials.public_key || '');
            const privateKey = String(credentials.secretKey || credentials.private_key || '');

            if (!publicKey || !privateKey) {
                throw new Error('Missing DigiCash API credentials (public_key and private_key)');
            }

            const nonce = Math.floor(Date.now() / 1000).toString();
            const transactionKey = this.buildTransactionKey(publicKey, nonce, privateKey);

            const requestPayload = {
                transaction: {
                    auth: {
                        public_key: publicKey,
                        transaction_key: transactionKey,
                        nonce
                    },
                    amount: data.amount,
                    currency: data.currency,
                    merchant_reference_id: data.merchantReference || data.orderId,
                    customer: {
                        first_name: data.customer?.firstName || 'Unknown',
                        last_name: data.customer?.lastName || 'User',
                        phone: data.customer?.phone || '-',
                        email: data.customer?.email || '',
                        address: data.customer?.address || '-',
                        country: data.customer?.country || 'US',
                        state: data.customer?.state || '-',
                        city: data.customer?.city || '-',
                        postal_code: data.customer?.postalCode || '-',
                        ip: data.customer?.ip || '0.0.0.0'
                    },
                    redirect_url: data.redirectUrl || 'https://localhost:3000/return',
                    notification_url: data.notificationUrl || 'https://localhost:3001/api/digicash/webhook',
                    return_url: '-'  // Unused field per spec
                }
            };

            logger.info('[DigiCashAdapter] Creating payment session', {
                orderId: data.orderId,
                amount: data.amount,
                currency: data.currency
            });

            const response = await fetch(this.DIGICASH_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestPayload)
            });

            const result = await response.json() as any;
            const txn = result?.transaction;

            if (!txn || txn?.error?.code === '002') {
                throw new Error(`DigiCash error: ${txn?.error?.message || 'Unknown error'}`);
            }

            return {
                sessionId: txn.uid,
                orderId: txn.merchant_reference_id,
                redirectUrl: txn.redirect_url,
                status: txn.status?.code,
                statusText: txn.status?.text,
                amount: txn.amount,
                currency: txn.currency,
                timestamp: txn.timestamp,
                authorizationCode: txn.authorization_code,
                rawResponse: result
            };
        } catch (err: any) {
            logger.error('[DigiCashAdapter] Payment processing error', { error: err.message });
            throw err;
        }
    }

    /**
     * Build the transaction key as per DigiCash spec:
     * BASE64( SHA256( public_key + nonce + private_key ) )
     */
    private buildTransactionKey(publicKey: string, nonce: string, privateKey: string): string {
        const rawKey = publicKey + nonce + privateKey;
        return crypto
            .createHash('sha256')
            .update(rawKey)
            .digest('base64');
    }
}
