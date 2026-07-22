import { IPaymentAdapter, UnifiedPaymentRequest, UnifiedPaymentResponse, PSPStatus } from './types';
import { WebhookVerificationResult } from '../../types/webhook.types';
import * as mollieService from './mollieService';
import { logger } from '../../utils/logger';

export class MollieAdapter implements IPaymentAdapter {
    id = 'mollie';
    name = 'Mollie';
    private apiKey: string;
    private profileId?: string;

    constructor(credentials: Record<string, any>) {
        this.apiKey = credentials.api_key || credentials.apiKey;
        this.profileId = credentials.profile_id || credentials.profileId;

        if (!this.apiKey) throw new Error('Mollie API Key missing');
    }

    async authorize(request: UnifiedPaymentRequest, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            const result = await mollieService.processMolliePayment({
                amount: request.amount,
                currency: request.currency,
                description: request.description || 'Order',
                apiKey: this.apiKey,
                profileId: this.profileId
            });

            return {
                success: result.success,
                reference: result.reference || '',
                status: (result.status as PSPStatus) || 'PENDING',
                rawResponse: result as unknown as Record<string, unknown>,
                error: result.success ? undefined : {
                    code: 'PSP_ERROR',
                    message: result.error || 'Unknown error'
                }
            };
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            logger.error('[MollieAdapter] Authorization failed', { error: message });
            return {
                success: false,
                reference: '',
                status: 'FAILED',
                rawResponse: {},
                error: {
                    code: 'EXECUTION_ERROR',
                    message
                }
            };
        }
    }

    async refund(referenceId: string, amount: number, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            const result = await mollieService.processMollieRefund(referenceId, amount, this.apiKey);
            return {
                success: result.success,
                reference: result.reference || '',
                status: (result.status as PSPStatus) || 'PENDING',
                rawResponse: result as unknown as Record<string, unknown>,
                error: result.success ? undefined : {
                    code: 'REFUND_FAILED',
                    message: result.error || 'Refund failed'
                }
            };
        } catch (error: any) {
            return this.handleError('Refund', error);
        }
    }

    async capture(referenceId: string, amount?: number, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            // We need currency for capture. 
            // 1. Fetch payment to get currency
            const payment = await mollieService.getMolliePayment(referenceId, this.apiKey);
            if (!payment.success || !payment.rawResponse) {
                throw new Error('Could not retrieve payment for capture');
            }

            const currency = payment.rawResponse.amount?.currency || 'EUR';
            const captureAmount = amount || Number(payment.rawResponse.amount?.value);

            const result = await mollieService.captureMolliePayment(referenceId, captureAmount, currency, this.apiKey);
            return {
                success: result.success,
                reference: result.reference || '',
                status: (result.status as PSPStatus) || 'PENDING',
                rawResponse: result as unknown as Record<string, unknown>,
                error: result.success ? undefined : {
                    code: 'CAPTURE_FAILED',
                    message: result.error || 'Capture failed'
                }
            };
        } catch (error: any) {
            return this.handleError('Capture', error);
        }
    }

    async void(referenceId: string, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            const result = await mollieService.cancelMolliePayment(referenceId, this.apiKey);
            return {
                success: result.success,
                reference: result.reference || '',
                status: (result.status as PSPStatus) || 'CANCELLED',
                rawResponse: result as unknown as Record<string, unknown>,
                error: result.success ? undefined : {
                    code: 'VOID_FAILED',
                    message: result.error || 'Void failed'
                }
            };
        } catch (error: any) {
            return this.handleError('Void', error);
        }
    }

    async getInquiry(referenceId: string, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        try {
            const result = await mollieService.getMolliePayment(referenceId, this.apiKey);
            return {
                success: result.success,
                reference: result.reference || '',
                status: (result.status as PSPStatus) || 'PENDING',
                rawResponse: result as unknown as Record<string, unknown>,
                error: result.success ? undefined : {
                    code: 'INQUIRY_FAILED',
                    message: result.error || 'Inquiry failed'
                }
            };
        } catch (error: any) {
            return this.handleError('Inquiry', error);
        }
    }

    async verifyWebhook(headers: Record<string, string | string[] | undefined>, rawBody: Buffer, credentials: Record<string, unknown>): Promise<WebhookVerificationResult> {
        // Mollie's security model: re-fetch the payment using the ID from the webhook
        // to verify it exists and has a valid status. This prevents forged webhooks.
        try {
            const body = JSON.parse(rawBody.toString());
            const paymentId = body?.id;

            if (!paymentId || typeof paymentId !== 'string' || !paymentId.startsWith('tr_')) {
                return { valid: false, error: 'Missing or invalid Mollie payment ID in webhook body' };
            }

            // Re-fetch from Mollie API to verify the payment exists
            const verifyResult = await mollieService.getMolliePayment(paymentId, this.apiKey);

            if (!verifyResult.success && !verifyResult.rawResponse) {
                return { valid: false, error: `Could not verify payment ${paymentId} with Mollie API` };
            }

            return {
                valid: true,
                eventId: paymentId,
            };
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : String(err);
            logger.error('[MollieAdapter] Webhook verification failed', { error: message });
            return { valid: false, error: message };
        }
    }

    private handleError(context: string, error: any): UnifiedPaymentResponse {
        const message = error instanceof Error ? error.message : String(error);
        logger.error(`[MollieAdapter] ${context} failed`, { error: message });
        return {
            success: false,
            reference: '',
            status: 'FAILED',
            rawResponse: {},
            error: {
                code: 'EXECUTION_ERROR',
                message
            }
        };
    }
}
