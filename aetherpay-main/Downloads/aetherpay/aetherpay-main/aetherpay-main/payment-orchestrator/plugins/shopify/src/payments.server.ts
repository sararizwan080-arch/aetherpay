/**
 * AetherPay Shopify Payment Extension
 * 
 * Handles payment processing via Shopify Checkout Extensions API.
 */
import crypto from 'crypto';

const AETHERPAY_API_URL = process.env.AETHERPAY_API_URL || 'https://api.aetherpay.io';
const AETHERPAY_API_KEY = process.env.AETHERPAY_API_KEY || '';

interface ShopifyPaymentSession {
    id: string;
    gid: string;
    group: string;
    amount: string;
    currency: string;
    test: boolean;
    merchantLocale: string;
    paymentMethod: {
        type: string;
        data: Record<string, unknown>;
    };
    proposedAt: string;
    customer: {
        email?: string;
        phoneNumber?: string;
        locale: string;
        billingAddress?: ShopifyAddress;
        shippingAddress?: ShopifyAddress;
    };
    kind: string;
}

interface ShopifyAddress {
    firstName?: string;
    lastName?: string;
    company?: string;
    address1?: string;
    address2?: string;
    city?: string;
    province?: string;
    country?: string;
    zip?: string;
    phone?: string;
}

interface AetherPayPaymentRequest {
    amount: number;
    currency: string;
    orderId: string;
    customer: {
        email?: string;
        phone?: string;
        firstName?: string;
        lastName?: string;
    };
    billing?: ShopifyAddress;
    shipping?: ShopifyAddress;
    metadata: Record<string, string>;
}

/**
 * Handle payment session creation from Shopify
 */
export async function handlePaymentSession(session: ShopifyPaymentSession): Promise<{
    resolve_url?: string;
    reject_reason?: string;
}> {
    try {
        // Create payment with AetherPay
        const response = await fetch(`${AETHERPAY_API_URL}/v1/payments`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${AETHERPAY_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                amount: Math.round(parseFloat(session.amount) * 100),
                currency: session.currency,
                orderId: session.id,
                customer: {
                    email: session.customer.email,
                    phone: session.customer.phoneNumber,
                    firstName: session.customer.billingAddress?.firstName,
                    lastName: session.customer.billingAddress?.lastName,
                },
                billing: session.customer.billingAddress,
                shipping: session.customer.shippingAddress,
                metadata: {
                    shopify_session_id: session.id,
                    shopify_gid: session.gid,
                    source: 'shopify',
                    test: String(session.test),
                },
                returnUrl: `${process.env.SHOPIFY_APP_URL}/payment/complete/${session.id}`,
            } as AetherPayPaymentRequest),
        });

        const result = await response.json();

        if (!response.ok) {
            return {
                reject_reason: result.error?.message || 'Payment processing failed',
            };
        }

        // If 3DS or redirect required
        if (result.status === 'requires_action' && result.redirectUrl) {
            return {
                resolve_url: result.redirectUrl,
            };
        }

        // Direct approval
        return {};

    } catch (error: any) {
        console.error('AetherPay payment error:', error);
        return {
            reject_reason: 'Payment service temporarily unavailable',
        };
    }
}

/**
 * Handle refund request from Shopify
 */
export async function handleRefund(
    paymentId: string,
    amount: string,
    currency: string
): Promise<{ success: boolean; error?: string }> {
    try {
        const response = await fetch(`${AETHERPAY_API_URL}/v1/payments/${paymentId}/refund`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${AETHERPAY_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                amount: Math.round(parseFloat(amount) * 100),
            }),
        });

        const result = await response.json();

        if (!response.ok) {
            return {
                success: false,
                error: result.error?.message || 'Refund failed',
            };
        }

        return { success: true };

    } catch (error: any) {
        console.error('AetherPay refund error:', error);
        return {
            success: false,
            error: 'Refund service temporarily unavailable',
        };
    }
}

/**
 * Verify webhook signature from AetherPay
 */
export function verifyWebhookSignature(
    payload: string,
    signature: string,
    secret: string
): boolean {
    const expected = crypto
        .createHmac('sha256', secret)
        .update(payload)
        .digest('hex');

    return crypto.timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(expected)
    );
}

/**
 * Get payment configuration for Shopify admin
 */
export function getPaymentConfiguration() {
    return {
        name: 'AetherPay',
        supportedCountries: ['*'], // All countries
        supportedPaymentMethods: ['scheme'], // Card payments
        testMode: process.env.AETHERPAY_TEST_MODE === 'true',
        merchantInfo: {
            statementDescriptor: 'AetherPay Payment',
        },
    };
}
