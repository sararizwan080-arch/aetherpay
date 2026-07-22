import { BaseAdapter, AdapterResponse, PaymentRequest } from "./base-adapter";
import { Transaction } from "@prisma/client";

export class Shift4Adapter extends BaseAdapter {
    private apiKey: string;
    private baseUrl: string = "https://api.shift4.com";

    constructor(credentials: { api_key: string }) {
        super(credentials);
        this.apiKey = credentials.api_key;
    }

    async processPayment(request: PaymentRequest, cardData?: any): Promise<AdapterResponse> {
        try {
            console.log(`Shift4Adapter: Processing US card payment for ${request.id}`);

            // Shift4 request structure
            const shift4Request = {
                amount: Math.round(request.amount * 100),
                currency: request.currency.toUpperCase(),
                description: `AetherPay Order ${request.id}`,
                card: cardData ? {
                    number: cardData.number,
                    expMonth: cardData.expiryMonth,
                    expYear: cardData.expiryYear,
                    cvc: cardData.cvc
                } : "tok_visa" // Simulation token
            };

            // Simulation
            const isSuccess = Math.random() > 0.03; // High success rate for US cards
            const pspReference = `sh4_${Math.random().toString(36).substring(2, 12)}`;

            return {
                success: isSuccess,
                pspReference,
                errorMessage: isSuccess ? undefined : "Declined by Shift4 Risk Engine",
                rawResponse: {
                    id: pspReference,
                    created: Math.floor(Date.now() / 1000),
                    status: isSuccess ? "captured" : "failed",
                    amount: shift4Request.amount,
                    currency: shift4Request.currency
                }
            };
        } catch (error: any) {
            return {
                success: false,
                errorCode: "shift4_internal_error",
                errorMessage: error.message
            };
        }
    }

    async processRefund(transaction: Transaction, amount: number): Promise<AdapterResponse> {
        try {
            const pspReference = `sh4_ref_${Math.random().toString(36).substring(2, 12)}`;

            return {
                success: true,
                pspReference,
                rawResponse: {
                    status: "refunded",
                    amount: Math.round(amount * 100)
                }
            };
        } catch (error: any) {
            return {
                success: false,
                errorMessage: error.message
            };
        }
    }

    async checkHealth(): Promise<boolean> {
        // Ping /health or /version
        return true;
    }

    async handleWebhook(payload: any, signature: string): Promise<any> {
        // Shift4 webhooks
        return {
            pspType: "SHIFT4",
            eventType: payload.event_type || payload.type,
            pspReference: payload.data?.id || payload.id,
            status: (payload.type === "charge.succeeded" || payload.type === "charge.captured") ? "COMPLETED" : "FAILED",
            metadata: {
                payload
            }
        };
    }
}
