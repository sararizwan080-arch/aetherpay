import { IPaymentAdapter, UnifiedPaymentRequest, UnifiedPaymentResponse, PSPStatus } from './types';
import * as mollieService from '../mollieService';
import { logger } from '../../utils/logger';

export class MollieAdapter implements IPaymentAdapter {
    id = 'mollie';
    name = 'Mollie';
    private apiKey: string;
    private profileId?: string;

    constructor(credentials: { api_key: string; profile_id?: string }) {
        this.apiKey = credentials.api_key;
        this.profileId = credentials.profile_id;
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
        throw new Error('Refund not implemented for MollieAdapter');
    }

    async capture(referenceId: string, amount?: number, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        throw new Error('Capture not supported by this adapter');
    }

    async void(referenceId: string, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        throw new Error('Void not supported by this adapter');
    }

    async getInquiry(referenceId: string, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        throw new Error('Inquiry not implemented for MollieAdapter');
    }
}
