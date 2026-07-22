/**
 * Worldpay PSP Adapter
 * Enterprise payment gateway for global merchants
 */

import { BaseAdapter, AdapterResponse, PSPCredentials, CardData } from "./base-adapter";

export class WorldpayAdapter extends BaseAdapter {
    private baseUrl: string;
    private merchantCode: string;
    private username: string;
    private password: string;

    constructor(credentials: PSPCredentials) {
        super(credentials);
        const isProduction = credentials.environment === "production";
        this.baseUrl = isProduction
            ? "https://api.worldpay.com/payments"
            : "https://try.access.worldpay.com/payments";
        this.merchantCode = credentials.merchant_code || credentials.merchant_id || "";
        this.username = credentials.username || "";
        this.password = credentials.password || credentials.secret_key || "";
    }

    private getAuthHeader(): string {
        const credentials = `${this.username}:${this.password}`;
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

            const response = await fetch(`${this.baseUrl}/authorizations`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": this.getAuthHeader(),
                    "WP-CorrelationId": crypto.randomUUID(),
                },
                body: JSON.stringify({
                    transactionReference: request.id || crypto.randomUUID(),
                    merchant: {
                        entity: this.merchantCode,
                    },
                    instruction: {
                        value: {
                            currency: request.currency,
                            amount: Math.round(request.amount * 100), // Worldpay uses minor units
                        },
                        narrative: {
                            line1: "Payment",
                        },
                        paymentInstrument: {
                            type: "card/plain",
                            cardNumber: cardData.number,
                            cardExpiryDate: {
                                month: parseInt(cardData.expiryMonth),
                                year: parseInt(cardData.expiryYear.length === 2 ? `20${cardData.expiryYear}` : cardData.expiryYear),
                            },
                            cvc: cardData.cvc,
                            cardHolderName: cardData.cardholderName,
                        },
                    },
                }),
            });

            const data = await response.json();

            if (data.outcome === "authorized") {
                return {
                    success: true,
                    pspReference: data.transactionReference,
                    rawResponse: data,
                };
            }

            return {
                success: false,
                errorMessage: data.description || data.message || "Authorization failed",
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
                `${this.baseUrl}/settlements/${transaction.pspReference}/refunds`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": this.getAuthHeader(),
                        "WP-CorrelationId": crypto.randomUUID(),
                    },
                    body: JSON.stringify({
                        value: amount ? {
                            amount: Math.round(amount * 100),
                        } : undefined,
                        reference: "Refund",
                    }),
                }
            );

            const data = await response.json();

            if (response.ok) {
                return {
                    success: true,
                    pspReference: data._links?.self?.href?.split("/").pop(),
                    rawResponse: data,
                };
            }

            return {
                success: false,
                errorMessage: data.description || data.message || "Refund failed",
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
            // Simple credential check
            return !!this.getAuthHeader();
        } catch {
            return false;
        }
    }
}
