import { Request } from 'express';
import { IPSPAdapter, PSPCredentials, WebhookVerificationResult } from './IPSPAdapter';
import { logger } from '../utils/logger';

/**
 * UPI (India) Regional Adapter
 * 
 * Simulates UPI intent/collect flows.
 */
export class UpiAdapter implements IPSPAdapter {
    readonly pspType = 'UPI';

    async verifyWebhook(req: Request, _credentials: PSPCredentials): Promise<WebhookVerificationResult> {
        const payload = req.body;

        logger.info(`[UpiAdapter] Received webhook for UPI Ref: ${payload.upi_txn_ref}`);

        return {
            verified: true,
            event: payload.status === 'SUCCESS' ? 'payment.success' : 'payment.failed',
            transactionId: payload.merchant_ref,
            pspReference: payload.upi_txn_ref,
            rawPayload: payload
        };
    }

    /**
     * UPI specific: Return VPA or Intent URL
     */
    async processPayment(data: any, _credentials: PSPCredentials): Promise<any> {
        return {
            status: 'PENDING',
            pspReference: `upi_${Date.now()}`,
            paymentMethod: 'UPI',
            instructions: {
                vpa: data.vpa || 'merchant@upi',
                intentUrl: `upi://pay?pa=merchant@upi&am=${data.amount}&tr=${data.transactionId}&cu=INR`,
                expiry: new Date(Date.now() + 600000).toISOString() // 10 min for UPI
            }
        };
    }
}
