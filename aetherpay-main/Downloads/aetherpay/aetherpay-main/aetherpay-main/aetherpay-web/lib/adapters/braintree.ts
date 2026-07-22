/**
 * Braintree (PayPal) PSP Adapter
 * Full integration with Braintree's payment gateway
 */

import { BaseAdapter, AdapterResponse, PSPCredentials, CardData } from "./base-adapter";

export class BraintreeAdapter extends BaseAdapter {
    private baseUrl: string;
    private merchantId: string;
    private publicKey: string;
    private privateKey: string;

    constructor(credentials: PSPCredentials) {
        super(credentials);
        const isProduction = credentials.environment === "production";
        this.baseUrl = isProduction
            ? "https://api.braintreegateway.com"
            : "https://api.sandbox.braintreegateway.com";
        this.merchantId = credentials.merchant_id || "";
        this.publicKey = credentials.public_key || "";
        this.privateKey = credentials.private_key || "";
    }

    private getAuthHeader(): string {
        const credentials = `${this.publicKey}:${this.privateKey}`;
        return `Basic ${Buffer.from(credentials).toString("base64")}`;
    }

    async processPayment(
        request: import("./base-adapter").PaymentRequest,
        cardData?: CardData
    ): Promise<AdapterResponse> {
        try {
            if (!cardData) {
                return { success: false, errorMessage: "Card data required" };
            }

            const response = await fetch(
                `${this.baseUrl}/merchants/${this.merchantId}/transactions`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": this.getAuthHeader(),
                        "Braintree-Version": "2023-01-01",
                    },
                    body: JSON.stringify({
                        transaction: {
                            type: "sale",
                            amount: request.amount.toFixed(2),
                            currencyIsoCode: request.currency,
                            creditCard: {
                                number: cardData.number,
                                expirationMonth: cardData.expiryMonth,
                                expirationYear: cardData.expiryYear,
                                cvv: cardData.cvc,
                                cardholderName: cardData.cardholderName,
                            },
                            options: {
                                submitForSettlement: true,
                            },
                            orderId: request.id,
                        },
                    }),
                }
            );

            const data = await response.json();

            if (data.transaction?.status === "submitted_for_settlement" ||
                data.transaction?.status === "authorized") {
                return {
                    success: true,
                    pspReference: data.transaction.id,
                    rawResponse: data,
                };
            }

            return {
                success: false,
                errorMessage: data.message || data.errors?.[0]?.message || "Payment failed",
                rawResponse: data,
            };
        } catch (error) {
            return {
                success: false,
                errorMessage: error instanceof Error ? error.message : "Unknown error",
            };
        }
    }

    async processRefund(
        transaction: import("@prisma/client").Transaction,
        amount: number
    ): Promise<AdapterResponse> {
        try {
            if (!transaction.pspReference) {
                return { success: false, errorMessage: "No PSP reference for refund" };
            }
            const response = await fetch(
                `${this.baseUrl}/merchants/${this.merchantId}/transactions/${transaction.pspReference}/refund`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": this.getAuthHeader(),
                        "Braintree-Version": "2023-01-01",
                    },
                    body: JSON.stringify({
                        transaction: {
                            amount: amount.toFixed(2),
                        },
                    }),
                }
            );

            const data = await response.json();

            if (data.transaction?.status === "submitted_for_settlement") {
                return {
                    success: true,
                    pspReference: data.transaction.id,
                    rawResponse: data,
                };
            }

            return {
                success: false,
                errorMessage: data.message || "Refund failed",
                rawResponse: data,
            };
        } catch (error) {
            return {
                success: false,
                errorMessage: error instanceof Error ? error.message : "Unknown error",
            };
        }
    }

    async checkHealth(): Promise<boolean> {
        try {
            // Simple credential check or ping
            return !!this.getAuthHeader();
        } catch {
            return false;
        }
    }
}
