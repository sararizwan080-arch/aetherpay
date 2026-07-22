import { BaseAdapter, AdapterResponse, PaymentRequest } from "./base-adapter";
import { Transaction } from "@prisma/client";

/**
 * EmerchantPay Adapter for High-Risk Processing
 * 
 * This adapter integrates with EmerchantPay's Genesis Gateway API.
 * Documentation: https://emerchantpay.github.io/gateway-api-docs/
 * 
 * REQUIRED CREDENTIALS:
 * - username: API Username
 * - password: API Password
 * - token: Terminal Token
 * - environment: "staging" | "production"
 */
export class EmerchantpayAdapter extends BaseAdapter {
    private baseUrl: string;
    private username: string;
    private password: string;
    private terminalToken: string;

    constructor(credentials: Record<string, string>) {
        super(credentials);

        this.username = credentials.username || '';
        this.password = credentials.password || '';
        this.terminalToken = credentials.token || credentials.terminal_token || '';

        // Set environment
        const isProduction = credentials.environment === 'production';
        this.baseUrl = isProduction
            ? 'https://gate.emerchantpay.net'
            : 'https://staging.gate.emerchantpay.net';
    }

    async processPayment(request: PaymentRequest, cardData?: CardData): Promise<AdapterResponse> {
        try {
            console.log(`EmerchantpayAdapter: Processing transaction ${request.id}`);

            const payload = {
                payment_transaction: {
                    transaction_type: "sale",
                    transaction_id: request.id,
                    amount: Math.round(request.amount * 100), // Cents
                    currency: request.currency.toUpperCase(),
                    customer_email: request.customerEmail || "customer@aether.pay",
                    card_holder: cardData?.cardholderName || "Card Holder",
                    card_number: cardData?.number,
                    expiration_month: cardData?.expiryMonth,
                    expiration_year: cardData?.expiryYear,
                    cvv: cardData?.cvc,
                    billing_address: cardData?.billingAddress || {},
                    notification_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/webhooks/emerchantpay`,
                    return_success_url: `${process.env.NEXT_PUBLIC_APP_URL}/checkout/success`,
                    return_failure_url: `${process.env.NEXT_PUBLIC_APP_URL}/checkout/failure`,
                }
            };

            const response = await fetch(`${this.baseUrl}/process/${this.terminalToken}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/xml',
                    'Authorization': 'Basic ' + Buffer.from(`${this.username}:${this.password}`).toString('base64'),
                },
                body: this.buildXmlPayload(payload),
            });

            const responseText = await response.text();
            const result = this.parseXmlResponse(responseText);

            if (result.status === 'approved') {
                return {
                    success: true,
                    pspReference: result.unique_id,
                    rawResponse: result,
                };
            }

            // Handle 3DS required
            if (result.status === 'pending_async' && result.redirect_url) {
                return {
                    success: false,
                    pspReference: result.unique_id,
                    nextAction: {
                        type: "REDIRECT",
                        url: result.redirect_url,
                        method: "GET",
                    },
                    rawResponse: result,
                };
            }

            return {
                success: false,
                errorCode: result.code || 'emerchantpay_error',
                errorMessage: result.message || 'Transaction failed',
                rawResponse: result,
            };

        } catch (error: unknown) {
            const err = error as Error;
            console.error("EmerchantpayAdapter Error:", err);
            return {
                success: false,
                errorCode: "adapter_error",
                errorMessage: err.message,
            };
        }
    }

    async processRefund(transaction: Transaction, amount: number): Promise<AdapterResponse> {
        try {
            const payload = {
                payment_transaction: {
                    transaction_type: "refund",
                    reference_id: transaction.pspReference,
                    amount: Math.round(amount * 100),
                    currency: transaction.currency,
                }
            };

            const response = await fetch(`${this.baseUrl}/process/${this.terminalToken}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/xml',
                    'Authorization': 'Basic ' + Buffer.from(`${this.username}:${this.password}`).toString('base64'),
                },
                body: this.buildXmlPayload(payload),
            });

            const responseText = await response.text();
            const result = this.parseXmlResponse(responseText);

            return {
                success: result.status === 'approved',
                pspReference: result.unique_id,
                errorMessage: result.status !== 'approved' ? result.message : undefined,
                rawResponse: result,
            };

        } catch (error: unknown) {
            const err = error as Error;
            return {
                success: false,
                errorCode: "refund_error",
                errorMessage: err.message,
            };
        }
    }

    async checkHealth(): Promise<boolean> {
        // Emerchantpay doesn't have a dedicated health endpoint
        // We verify credentials by checking if we can access the API
        try {
            const response = await fetch(`${this.baseUrl}/process/${this.terminalToken}`, {
                method: 'OPTIONS',
                headers: {
                    'Authorization': 'Basic ' + Buffer.from(`${this.username}:${this.password}`).toString('base64'),
                },
            });
            return response.status !== 401;
        } catch {
            return false;
        }
    }

    /**
     * Build XML payload for Genesis Gateway
     */
    private buildXmlPayload(data: Record<string, unknown>): string {
        const transaction = data.payment_transaction as Record<string, unknown>;

        let xml = '<?xml version="1.0" encoding="UTF-8"?>';
        xml += '<payment_transaction>';

        for (const [key, value] of Object.entries(transaction)) {
            if (value !== undefined && value !== null) {
                if (typeof value === 'object') {
                    xml += `<${key}>`;
                    for (const [subKey, subValue] of Object.entries(value as Record<string, unknown>)) {
                        xml += `<${subKey}>${this.escapeXml(String(subValue))}</${subKey}>`;
                    }
                    xml += `</${key}>`;
                } else {
                    xml += `<${key}>${this.escapeXml(String(value))}</${key}>`;
                }
            }
        }

        xml += '</payment_transaction>';
        return xml;
    }

    /**
     * Parse XML response from Genesis Gateway
     */
    private parseXmlResponse(xml: string): Record<string, string> {
        const result: Record<string, string> = {};

        // Simple XML parser for key elements
        const fields = ['status', 'unique_id', 'code', 'message', 'redirect_url', 'transaction_id'];

        for (const field of fields) {
            const match = xml.match(new RegExp(`<${field}>([^<]*)</${field}>`));
            if (match) {
                result[field] = match[1];
            }
        }

        return result;
    }

    private escapeXml(str: string): string {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }
}

interface CardData {
    number: string;
    expiryMonth: string;
    expiryYear: string;
    cvc: string;
    cardholderName?: string;
    billingAddress?: Record<string, string>;
}
