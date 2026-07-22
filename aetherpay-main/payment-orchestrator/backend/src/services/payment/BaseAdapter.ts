import { IPaymentAdapter, UnifiedPaymentRequest, UnifiedPaymentResponse } from './types';
import { logger } from '../../utils/logger';

export abstract class BasePSPAdapter implements IPaymentAdapter {
    abstract id: string;
    abstract name: string;

    abstract authorize(request: UnifiedPaymentRequest, signal?: AbortSignal): Promise<UnifiedPaymentResponse>;
    abstract capture(referenceId: string, amount?: number, signal?: AbortSignal): Promise<UnifiedPaymentResponse>;
    abstract refund(referenceId: string, amount: number, signal?: AbortSignal): Promise<UnifiedPaymentResponse>;
    abstract void(referenceId: string, signal?: AbortSignal): Promise<UnifiedPaymentResponse>;
    abstract getInquiry(referenceId: string, signal?: AbortSignal): Promise<UnifiedPaymentResponse>;

    protected log(message: string, data?: Record<string, unknown>): void {
        logger.info(`[Adapter:${this.name}] ${message}`, data);
    }

    protected logError(message: string, error: Error | Record<string, unknown>): void {
        logger.error(`[Adapter:${this.name}] ERROR: ${message}`, error);
    }
}
