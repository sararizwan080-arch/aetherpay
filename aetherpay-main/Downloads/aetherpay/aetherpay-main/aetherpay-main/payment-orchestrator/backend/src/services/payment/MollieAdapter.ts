import { IPaymentAdapter, UnifiedPaymentRequest, UnifiedPaymentResponse } from './types';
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
            // Mollie service currently doesn't export a signal-aware process, 
            // but we update the signature to match the interface.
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
                status: result.status as any,
                rawResponse: result,
                error: result.success ? undefined : {
                    code: 'PSP_ERROR',
                    message: result.error || 'Unknown error'
                }
            };
        } catch (error: any) {
            logger.error('[MollieAdapter] Authorization failed', { error: error.message });
            return {
                success: false,
                reference: '',
                status: 'FAILED',
                rawResponse: null,
                error: {
                    code: 'EXECUTION_ERROR',
                    message: error.message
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
