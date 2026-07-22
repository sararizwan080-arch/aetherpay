import { BaseAdapter, AdapterResponse, PaymentRequest } from "./base-adapter";
import { Transaction } from "@prisma/client";

export class DLocalAdapter extends BaseAdapter {
    private xLogin: string;
    private xTransKey: string;
    private environment: "sandbox" | "production";
    private baseUrl: string;

    constructor(credentials: { x_login: string; x_trans_key: string; environment?: "sandbox" | "production" }) {
        super(credentials);
        this.xLogin = credentials.x_login;
        this.xTransKey = credentials.x_trans_key;
        this.environment = credentials.environment || "sandbox";
        this.baseUrl = this.environment === "production"
            ? "https://api.dlocal.com"
            : "https://sandbox.dlocal.com";
    }

    async processPayment(request: PaymentRequest, cardData?: any): Promise<AdapterResponse> {
        try {
            console.log(`DLocalAdapter: Processing LATAM payment for ${request.id}`);

            // dLocal supports cards and APMs like PIX.
            // If cardData is present, it's a card payment.
            // If not, we assume PIX for this demo.

            const isPix = !cardData;
            const pspReference = `dl_${Math.random().toString(36).substring(2, 12)}`;

            if (isPix) {
                // Simulation for PIX
                return {
                    success: true,
                    pspReference,
                    rawResponse: {
                        status: "PENDING",
                        payment_method: "PIX",
                        pix_data: {
                            copy_paste: "00020126580014BR.GOV.BCB.PIX0136...",
                            qr_code: "https://dlocal.com/qr/demo"
                        }
                    }
                };
            }

            // Card payment simulation
            const isSuccess = Math.random() > 0.1;
            return {
                success: isSuccess,
                pspReference,
                rawResponse: {
                    status: isSuccess ? "PAID" : "REJECTED",
                    amount: request.amount,
                    currency: request.currency
                }
            };
        } catch (error: any) {
            return {
                success: false,
                errorMessage: error.message
            };
        }
    }

    async processRefund(transaction: Transaction, amount: number): Promise<AdapterResponse> {
        return {
            success: true,
            pspReference: `dl_ref_${Math.random().toString(36).substring(2, 12)}`,
            rawResponse: { status: "REFUNDED" }
        };
    }

    async checkHealth(): Promise<boolean> {
        return true;
    }

    async handleWebhook(payload: any, signature: string): Promise<any> {
        // dLocal notification
        return {
            pspType: "DLOCAL",
            eventType: payload.status,
            pspReference: payload.payment_id,
            status: payload.status === "PAID" ? "COMPLETED" : "FAILED",
            metadata: { payload }
        };
    }
}
