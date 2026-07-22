import Stripe from "stripe";
import { BaseAdapter, AdapterResponse, PaymentRequest } from "./base-adapter";

export class StripeAdapter extends BaseAdapter {
    private client: Stripe;

    constructor(credentials: any) {
        super(credentials);
        // Stripe expects the secret key
        this.client = new Stripe(credentials.api_key || credentials.secret_key, {
            apiVersion: "2023-10-16" as any,
        });
    }

    async processPayment(request: PaymentRequest, cardData?: any): Promise<AdapterResponse> {
        try {
            console.log(`StripeAdapter: Processing transaction ${request.id}`);

            // 1. Create a PaymentIntent
            const paymentIntent = await this.client.paymentIntents.create({
                amount: Math.round(Number(request.amount) * 100), // Stripe uses cents
                currency: request.currency.toLowerCase(),
                confirm: true,
                payment_method_data: cardData ? {
                    type: 'card',
                    card: {
                        number: cardData.number,
                        exp_month: cardData.expiryMonth,
                        exp_year: cardData.expiryYear,
                        cvc: cardData.cvc
                    }
                } as any : undefined,
                payment_method: cardData ? undefined : "pm_card_visa",
                automatic_payment_methods: cardData ? undefined : { enabled: true, allow_redirects: 'never' },
                metadata: {
                    aetherpay_transaction_id: request.id
                },
                return_url: (this.credentials as any).return_url || "https://aetherpay.com/checkout/success"
            });

            const status = paymentIntent.status;
            const actionRequired = status === ("requires_action" as any) || status === ("requires_source_action" as any);
            const redirectUrl = paymentIntent.next_action?.redirect_to_url?.url;

            return {
                success: status === "succeeded",
                pspReference: paymentIntent.id,
                nextAction: actionRequired && redirectUrl ? {
                    type: "REDIRECT",
                    url: redirectUrl,
                    method: "GET"
                } : undefined,
                rawResponse: paymentIntent
            };

        } catch (error: any) {
            console.error("StripeAdapter Error:", error);
            return {
                success: false,
                errorCode: error.code || "stripe_error",
                errorMessage: error.message,
                rawResponse: error
            };
        }
    }

    async processRefund(transaction: any, amount: number): Promise<AdapterResponse> {
        try {
            const refund = await this.client.refunds.create({
                payment_intent: transaction.pspReference,
                amount: Math.round(amount * 100)
            });

            return {
                success: refund.status === "succeeded",
                pspReference: refund.id,
                rawResponse: refund
            };
        } catch (error: any) {
            return {
                success: false,
                errorCode: error.code,
                errorMessage: error.message
            };
        }
    }

    async checkHealth(): Promise<boolean> {
        try {
            await this.client.balance.retrieve();
            return true;
        } catch (err) {
            return false;
        }
    }

    handleWebhook(payload: any, signature: string): Promise<any> {
        // Stripe webhook signature verification
        // In production, verify using: stripe.webhooks.constructEvent(body, signature, webhookSecret)

        // For now, process the event directly
        const event = payload;

        return Promise.resolve({
            pspType: 'STRIPE',
            eventType: event.type, // payment_intent.succeeded, charge.refunded, etc.
            pspReference: event.data?.object?.id || event.id,
            status: event.type.includes('succeeded') ? 'COMPLETED' : 'FAILED',
            metadata: {
                eventId: event.id,
                created: event.created,
                data: event.data
            }
        });
    }
}
