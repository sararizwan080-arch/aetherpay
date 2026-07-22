/**
 * AetherPay PSP Adapter
 * 
 * Public interface: AetherPay
 * Internal gateway: DigiCash Hosted Payment Page
 * 
 * Implements webhook verification and transaction processing for APM flow.
 * API Spec: https://gateway.digicash.cloud/api/transaction/apm
 */
import { Request } from 'express';
import crypto from 'crypto';
import { IPSPAdapter, PSPCredentials, WebhookVerificationResult } from './IPSPAdapter';
import { logger } from '../utils/logger';

export class AetherPayAdapter implements IPSPAdapter {
    readonly pspType = 'AETHERPAY';
    
    // INTERNAL: DigiCash endpoint (hidden from merchants)
    private readonly DIGICASH_ENDPOINT = process.env.DIGICASH_ENDPOINT || 'https://gateway.digicash.cloud/api/transaction/apm';

    /**
     * Verify webhook signature from AetherPay
     * 
     * INTERNAL: Webhook comes from DigiCash
     * EXTERNAL: Verified as AetherPay webhook
     * 
     * Uses HMAC-SHA256 signing (DigiCash spec)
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

            // Reconstruct transaction JSON for signature verification (DigiCash spec)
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

            // Map status codes to internal event types
            const statusCode = txn.status?.code || '';
            let eventType = 'payment.pending';

            if (['200'].includes(statusCode)) {
                eventType = 'payment.success';
            } else if (['300', '301', '400', '500'].includes(statusCode)) {
                eventType = 'payment.failed';
            } else if (statusCode === '800') {
                eventType = 'payment.pending'; // Redirect status
            }

            logger.info('[AetherPayAdapter] Webhook verification', {
                uid: txn.uid,
                statusCode: statusCode,
                eventType: eventType,
                signatureValid: signatureMatch
            });

            return {
                verified: signatureMatch,
                event: eventType,
                transactionId: txn.merchant_reference_id,
                pspReference: txn.uid,
                merchantId: credentials.merchantId,
                rawPayload: body,
                error: signatureMatch ? undefined : 'Invalid signature'
            };
        } catch (err: any) {
            logger.error('[AetherPayAdapter] Webhook verification error', { error: err.message });
            return { verified: false, error: err.message };
        }
    }

    /**
     * Process a payment and create a checkout session
     * 
     * PUBLIC: AetherPay payment processing
     * INTERNAL: Routes to DigiCash Hosted Payment Page
     */
    async processPayment(data: any, credentials: PSPCredentials): Promise<any> {
        try {
            const publicKey = String(credentials.apiKey || credentials.public_key || '');
            const privateKey = String(credentials.secretKey || credentials.private_key || '');

            if (!publicKey || !privateKey) {
                throw new Error('Missing AetherPay API credentials (public_key and private_key)');
            }

            // Unix timestamp as nonce (DigiCash spec)
            const nonce = Math.floor(Date.now() / 1000).toString();
            const transactionKey = this.buildTransactionKey(publicKey, nonce, privateKey);

            // Build request payload (DigiCash spec structure)
            const requestPayload = {
                transaction: {
                    auth: {
                        public_key: publicKey,
                        transaction_key: transactionKey,
                        nonce: nonce
                    },
                    amount: data.amount,
                    currency: data.currency,
                    merchant_reference_id: data.merchantReference || data.orderId,
                    customer: {
                        first_name: data.customer?.firstName || 'Unknown',
                        last_name: data.customer?.lastName || 'User',
                        phone: data.customer?.phone || '',
                        email: data.customer?.email || '',
                        address: data.customer?.address || '',
                        country: data.customer?.country || 'US',
                        state: data.customer?.state || '',
                        city: data.customer?.city || '',
                        postal_code: data.customer?.postalCode || '',
                        ip: data.customer?.ip || '127.0.0.1'
                    },
                    redirect_url: data.redirectUrl || 'https://merchant.com/checkout/success',
                    notification_url: data.notificationUrl || data.webhookUrl,
                    return_url: '-'
                }
            };

            logger.info('[AetherPayAdapter] Creating payment session', {
                orderId: data.orderId,
                amount: data.amount,
                currency: data.currency,
                nonce: nonce
            });

            // INTERNAL: Call DigiCash
            const response = await fetch(this.DIGICASH_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestPayload),
                signal: AbortSignal.timeout(5000)
            });

            if (!response.ok) {
                throw new Error(`Gateway returned status ${response.status}`);
            }

            const result = (await response.json()) as any;
            const txn = result?.transaction;

            if (!txn) {
                throw new Error('Invalid response: missing transaction object');
            }

            if (txn.error?.code === '501') {
                throw new Error(`Authentication error: ${txn.error?.message || 'Invalid request'}`);
            }

            if (!txn.redirect_url) {
                throw new Error(
                    `No checkout URL returned. Status: ${txn.status?.code}, Error: ${txn.error?.message}`
                );
            }

            logger.info('[AetherPayAdapter] Payment session created successfully', {
                orderId: data.orderId,
                aetherpayUid: txn.uid,
                statusCode: txn.status?.code
            });

            // EXTERNAL: Return as AetherPay
            return {
                success: true,
                orderId: data.orderId,
                aetherpayUid: txn.uid,
                checkoutUrl: txn.redirect_url,
                status: txn.status?.code,
                amount: txn.amount,
                currency: txn.currency,
                authorizationCode: txn.authorization_code,
                timestamp: txn.timestamp,
                signature: txn.sign
            };
        } catch (error) {
            logger.error('[AetherPayAdapter] Payment creation failed', {
                orderId: data.orderId,
                error: error instanceof Error ? error.message : String(error)
            });

            return {
                success: false,
                error: error instanceof Error ? error.message : 'Payment creation failed'
            };
        }
    }

    /**
     * Build the transaction key according to DigiCash specification:
     * BASE64_ENCODE(SHA256(public_key + nonce + private_key))
     */
    private buildTransactionKey(publicKey: string, nonce: string, privateKey: string): string {
        const combined = publicKey + nonce + privateKey;
        return crypto
            .createHash('sha256')
            .update(combined)
            .digest('base64');
    }
}

export const aetherPayAdapter = new AetherPayAdapter();
