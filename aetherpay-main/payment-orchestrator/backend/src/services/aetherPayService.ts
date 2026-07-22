/**
 * AetherPay Payment Gateway Service
 * 
 * Business logic layer for AetherPay payment gateway integration.
 * Internally routes to DigiCash Hosted Payment Page API.
 * 
 * API Spec: https://gateway.digicash.cloud/api/transaction/apm
 */

import crypto from 'crypto';
import { logger } from '../utils/logger';

// ─── Configuration ────────────────────────────────────────────────────────────

// Internal: DigiCash endpoint (hidden from merchants)
const DIGICASH_ENDPOINT = process.env.DIGICASH_ENDPOINT || 'https://gateway.digicash.cloud/api/transaction/apm';
const MERCHANT_BASE_URL = process.env.MERCHANT_BASE_URL || 'https://api.merchant.com';

// ─── Interfaces ───────────────────────────────────────────────────────────────

export interface AetherPayCreatePaymentInput {
    /** AetherPay order ID */
    orderId: string;
    /** Merchant reference */
    merchantReference?: string;
    /** Amount with decimal point (e.g., "10.00") */
    amount: string;
    /** ISO 4217 currency code */
    currency: string;
    customer: {
        firstName: string;
        lastName: string;
        email: string;
        phone: string;
        address: string;
        country: string;
        state: string;
        city: string;
        postalCode: string;
        ip: string;
    };
    /** Merchant's success URL (stored server-side) */
    merchantSuccessUrl: string;
    /** Merchant's cancel URL (stored server-side) */
    merchantCancelUrl?: string;
}

export interface AetherPayPaymentResult {
    orderId: string;
    aetherpayUid: string;
    checkoutUrl: string;
    status: string;
    statusCode: string;
    amount: string;
    currency: string;
    authorizationCode: string;
    timestamp: string;
    signature: string;
}

export interface AetherPayWebhookPayload {
    transaction: {
        uid: string;
        merchant_reference_id: string;
        currency: string;
        authorization_code: string;
        status: {
            code: string;
            text: string;
        };
        amount: string;
        descriptor: string;
        timestamp: string;
        correlation_id: string;
        error: {
            code: string;
            message: string;
        };
        sign: string;
    };
}

export interface AetherPayWebhookResult {
    orderId: string;
    aetherpayUid: string;
    status: 'payment.success' | 'payment.failed' | 'payment.pending' | 'payment.redirect' | string;
    statusCode: string;
    errorCode: string;
    errorMessage: string;
    amount: string;
    currency: string;
    authorizationCode: string;
    rawPayload: AetherPayWebhookPayload;
}

// ─── In-memory Redirect Store ─────────────────────────────────────────────────
// IMPORTANT: In production, replace with Redis or database for persistence
// This Map is lost on server restart

const pendingRedirects = new Map<string, {
    merchantSuccessUrl: string;
    merchantCancelUrl: string;
    orderId: string;
    amount: string;
    currency: string;
}>();

// ─── Transaction Key Builder ──────────────────────────────────────────────────

/**
 * Build transaction key according to DigiCash specification:
 * BASE64_ENCODE(SHA256(public_key + nonce + private_key))
 * 
 * @param publicKey - Merchant public key
 * @param nonce - Unix timestamp as string
 * @param privateKey - Merchant private key
 * @returns Base64-encoded transaction key
 */
function buildTransactionKey(publicKey: string, nonce: string, privateKey: string): string {
    const combined = publicKey + nonce + privateKey;
    return crypto
        .createHash('sha256')
        .update(combined)
        .digest('base64');
}

// ─── Status Mapper ───────────────────────────────────────────────────────────

/**
 * Map DigiCash status codes to standardized payment statuses
 * (DigiCash codes hidden, exposed as AetherPay status)
 */
export function mapAetherPayStatus(code: string): string {
    const statusMap: Record<string, string> = {
        '001': 'processing',      // Processing
        '002': 'held',            // Holded
        '100': 'stopped',         // Stopped
        '200': 'payment.success', // Approved
        '300': 'payment.failed',  // Declined
        '301': 'payment.failed',  // Canceled
        '400': 'payment.failed',  // Timeout
        '500': 'payment.failed',  // Failed
        '600': 'review',          // On Review
        '700': 'abandoned',       // Abandoned
        '800': 'payment.pending', // Redirect
        '900': 'processing',      // In Progress
        '999': 'unknown'          // Unknown
    };
    return statusMap[code] || 'unknown';
}

// ─── Service Implementation ────────────────────────────────────────────────────

class AetherPayService {
    /**
     * Create an AetherPay payment session.
     * 
     * PUBLIC INTERFACE: AetherPay (user-facing)
     * INTERNAL: Routes to DigiCash Hosted Payment Page
     * 
     * Flow:
     * 1. Build transaction key (DigiCash spec)
     * 2. POST to DigiCash endpoint with AetherPay branding
     * 3. Get redirect URL from DigiCash
     * 4. Store merchant URLs server-side
     * 5. Return as AetherPay checkout
     */
    async createPayment(
        input: AetherPayCreatePaymentInput,
        credentials: { publicKey: string; privateKey: string }
    ): Promise<AetherPayPaymentResult> {
        const { publicKey, privateKey } = credentials;
        
        // Unix timestamp as nonce (DigiCash spec)
        const nonce = Math.floor(Date.now() / 1000).toString();
        const transactionKey = buildTransactionKey(publicKey, nonce, privateKey);

        const merchantSuccessUrl = input.merchantSuccessUrl;
        const merchantCancelUrl = input.merchantCancelUrl || input.merchantSuccessUrl;

        // Build payload according to DigiCash spec (but called "AetherPay" externally)
        const requestPayload = {
            transaction: {
                auth: {
                    public_key: publicKey,
                    transaction_key: transactionKey,
                    nonce: nonce
                },
                amount: input.amount,
                currency: input.currency,
                merchant_reference_id: input.merchantReference || input.orderId,
                customer: {
                    first_name: input.customer.firstName,
                    last_name: input.customer.lastName,
                    phone: input.customer.phone,
                    email: input.customer.email,
                    address: input.customer.address,
                    country: input.customer.country,
                    state: input.customer.state,
                    city: input.customer.city,
                    postal_code: input.customer.postalCode,
                    ip: input.customer.ip
                },
                redirect_url: merchantSuccessUrl,
                notification_url: `${MERCHANT_BASE_URL}/api/aetherpay/webhook`,
                return_url: '-'
            }
        };

        logger.info('[AetherPayService] Creating payment session', {
            orderId: input.orderId,
            amount: input.amount,
            currency: input.currency,
            nonce: nonce
        });

        try {
            // INTERNAL: Call DigiCash
            const response = await fetch(DIGICASH_ENDPOINT, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestPayload),
                signal: AbortSignal.timeout(5000)
            });

            if (!response.ok) {
                throw new Error(`DigiCash gateway returned status ${response.status}`);
            }

            const data = (await response.json()) as any;
            const txn = data?.transaction;

            if (!txn) {
                throw new Error('Invalid response: missing transaction object');
            }

            if (txn.error?.code === '501') {
                throw new Error(`Authentication error: ${txn.error?.message || 'Invalid credentials'}`);
            }

            if (!txn.redirect_url) {
                throw new Error(
                    `No checkout URL returned. Status: ${txn.status?.code}, Error: ${txn.error?.message}`
                );
            }

            // Store merchant URLs server-side
            pendingRedirects.set(input.orderId, {
                merchantSuccessUrl: merchantSuccessUrl,
                merchantCancelUrl: merchantCancelUrl,
                orderId: input.orderId,
                amount: input.amount,
                currency: input.currency
            });

            logger.info('[AetherPayService] Payment session created successfully', {
                orderId: input.orderId,
                aetherpayUid: txn.uid,
                redirectUrl: txn.redirect_url
            });

            // EXTERNAL: Return as AetherPay
            return {
                orderId: input.orderId,
                aetherpayUid: txn.uid,
                checkoutUrl: txn.redirect_url,
                status: mapAetherPayStatus(txn.status?.code),
                statusCode: txn.status?.code,
                amount: txn.amount,
                currency: txn.currency,
                authorizationCode: txn.authorization_code,
                timestamp: txn.timestamp,
                signature: txn.sign
            };
        } catch (error) {
            logger.error('[AetherPayService] Payment creation failed', {
                orderId: input.orderId,
                error: error instanceof Error ? error.message : String(error)
            });
            throw error;
        }
    }

    /**
     * Handle customer HTTP redirect from payment gateway.
     * Called at: GET /api/aetherpay/return/:orderId
     */
    handleReturn(orderId: string, queryParams: Record<string, any>) {
        const redirect = pendingRedirects.get(orderId);

        if (!redirect) {
            logger.warn('[AetherPayService] Return handler: order not found', { orderId });
            return {
                merchantUrl: null,
                found: false,
                error: 'Order not found'
            };
        }

        logger.info('[AetherPayService] Handling customer return', {
            orderId,
            merchantUrl: redirect.merchantSuccessUrl
        });

        pendingRedirects.delete(orderId);

        return {
            merchantUrl: redirect.merchantSuccessUrl,
            found: true
        };
    }

    /**
     * Handle webhook from payment gateway.
     * Called at: POST /api/aetherpay/webhook
     * 
     * INTERNAL: Webhook comes from DigiCash
     * EXTERNAL: Returned as AetherPay webhook
     */
    async handleWebhook(
        payload: AetherPayWebhookPayload,
        privateKey: string
    ): Promise<AetherPayWebhookResult> {
        const txn = payload.transaction;

        logger.info('[AetherPayService] Webhook received', {
            uid: txn.uid,
            statusCode: txn.status?.code,
            amount: txn.amount
        });

        // Verify signature (DigiCash spec)
        const computedSignature = this.verifyWebhookSignature(txn, privateKey);
        if (computedSignature !== txn.sign) {
            logger.error('[AetherPayService] Webhook signature verification failed', {
                uid: txn.uid,
                providedSign: txn.sign,
                computedSign: computedSignature
            });
            throw new Error('Webhook signature verification failed');
        }

        logger.info('[AetherPayService] Webhook signature verified', {
            uid: txn.uid
        });

        // EXTERNAL: Return as AetherPay
        return {
            orderId: txn.merchant_reference_id,
            aetherpayUid: txn.uid,
            status: mapAetherPayStatus(txn.status?.code),
            statusCode: txn.status?.code,
            errorCode: txn.error?.code,
            errorMessage: txn.error?.message,
            amount: txn.amount,
            currency: txn.currency,
            authorizationCode: txn.authorization_code,
            rawPayload: payload
        };
    }

    /**
     * Verify webhook signature using HMAC-SHA256 (DigiCash spec)
     */
    private verifyWebhookSignature(transaction: any, privateKey: string): string {
        const txnJson = JSON.stringify(transaction);
        return crypto
            .createHmac('sha256', privateKey)
            .update(txnJson)
            .digest('base64');
    }
}

export const aetherPayService = new AetherPayService();
