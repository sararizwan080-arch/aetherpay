import Stripe from 'stripe';
import { BasePSPAdapter } from './BaseAdapter';
import { UnifiedPaymentRequest, UnifiedPaymentResponse } from './types';

export class StripeAdapter extends BasePSPAdapter {
    id = 'stripe';
    name = 'Stripe';
    private client: Stripe;

    constructor(apiKey: string) {
        super();
        this.client = new Stripe(apiKey, {
            apiVersion: '2025-01-27.acacia' as any,
        });
    }

    async authorize(request: UnifiedPaymentRequest, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            this.log('Authorizing payment', { amount: request.amount });

            const paymentIntent = await this.client.paymentIntents.create({
                amount: Math.round(request.amount * 100),
                currency: request.currency.toLowerCase(),
                payment_method_types: ['card'],
                confirm: true,
                payment_method: request.paymentMethodId || 'pm_card_visa',
                return_url: request.returnUrl || 'http://localhost:3000/checkout/complete',
                capture_method: request.captureMethod || 'automatic',
                metadata: request.metadata,
                description: request.description,
            }, {
                // @ts-ignore - signal is supported in newer stripe-node but might show lint error depending on version
                signal
            });

            return this.mapResponse(paymentIntent);

        } catch (error: any) {
            this.logError('Authorization failed', error);
            return {
                success: false,
                reference: '',
                status: 'FAILED',
                rawResponse: error,
                error: {
                    code: this.mapErrorCode(error.code),
                    message: error.message,
                    declineCode: error.decline_code
                }
            };
        }
    }

    async capture(referenceId: string, amount?: number, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            const paymentIntent = await this.client.paymentIntents.capture(referenceId, {
                amount_to_capture: amount ? Math.round(amount * 100) : undefined
            }, {
                // @ts-ignore
                signal
            });
            return this.mapResponse(paymentIntent);
        } catch (error: any) {
            this.logError('Capture failed', error);
            throw error;
        }
    }

    async refund(referenceId: string, amount: number, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            const refund = await this.client.refunds.create({
                payment_intent: referenceId,
                amount: Math.round(amount * 100)
            }, {
                // @ts-ignore
                signal
            });
            return {
                success: refund.status === 'succeeded',
                reference: refund.id,
                status: refund.status === 'succeeded' ? 'REFUNDED' : 'FAILED',
                rawResponse: refund
            };
        } catch (error: any) {
            this.logError('Refund failed', error);
            throw error;
        }
    }

    async void(referenceId: string, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            const paymentIntent = await this.client.paymentIntents.cancel(referenceId, {}, {
                // @ts-ignore
                signal
            });
            return this.mapResponse(paymentIntent);
        } catch (error: any) {
            this.logError('Void failed', error);
            throw error;
        }
    }

    async getInquiry(referenceId: string, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            const paymentIntent = await this.client.paymentIntents.retrieve(referenceId, {
                // @ts-ignore
                signal
            });
            return this.mapResponse(paymentIntent);
        } catch (error: any) {
            this.logError('Inquiry failed', error);
            return {
                success: false,
                reference: referenceId,
                status: 'FAILED',
                rawResponse: error,
                error: {
                    code: 'INQUIRY_FAILED',
                    message: error.message
                }
            };
        }
    }

    private mapResponse(pi: Stripe.PaymentIntent): UnifiedPaymentResponse {
        const statusMap: Record<string, any> = {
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
            rawResponse: pi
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

    private mapErrorCode(stripeCode: string | null | undefined): string {
        if (!stripeCode) return 'UNKNOWN_ERROR';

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
