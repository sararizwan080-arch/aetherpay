import { IPaymentAdapter, UnifiedPaymentRequest, UnifiedPaymentResponse } from './types';
import { logger } from '../../utils/logger';

export abstract class BasePSPAdapter implements IPaymentAdapter {
    abstract id: string;
    abstract name: string;

    abstract authorize(request: UnifiedPaymentRequest): Promise<UnifiedPaymentResponse>;
    abstract capture(referenceId: string, amount?: number): Promise<UnifiedPaymentResponse>;
    abstract refund(referenceId: string, amount: number): Promise<UnifiedPaymentResponse>;
    abstract void(referenceId: string): Promise<UnifiedPaymentResponse>;

    protected log(message: string, data?: any) {
        logger.info(`[Adapter:${this.name}] ${message}`, data);
    }

    protected logError(message: string, error: any) {
        logger.error(`[Adapter:${this.name}] ERROR: ${message}`, error);
    }
}
