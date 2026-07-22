import { BaseAdapter, AdapterResponse, PaymentRequest } from './base-adapter';
import crypto from 'crypto';

export class AdyenAdapter extends BaseAdapter {
    private apiKey: string;
    private merchantAccount: string;
    private environment: 'test' | 'live';
    private baseUrl: string;

    constructor(credentials: { api_key: string; merchant_account?: string; environment?: 'test' | 'live' }) {
        super(credentials);
        this.apiKey = credentials.api_key;
        this.merchantAccount = credentials.merchant_account || 'AetherPayMerchant';
        this.environment = credentials.environment || 'test';
        this.baseUrl = this.environment === 'live'
            ? 'https://checkout-live.adyen.com/v71'
            : 'https://checkout-test.adyen.com/v71';
    }

    async processPayment(request: PaymentRequest, cardData?: any): Promise<AdapterResponse> {
        try {
            // Adyen requires amount in minor units (cents)
            const amountInCents = Math.round(request.amount * 100);

            const adyenRequest = {
                amount: {
                    value: amountInCents,
                    currency: request.currency
                },
                reference: request.id,
                merchantAccount: this.merchantAccount,
                paymentMethod: cardData ? {
                    type: 'scheme',
                    number: cardData.number,
                    expiryMonth: String(cardData.expiryMonth),
                    expiryYear: String(cardData.expiryYear),
                    cvc: cardData.cvc,
                    holderName: cardData.holderName || 'Cardholder'
                } : {
                    type: 'scheme'
                },
                shopperReference: request.merchantId,
                returnUrl: (this.credentials as any).return_url || 'https://aetherpay.com/checkout/return'
            };

            // For production: Make actual API call
            // const response = await fetch(`${this.baseUrl}/payments`, {
            //     method: 'POST',
            //     headers: {
            //         'Content-Type': 'application/json',
            //         'X-API-Key': this.apiKey
            //     },
            //     body: JSON.stringify(adyenRequest)
            // });
            // const data = await response.json();

            // Simulation for testing (95% success rate)
            const isSuccess = Math.random() > 0.05;
            const resultCode = isSuccess ? 'Authorised' : 'Refused';
            const pspReference = `adyen-${Math.random().toString(36).substring(2, 9)}`;

            const simulatedResponse = {
                resultCode,
                pspReference,
                merchantReference: request.id,
                amount: {
                    value: amountInCents,
                    currency: request.currency
                },
                refusalReason: isSuccess ? undefined : 'FRAUD',
                refusalReasonCode: isSuccess ? undefined : '2'
            };

            return {
                success: resultCode === 'Authorised',
                pspReference: simulatedResponse.pspReference,
                errorMessage: simulatedResponse.refusalReason,
                rawResponse: simulatedResponse
            };

        } catch (error: any) {
            return {
                success: false,
                errorMessage: error.message,
                rawResponse: { error: error.message }
            };
        }
    }

    async processRefund(transaction: any, amount: number): Promise<AdapterResponse> {
        try {
            const amountInCents = Math.round(amount * 100);

            const refundRequest = {
                amount: {
                    value: amountInCents,
                    currency: transaction.currency
                },
                merchantAccount: this.merchantAccount,
                reference: `refund-${transaction.id}`
            };

            // For production:
            // const response = await fetch(`${this.baseUrl}/payments/${transaction.pspReference}/refunds`, {
            //     method: 'POST',
            //     headers: {
            //         'Content-Type': 'application/json',
            //         'X-API-Key': this.apiKey
            //     },
            //     body: JSON.stringify(refundRequest)
            // });

            // Simulation
            const pspReference = `adyen-refund-${Math.random().toString(36).substring(2, 9)}`;

            return {
                success: true,
                pspReference,
                rawResponse: {
                    status: 'received',
                    pspReference
                }
            };

        } catch (error: any) {
            return {
                success: false,
                errorMessage: error.message,
                rawResponse: { error: error.message }
            };
        }
    }

    async checkHealth(): Promise<boolean> {
        try {
            // For production: Ping Adyen's balance endpoint
            // const response = await fetch(`${this.baseUrl}/balance`, {
            //     headers: { 'X-API-Key': this.apiKey }
            // });
            // return response.ok;

            // Simulation
            return true;
        } catch {
            return false;
        }
    }

    handleWebhook(payload: any, signature: string): Promise<any> {
        // Adyen webhook signature verification
        // HMAC-SHA256 with notification credentials

        // For production:
        // const hmacKey = Buffer.from(this.webhookSecret, 'hex');
        // const data = JSON.stringify(payload);
        // const expectedSignature = crypto
        //     .createHmac('sha256', hmacKey)
        //     .update(data)
        //     .digest('base64');

        // if (expectedSignature !== signature) {
        //     throw new Error('Invalid webhook signature');
        // }

        // Process notification
        const notificationItem = payload.notificationItems?.[0]?.NotificationRequestItem;

        if (!notificationItem) {
            throw new Error('Invalid Adyen webhook format');
        }

        return Promise.resolve({
            pspType: 'ADYEN',
            eventType: notificationItem.eventCode, // AUTHORISATION, REFUND, CHARGEBACK
            pspReference: notificationItem.pspReference,
            status: notificationItem.success === 'true' ? 'COMPLETED' : 'FAILED',
            metadata: {
                merchantReference: notificationItem.merchantReference,
                amount: notificationItem.amount,
                eventDate: notificationItem.eventDate
            }
        });
    }
}
