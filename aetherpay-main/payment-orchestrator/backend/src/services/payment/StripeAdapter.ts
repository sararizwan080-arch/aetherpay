import Stripe from 'stripe';
import { BasePSPAdapter } from './BaseAdapter';
import { UnifiedPaymentRequest, UnifiedPaymentResponse, PSPStatus } from './types';

const STRIPE_API_VERSION = '2025-01-27.acacia';

const getReturnUrl = (requestUrl?: string): string => {
    if (requestUrl) return requestUrl;
    const url = process.env.CHECKOUT_RETURN_URL;
    if (!url) {
        throw new Error('CHECKOUT_RETURN_URL environment variable is required');
    }
    return url;
};

export class StripeAdapter extends BasePSPAdapter {
    id = 'stripe';
    name = 'Stripe';
    private client: Stripe;

    constructor(apiKey: string) {
        super();
        this.client = new Stripe(apiKey, {
            apiVersion: STRIPE_API_VERSION as Stripe.LatestApiVersion,
        });
    }

    async authorize(request: UnifiedPaymentRequest, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            this.log('Authorizing payment', { amount: request.amount });

            if (!request.paymentMethodId) {
                throw new Error('paymentMethodId is required — cannot process without a valid payment method');
            }

            const paymentIntent = await this.client.paymentIntents.create({
                amount: Math.round(request.amount * 100),
                currency: request.currency.toLowerCase(),
                payment_method_types: ['card'],
                confirm: true,
                payment_method: request.paymentMethodId,
                return_url: getReturnUrl(request.returnUrl),
                capture_method: request.captureMethod || 'automatic',
                metadata: request.metadata as Record<string, string> | undefined,
                description: request.description,
            });

            return this.mapResponse(paymentIntent);

        } catch (error: unknown) {
            const err = error instanceof Error ? error : new Error(String(error));
            const stripeErr = error as { code?: string; decline_code?: string };
            this.logError('Authorization failed', err);
            return {
                success: false,
                reference: '',
                status: 'FAILED',
                rawResponse: {},
                error: {
                    code: this.mapErrorCode(stripeErr.code),
                    message: err.message,
                    declineCode: stripeErr.decline_code
                }
            };
        }
    }

    async capture(referenceId: string, amount?: number, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            const paymentIntent = await this.client.paymentIntents.capture(referenceId, {
                amount_to_capture: amount ? Math.round(amount * 100) : undefined
            });
            return this.mapResponse(paymentIntent);
        } catch (error: unknown) {
            const err = error instanceof Error ? error : new Error(String(error));
            this.logError('Capture failed', err);
            throw err;
        }
    }

    async refund(referenceId: string, amount: number, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            const refund = await this.client.refunds.create({
                payment_intent: referenceId,
                amount: Math.round(amount * 100)
            });
            return {
                success: refund.status === 'succeeded',
                reference: refund.id,
                status: refund.status === 'succeeded' ? 'REFUNDED' : 'FAILED',
                rawResponse: refund as any
            };
        } catch (error: unknown) {
            const err = error instanceof Error ? error : new Error(String(error));
            this.logError('Refund failed', err);
            throw err;
        }
    }

    async void(referenceId: string, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            const paymentIntent = await this.client.paymentIntents.cancel(referenceId);
            return this.mapResponse(paymentIntent);
        } catch (error: unknown) {
            const err = error instanceof Error ? error : new Error(String(error));
            this.logError('Void failed', err);
            throw err;
        }
    }

    async getInquiry(referenceId: string, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            const paymentIntent = await this.client.paymentIntents.retrieve(referenceId);
            return this.mapResponse(paymentIntent);
        } catch (error: unknown) {
            const err = error instanceof Error ? error : new Error(String(error));
            this.logError('Inquiry failed', err);
            return {
                success: false,
                reference: referenceId,
                status: 'FAILED',
                rawResponse: {},
                error: {
                    code: 'INQUIRY_FAILED',
                    message: err.message
                }
            };
        }
    }

    private mapResponse(pi: Stripe.PaymentIntent): UnifiedPaymentResponse {
        const statusMap: Record<string, PSPStatus> = {
            'succeeded': 'COMPLETED',
            'requires_action': 'AUTHORIZING',
            'requires_confirmation': 'PENDING',
            'processing': 'PENDING',
            'requires_payment_method': 'FAILED',
            'canceled': 'FAILED'
        };

        const response: UnifiedPaymentResponse = {
            success: ['succeeded', 'requires_action', 'processing'].includes(pi.status),
            reference: pi.id,
            status: statusMap[pi.status] || 'PENDING',
            rawResponse: pi as any
        };

        if (pi.status === 'requires_action' && pi.next_action) {
            response.nextAction = {
                type: 'redirect',
                url: pi.next_action.redirect_to_url?.url || undefined,
                clientSecret: pi.client_secret || undefined
            };
        }

        return response;
    }

    private mapErrorCode(stripeCode: unknown): string {
        if (!stripeCode || typeof stripeCode !== 'string') return 'UNKNOWN_ERROR';

        const mapping: Record<string, string> = {
            'card_declined': 'DECLINED',
            'expired_card': 'EXPIRED',
            'incorrect_cvc': 'INVALID_CVC',
            'processing_error': 'SYSTEM_ERROR',
            'rate_limit': 'PROVIDER_LIMIT'
        };
        return mapping[stripeCode] || 'UNKNOWN_ERROR';
    }
}
