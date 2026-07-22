import { BasePSPAdapter } from './BaseAdapter';
import { UnifiedPaymentRequest, UnifiedPaymentResponse } from './types';
import axios from 'axios';

export class PaypalAdapter extends BasePSPAdapter {
    id = 'paypal';
    name = 'PayPal';

    private clientId: string;
    private secretKey: string;
    private baseUrl: string;

    constructor(credentials: { client_id: string; secret_key: string }) {
        super();
        this.clientId = credentials.client_id;
        this.secretKey = credentials.secret_key;
        this.baseUrl = process.env.NODE_ENV === 'production'
            ? 'https://api-m.paypal.com'
            : 'https://api-m.sandbox.paypal.com';
    }

    private async getAccessToken(signal?: AbortSignal): Promise<string> {
        const auth = Buffer.from(`${this.clientId}:${this.secretKey}`).toString('base64');
        const response = await axios.post(`${this.baseUrl}/v1/oauth2/token`, 'grant_type=client_credentials', {
            headers: {
                Authorization: `Basic ${auth}`,
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            // @ts-ignore
            signal
        });
        return (response.data as any).access_token;
    }

    async authorize(request: UnifiedPaymentRequest, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            const token = await this.getAccessToken(signal);
            const response = await axios.post(`${this.baseUrl}/v2/checkout/orders`, {
                intent: 'CAPTURE',
                purchase_units: [{
                    amount: {
                        currency_code: request.currency.toUpperCase(),
                        value: request.amount.toString()
                    },
                    description: request.description,
                    custom_id: (request.metadata as any)?.transactionId
                }],
                application_context: {
                    return_url: request.returnUrl,
                    cancel_url: request.returnUrl
                }
            }, {
                headers: { Authorization: `Bearer ${token}` },
                // @ts-ignore
                signal
            });

            const data = response.data as any;
            const link = data.links.find((l: any) => l.rel === 'approve');

            return {
                success: true,
                reference: data.id,
                status: 'PENDING',
                rawResponse: data,
                nextAction: link ? {
                    type: 'redirect',
                    url: link.href
                } : undefined
            };

        } catch (error: any) {
            this.logError('Authorization failed', error);
            return {
                success: false,
                reference: '',
                status: 'FAILED',
                rawResponse: error?.response?.data || error
            };
        }
    }

    async capture(referenceId: string, amount?: number, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            const token = await this.getAccessToken(signal);
            const response = await axios.post(`${this.baseUrl}/v2/checkout/orders/${referenceId}/capture`, {}, {
                headers: { Authorization: `Bearer ${token}` },
                // @ts-ignore
                signal
            });

            const data = response.data as any;
            return {
                success: data.status === 'COMPLETED',
                reference: data.id,
                status: data.status === 'COMPLETED' ? 'COMPLETED' : 'FAILED',
                rawResponse: data
            };
        } catch (error: any) {
            this.logError('Capture failed', error);
            throw error;
        }
    }

    async refund(referenceId: string, amount: number, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            const token = await this.getAccessToken(signal);
            const response = await axios.post(`${this.baseUrl}/v2/payments/captures/${referenceId}/refund`, {
                amount: {
                    currency_code: 'USD', // Should be dynamic
                    value: amount.toString()
                }
            }, {
                headers: { Authorization: `Bearer ${token}` },
                // @ts-ignore
                signal
            });

            const data = response.data as any;
            return {
                success: data.status === 'COMPLETED',
                reference: data.id,
                status: 'REFUNDED',
                rawResponse: data
            };
        } catch (error: any) {
            this.logError('Refund failed', error);
            throw error;
        }
    }

    async void(referenceId: string, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            const token = await this.getAccessToken(signal);
            const response = await axios.post(`${this.baseUrl}/v2/checkout/orders/${referenceId}/authorize`, {}, {
                headers: { Authorization: `Bearer ${token}` },
                // @ts-ignore
                signal
            });
            const data = response.data as any;
            return {
                success: true,
                reference: data.id,
                status: 'FAILED', // Voiding is effectively failing/cancelling
                rawResponse: data
            };
        } catch (error: any) {
            this.logError('Void failed', error);
            throw error;
        }
    }

    async getInquiry(referenceId: string, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            const token = await this.getAccessToken(signal);
            const response = await axios.get(`${this.baseUrl}/v2/checkout/orders/${referenceId}`, {
                headers: { Authorization: `Bearer ${token}` },
                // @ts-ignore
                signal
            });
            const data = response.data as any;
            return {
                success: true,
                reference: data.id,
                status: data.status === 'COMPLETED' ? 'COMPLETED' : 'PENDING',
                rawResponse: data
            };
        } catch (error: any) {
            this.logError('Inquiry failed', error);
            throw error;
        }
    }
}
