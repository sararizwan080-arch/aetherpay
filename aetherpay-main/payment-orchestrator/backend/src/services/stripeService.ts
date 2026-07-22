import Stripe from 'stripe';
import { logger } from '../utils/logger';

const STRIPE_API_VERSION = '2025-01-27.acacia';

const stripeClient = (apiKey: string) => new Stripe(apiKey, {
    apiVersion: STRIPE_API_VERSION as Stripe.LatestApiVersion,
});

const getReturnUrl = (): string => {
    const url = process.env.CHECKOUT_RETURN_URL;
    if (!url) {
        throw new Error('CHECKOUT_RETURN_URL environment variable is required');
    }
    return url;
};

export interface StripeChargeRequest {
    apiKey: string; // [NEW] Required for BYOK (Bring Your Own Key)
    amount: number;
    currency: string;
    description?: string;
    metadata?: Record<string, string>;
    paymentMethodId?: string;
}

/**
 * Process a payment using Stripe Payment Intents API
 */
export async function processStripePayment(data: StripeChargeRequest) {
    try {
        logger.info(`[StripeService] Processing payment`, { amount: data.amount, currency: data.currency });

        // Initialize Stripe with the MERCHANT'S key, not the Platform's
        const stripe = stripeClient(data.apiKey);

        if (!data.paymentMethodId) {
            throw new Error('paymentMethodId is required — cannot process without a valid payment method');
        }

        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(data.amount * 100), // Stripe expects cents
            currency: data.currency.toLowerCase(),
            metadata: data.metadata,
            description: data.description || 'AetherPay Transaction',
            payment_method_types: ['card'],
            confirm: true,
            payment_method: data.paymentMethodId,
            return_url: getReturnUrl(),
            capture_method: 'automatic',
        });

        // Handle 3D Secure (High-Risk Requirement)
        if (paymentIntent.status === 'requires_action' || (paymentIntent.status as string) === 'requires_source_action') {
            return {
                success: true, // It's "successful" in that we got the next step
                reference: paymentIntent.id,
                status: 'AUTHORIZING', // New status for 3DS flow
                details: {
                    clientSecret: paymentIntent.client_secret,
                    nextAction: paymentIntent.next_action
                }
            };
        }

        return {
            success: paymentIntent.status === 'succeeded',
            reference: paymentIntent.id,
            status: paymentIntent.status === 'succeeded' ? 'COMPLETED' : 'PENDING',
            details: paymentIntent
        };
    } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        logger.error('[StripeService] Error', { error: err.message });
        return {
            success: false,
            error: err.message,
            status: 'FAILED'
        };
    }
}

/**
 * Process a refund through Stripe
 */
export async function processStripeRefund(paymentIntentId: string, amount: number, apiKey: string) {
    try {
        // Initialize Stripe with the MERCHANT'S key
        const stripe = stripeClient(apiKey);

        const refund = await stripe.refunds.create({
            payment_intent: paymentIntentId,
            amount: Math.round(amount * 100),
        });

        return {
            success: refund.status === 'succeeded',
            reference: refund.id,
            status: refund.status === 'succeeded' ? 'COMPLETED' : 'FAILED'
        };
    } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        logger.error('[StripeService] Refund Error', { error: err.message });
        throw err;
    }
}

export default {
    processStripePayment,
    processStripeRefund
};
