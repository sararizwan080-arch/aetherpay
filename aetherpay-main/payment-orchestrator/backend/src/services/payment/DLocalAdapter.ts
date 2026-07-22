import { IPaymentAdapter, UnifiedPaymentRequest, UnifiedPaymentResponse, PSPStatus } from './types';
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
        // Card details should come from metadata (serialized by PSPExecutor)
        const cardDetailsStr = typeof request.metadata?.cardDetails === 'string'
            ? request.metadata.cardDetails
            : undefined;

        if (!cardDetailsStr) {
            return {
                success: false,
                reference: '',
                status: 'FAILED',
                rawResponse: {},
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'DLocal requires card data (Token missing or invalid)'
                }
            };
        }

        let card: Record<string, string>;
        try {
            card = JSON.parse(cardDetailsStr);
        } catch {
            return {
                success: false,
                reference: '',
                status: 'FAILED',
                rawResponse: {},
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid card details format'
                }
            };
        }

        try {
            const result = await dLocalService.processDLocalPayment({
                amount: request.amount,
                currency: request.currency,
                description: request.description || 'Order',
                xLogin: this.xLogin,
                xTransKey: this.xTransKey,
                secretKey: this.secretKey,
                cardDetails: {
                    number: card.number,
                    cvc: card.cvc || '123',
                    expYear: parseInt(card.expiry_year || card.expYear || '0', 10),
                    expMonth: parseInt(card.expiry_month || card.expMonth || '0', 10),
                    holderName: card.holderName || 'Valued Customer'
                }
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
            logger.error('[DLocalAdapter] Authorization failed', { error: message });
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
