import { PSPResult } from './transactionService';
import { logger } from '../utils/logger';

const PAYPAL_API = process.env.NODE_ENV === 'production'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';

const CLIENT_ID = process.env.PAYPAL_CLIENT_ID || '';
const SECRET_KEY = process.env.PAYPAL_SECRET_KEY || '';

/**
 * Get PayPal access token
 */
async function getAccessToken(clientId: string, secretKey: string) {
    const auth = Buffer.from(`${clientId}:${secretKey}`).toString('base64');
    const response = await fetch(`${PAYPAL_API}/v1/oauth2/token`, {
        method: 'POST',
        headers: {
            'Authorization': `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials',
    });

    if (!response.ok) {
        throw new Error('Failed to get PayPal access token');
    }

    const data = await response.json() as any;
    return data.access_token;
}

/**
 * Process payment via PayPal REST API
 */
export async function processPaypalPayment(data: {
    amount: number;
    currency: string;
    description?: string;
    clientId?: string;
    secretKey?: string;
}): Promise<PSPResult> {
    try {
        logger.info(`[PaypalService] Processing payment`, { amount: data.amount, currency: data.currency });

        const clientId = data.clientId || CLIENT_ID;
        const secretKey = data.secretKey || SECRET_KEY;

        if (!clientId || !secretKey) {
            throw new Error('PayPal credentials missing');
        }

        const accessToken = await getAccessToken(clientId, secretKey);

        const response = await fetch(`${PAYPAL_API}/v2/checkout/orders`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                intent: 'CAPTURE',
                purchase_units: [{
                    amount: {
                        currency_code: data.currency.toUpperCase(),
                        value: data.amount.toString(),
                    },
                    description: data.description || 'AetherPay Transaction',
                }],
            }),
        });

        const order = await response.json() as any;

        if (!response.ok) {
            throw new Error(order.message || 'PayPal payment creation failed');
        }

        return {
            success: true,
            reference: order.id,
            status: 'PENDING', // PayPal requires capture/approval, so it starts as PENDING in our system
        };
    } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        logger.error('[PaypalService] Error', { error: err.message });
        return {
            success: false,
            error: err.message,
            status: 'FAILED',
        };
    }
}

/**
 * Refund a PayPal payment
 */
export async function processPaypalRefund(captureId: string, amount: number, credentials?: { clientId: string, secretKey: string }): Promise<PSPResult> {
    try {
        const clientId = credentials?.clientId || CLIENT_ID;
        const secretKey = credentials?.secretKey || SECRET_KEY;

        if (!clientId || !secretKey) {
            throw new Error('PayPal credentials missing');
        }

        const accessToken = await getAccessToken(clientId, secretKey);
        const response = await fetch(`${PAYPAL_API}/v2/payments/captures/${captureId}/refund`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                amount: {
                    currency_code: 'EUR', // Should ideally be passed in
                    value: amount.toString(),
                },
            }),
        });

        const refund = await response.json() as { id: string };

        return {
            success: response.ok,
            reference: refund.id,
            status: response.ok ? 'COMPLETED' : 'FAILED',
        };
    } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        logger.error('[PaypalService] Refund Error', { error: err.message });
        return {
            success: false,
            error: err.message,
            status: 'FAILED',
        };
    }
}

export default {
    processPaypalPayment,
    processPaypalRefund,
};
