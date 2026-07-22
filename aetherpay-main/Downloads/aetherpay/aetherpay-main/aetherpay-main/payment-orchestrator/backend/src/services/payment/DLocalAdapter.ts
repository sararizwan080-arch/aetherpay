import { IPaymentAdapter, UnifiedPaymentRequest, UnifiedPaymentResponse } from './types';
import * as dLocalService from '../dLocalService';
import { logger } from '../../utils/logger';

export class DLocalAdapter implements IPaymentAdapter {
    id = 'dlocal';
    name = 'dLocal';
    private xLogin: string;
    private xTransKey: string;
    private secretKey: string;

    constructor(credentials: { x_login: string; x_trans_key: string; secret_key: string }) {
        this.xLogin = credentials.x_login;
        this.xTransKey = credentials.x_trans_key;
        this.secretKey = credentials.secret_key;
    }

    async authorize(request: UnifiedPaymentRequest, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        // SECURITY CRITICAL: Extract card details from metadata if present (Legacy)
        // In improved stack, this should be tokenized.
        // We look for cardDetails in metadata or a custom property casted from request
        const card = request.metadata?.cardDetails || (request as any).extraData?.cardDetails || (request as any).cardDetails;

        if (!card) {
            return {
                success: false,
                reference: '',
                status: 'FAILED',
                rawResponse: null,
                error: {
                    code: 'VALIDATION_ERROR',
                    message: "DLocal requires card data (Token missing or invalid)"
                }
            };
        }

        try {
            // DLocal service currently doesn't export a signal-aware process, 
            // but we update the signature to match the interface.
            const result = await dLocalService.processDLocalPayment({
                amount: request.amount,
                currency: request.currency,
                description: request.description || 'Order',
                xLogin: this.xLogin,
                xTransKey: this.xTransKey,
                secretKey: this.secretKey,
                cardDetails: {
                    number: card.number,
                    cvc: card.cvc || '123', // Legacy fallback
                    expYear: card.expiry_year || card.expYear,
                    expMonth: card.expiry_month || card.expMonth,
                    holderName: card.holderName || 'Valued Customer'
                }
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
            logger.error('[DLocalAdapter] Authorization failed', { error: error.message });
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
        throw new Error('Refund not implemented for DLocalAdapter');
    }

    async capture(referenceId: string, amount?: number, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        throw new Error('Capture not supported by this adapter');
    }

    async void(referenceId: string, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        throw new Error('Void not supported by this adapter');
    }

    async getInquiry(referenceId: string, signal?: AbortSignal): Promise<UnifiedPaymentResponse> {
        throw new Error('Inquiry not implemented for DLocalAdapter');
    }
}
