import { BaseAdapter, AdapterResponse, PaymentRequest } from "./base-adapter";
import { Transaction } from "@prisma/client";

export class FintectureAdapter extends BaseAdapter {
    private appId: string;
    private appSecret: string;
    private privateKey: string;
    private environment: "sandbox" | "production";
    private baseUrl: string;

    constructor(credentials: { app_id: string; app_secret: string; private_key: string; environment?: "sandbox" | "production" }) {
        super(credentials);
        this.appId = credentials.app_id;
        this.appSecret = credentials.app_secret;
        this.privateKey = credentials.private_key;
        this.environment = credentials.environment || "sandbox";
        this.baseUrl = this.environment === "production"
            ? "https://api.fintecture.com"
            : "https://api-sandbox.fintecture.com";
    }

    /**
     * Fintecture (Open Banking) usually requires a redirect.
     * If cardData is provided, we return an error as Fintecture is A2A only.
     */
    async processPayment(request: PaymentRequest, cardData?: any): Promise<AdapterResponse> {
        try {
            console.log(`FintectureAdapter: Initiating PIS payment for ${request.id}`);

            if (cardData) {
                return {
                    success: false,
                    errorCode: "invalid_payment_method",
                    errorMessage: "Fintecture only supports Open Banking (A2A) payments."
                };
            }

            // In production, we would:
            // 1. Get an Access Token (OAuth2 Client Credentials)
            // 2. Create the PIS session: POST /pis/v2/connect

            // Simulation
            const pspReference = `ft-${Math.random().toString(36).substring(2, 10)}`;
            const redirectUrl = `${this.baseUrl}/pis/v2/connect?session=${pspReference}`;

            return {
                success: true, // Success here means the session was created successfully
                pspReference,
                rawResponse: {
                    status: "PENDING_REDIRECT",
                    redirectUrl,
                    provider: "fintecture"
                }
            };
        } catch (error: any) {
            return {
                success: false,
                errorCode: "internal_error",
                errorMessage: error.message
            };
        }
    }

    async processRefund(transaction: Transaction, amount: number): Promise<AdapterResponse> {
        try {
            // Fintecture supports refunds via the /pis/v2/refunds endpoint
            const pspReference = `ft-ref-${Math.random().toString(36).substring(2, 10)}`;

            return {
                success: true,
                pspReference,
                rawResponse: {
                    status: "processed",
                    amount,
                    currency: transaction.currency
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
        // Ping Fintecture health check or auth endpoint
        return true;
    }

    async handleWebhook(payload: any, signature: string): Promise<any> {
        // Verify signature using the appSecret
        // Fintecture sends webhooks when the payment is completed

        const status = payload.status; // finalized, settled, etc.

        return {
            pspType: "FINTECTURE",
            eventType: payload.type,
            pspReference: payload.meta?.session_id || payload.id,
            status: status === "finalized" || status === "settled" ? "COMPLETED" : "FAILED",
            metadata: {
                payload
            }
        };
    }
}
