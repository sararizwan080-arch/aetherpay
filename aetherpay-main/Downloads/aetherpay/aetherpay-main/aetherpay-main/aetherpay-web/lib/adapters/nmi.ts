import { BaseAdapter, AdapterResponse, PaymentRequest } from "./base-adapter";
import { Transaction } from "@repo/database";

/**
 * NMI (Network Merchants Inc) Adapter
 * 
 * This adapter integrates with NMI's Direct Post API.
 * Documentation: https://docs.nmi.com/
 * 
 * REQUIRED CREDENTIALS:
 * - api_key: Security Key from NMI Portal
 * - environment: "sandbox" | "production"
 */
export class NMIAdapter extends BaseAdapter {
    private baseUrl: string;
    private apiKey: string;

    constructor(credentials: Record<string, string>) {
        super(credentials);

        this.apiKey = credentials.api_key || credentials.security_key || '';

        // NMI uses the same endpoint for sandbox and production
        // Just different API keys
        this.baseUrl = 'https://secure.nmi.com/api/transact.php';
    }

    async processPayment(request: PaymentRequest, cardData?: CardData): Promise<AdapterResponse> {
        try {
            console.log(`NMIAdapter: Processing transaction ${request.id}`);

            const params = new URLSearchParams({
                security_key: this.apiKey,
                type: 'sale',
                amount: request.amount.toFixed(2),
                ccnumber: cardData?.number || '',
                ccexp: `${cardData?.expiryMonth}${cardData?.expiryYear?.slice(-2)}`, // MMYY format
                cvv: cardData?.cvc || '',
                orderid: request.id,
                email: request.customerEmail || '',
                currency: request.currency.toUpperCase(),
            });

            const response = await fetch(this.baseUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: params.toString(),
            });

            const responseText = await response.text();
            const result = this.parseResponse(responseText);

            if (result.response === '1') {
                return {
                    success: true,
                    pspReference: result.transactionid,
                    rawResponse: result,
                };
            }

            return {
                success: false,
                errorCode: result.response_code || 'nmi_error',
                errorMessage: result.responsetext || 'Transaction declined',
                rawResponse: result,
            };

        } catch (error: unknown) {
            const err = error as Error;
            console.error("NMIAdapter Error:", err);
            return {
                success: false,
                errorCode: "adapter_error",
                errorMessage: err.message,
            };
        }
    }

    async processRefund(transaction: Transaction, amount: number): Promise<AdapterResponse> {
        try {
            const params = new URLSearchParams({
                security_key: this.apiKey,
                type: 'refund',
                transactionid: transaction.pspReference || '',
                amount: amount.toFixed(2),
            });

            const response = await fetch(this.baseUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: params.toString(),
            });

            const responseText = await response.text();
            const result = this.parseResponse(responseText);

            return {
                success: result.response === '1',
                pspReference: result.transactionid,
                errorMessage: result.response !== '1' ? result.responsetext : undefined,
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
        try {
            // NMI validates API key on any request
            const params = new URLSearchParams({
                security_key: this.apiKey,
                type: 'validate',
            });

            const response = await fetch(this.baseUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: params.toString(),
            });

            const responseText = await response.text();
            return !responseText.includes('Invalid Security Key');
        } catch {
            return false;
        }
    }

    /**
     * Parse NMI's URL-encoded response
     */
    private parseResponse(response: string): Record<string, string> {
        const result: Record<string, string> = {};
        const pairs = response.split('&');

        for (const pair of pairs) {
            const [key, value] = pair.split('=');
            result[decodeURIComponent(key)] = decodeURIComponent(value || '');
        }

        return result;
    }
}

interface CardData {
    number: string;
    expiryMonth: string;
    expiryYear: string;
    cvc: string;
}
