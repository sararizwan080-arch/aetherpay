/**
 * DigiCash Service (Wrapped as AetherPay)
 * 
 * Business logic layer for DigiCash payment gateway hidden behind AetherPay.
 * All transaction references and API responses are mapped to maintain AetherPay interface.
 * 
 * Frontend/Client always interacts with AetherPay API.
 * Backend communicates with DigiCash.
 */

import crypto from 'crypto';
import { logger } from '../utils/logger';

// ─── Configuration ────────────────────────────────────────────────────────────

const DIGICASH_API_URL = process.env.DIGICASH_API_URL || 'https://gateway.digicash.cloud/api/transaction/apm';
const DIGICASH_PUBLIC_KEY = process.env.DIGICASH_PUBLIC_KEY || '';
const DIGICASH_PRIVATE_KEY = process.env.DIGICASH_PRIVATE_KEY || '';

// ─── Interfaces ───────────────────────────────────────────────────────────────

export interface DigiCashPaymentInput {
    orderId: string;
    merchantReference?: string;
    amount: string;
    currency: string;
    customer: {
        firstName: string;
        lastName: string;
        email: string;
        phone?: string;
        address?: string;
        country: string;
        state?: string;
        city?: string;
        postalCode?: string;
        ip: string;
    };
    merchantSuccessUrl: string;
    merchantCancelUrl?: string;
}

export interface DigiCashPaymentResult {
    aetherOrderId: string;
    aetherpayUid: string;
    checkoutUrl: string;
    status: string;
    amount: string;
    currency: string;
}

// ─── Service Implementation ────────────────────────────────────────────────────

export const digiCashService = {

    /**
     * Create a payment session with DigiCash
     * Wrapped to appear as AetherPay to the client
     */
    async createPayment(input: DigiCashPaymentInput): Promise<DigiCashPaymentResult> {
        try {
            if (!DIGICASH_PUBLIC_KEY || !DIGICASH_PRIVATE_KEY) {
                throw new Error('DigiCash credentials not configured');
            }

            const nonce = Math.floor(Date.now() / 1000).toString();
            const transactionKey = this.buildTransactionKey(
                DIGICASH_PUBLIC_KEY,
                nonce,
                DIGICASH_PRIVATE_KEY
            );

            const requestPayload = {
                transaction: {
                    auth: {
                        public_key: DIGICASH_PUBLIC_KEY,
                        transaction_key: transactionKey,
                        nonce
                    },
                    amount: input.amount,
                    currency: input.currency,
                    merchant_reference_id: input.merchantReference || input.orderId,
                    customer: {
                        first_name: input.customer.firstName,
                        last_name: input.customer.lastName,
                        phone: input.customer.phone || '-',
                        email: input.customer.email,
                        address: input.customer.address || '-',
                        country: input.customer.country,
                        state: input.customer.state || '-',
                        city: input.customer.city || '-',
                        postal_code: input.customer.postalCode || '-',
                        ip: input.customer.ip
                    },
                    redirect_url: input.merchantSuccessUrl,
                    notification_url: `${process.env.BACKEND_URL || 'https://localhost:3001'}/api/aetherpay/webhook`,
                    return_url: '-'
                }
            };

            logger.info('[DigiCashService] Creating payment session', {
                orderId: input.orderId,
                amount: input.amount,
                currency: input.currency
            });

            const response = await fetch(DIGICASH_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestPayload)
            });

            if (!response.ok) {
                throw new Error(`DigiCash API error: ${response.status} ${response.statusText}`);
            }

            const result = await response.json() as any;
            const txn = result?.transaction;

            if (!txn) {
                throw new Error('Invalid DigiCash response: missing transaction');
            }

            if (txn.error?.code && txn.error.code !== '-' && txn.error.code !== '000') {
                throw new Error(`DigiCash error: [${txn.error.code}] ${txn.error.message}`);
            }

            logger.info('[DigiCashService] Payment session created successfully', {
                digicashUid: txn.uid,
                orderId: input.orderId
            });

            return {
                aetherOrderId: txn.merchant_reference_id,
                aetherpayUid: txn.uid,  // DigiCash's transaction ID
                checkoutUrl: txn.redirect_url,
                status: txn.status?.code || '800',
                amount: txn.amount,
                currency: txn.currency
            };
        } catch (err: any) {
            logger.error('[DigiCashService] Payment creation failed', { error: err.message });
            throw err;
        }
    },

    /**
     * Handle return from DigiCash redirect
     */
    handleReturn(orderId: string, queryParams: Record<string, any>) {
        logger.info('[DigiCashService] Processing return', { orderId, params: queryParams });

        // In production, verify the transaction status with DigiCash
        // For now, accept the return and client should verify server-side

        const merchantUrl = queryParams.merchant_url || '/';

        return {
            found: true,
            merchantUrl
        };
    },

    /**
     * Parse webhook from DigiCash
     */
    parseWebhook(body: any) {
        const txn = body?.transaction;

        if (!txn) {
            return null;
        }

        return {
            uid: txn.uid,
            merchantReferenceId: txn.merchant_reference_id,
            status: txn.status?.code,
            statusText: txn.status?.text,
            amount: txn.amount,
            currency: txn.currency,
            authorizationCode: txn.authorization_code,
            timestamp: txn.timestamp,
            descriptor: txn.descriptor,
            errorCode: txn.error?.code,
            errorMessage: txn.error?.message,
            sign: txn.sign,
            correlationId: txn.correlation_id,
            rawPayload: txn
        };
    },

    /**
     * Verify webhook signature
     */
    async verifyWebhookSignature(
        payload: Record<string, any>,
        providedSign: string
    ): Promise<boolean> {
        try {
            const txnJson = JSON.stringify({
                uid: payload.uid,
                merchant_reference_id: payload.merchant_reference_id,
                amount: payload.amount,
                currency: payload.currency,
                authorization_code: payload.authorization_code,
                status: payload.status,
                descriptor: payload.descriptor,
                timestamp: payload.timestamp,
                correlation_id: payload.correlation_id,
                error: payload.error
            });

            const signingKey = DIGICASH_PRIVATE_KEY || '';
            const computedSign = crypto
                .createHmac('sha256', signingKey)
                .update(txnJson)
                .digest('base64');

            return computedSign === providedSign;
        } catch (err: any) {
            logger.error('[DigiCashService] Signature verification error', { error: err.message });
            return false;
        }
    },

    /**
     * Build transaction key as per DigiCash spec:
     * BASE64(SHA256(public_key + nonce + private_key))
     */
    buildTransactionKey(publicKey: string, nonce: string, privateKey: string): string {
        const rawKey = publicKey + nonce + privateKey;
        return crypto
            .createHash('sha256')
            .update(rawKey)
            .digest('base64');
    },

    /**
     * Map DigiCash status codes to readable status
     */
    mapStatusCode(code: string): string {
        const statusMap: Record<string, string> = {
            '001': 'Processing',
            '002': 'Holded',
            '100': 'Stopped',
            '200': 'Approved',
            '300': 'Declined',
            '301': 'Canceled',
            '400': 'Timeout',
            '500': 'Failed',
            '600': 'On Review',
            '700': 'Abandoned',
            '800': 'Redirect',
            '900': 'In Progress',
            '999': 'Unknown'
        };
        return statusMap[code] || 'Unknown';
    },

    /**
     * Test card scenarios for DigiCash
     */
    getTestCards() {
        return {
            '4242424242424242': 'Approved',
            '4242424242424343': 'Declined',
            '4311111111111111': 'On Review',
            '4211111111111111': 'Redirect',
            '9999999999999999': 'Failed'
        };
    }
};
