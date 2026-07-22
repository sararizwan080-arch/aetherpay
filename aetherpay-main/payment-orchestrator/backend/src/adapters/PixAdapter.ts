import { Request } from 'express';
import { IPSPAdapter, PSPCredentials, WebhookVerificationResult } from './IPSPAdapter';
import { logger } from '../utils/logger';

/**
 * PIX (Brazil) Regional Adapter
 * 
 * Simulates PIX dynamic QR code generation 
 * and webhook notification flow.
 */
export class PixAdapter implements IPSPAdapter {
    readonly pspType = 'PIX';

    async verifyWebhook(req: Request, credentials: PSPCredentials): Promise<WebhookVerificationResult> {
        // PIX webhooks usually come from dLocal, Ebanx, or direct BCB integration
        // Here we simulate a standard PIX notification format
        const payload = req.body;

        logger.info(`[PixAdapter] Received webhook for ${payload.id}`);

        // Simulate successful verification
        return {
            verified: true,
            event: payload.status === 'PAID' ? 'payment.success' : 'payment.pending',
            transactionId: payload.external_id,
            pspReference: payload.id,
            rawPayload: payload
        };
    }

    /**
     * PIX specific: Return a QR code for the customer to scan
     */
    async processPayment(data: any, _credentials: PSPCredentials): Promise<any> {
        return {
            status: 'PENDING',
            pspReference: `pix_${Math.random().toString(36).substr(2, 9)}`,
            paymentMethod: 'PIX',
            instructions: {
                qrCode: '00020126580014BR.GOV.BCB.PIX01111234567890152040000530398654041.005802BR5908Pix-User6009Sao Paulo62070503***6304abcd',
                qrCodeUrl: `https://api.aetherpay.com/qr/pix/${data.transactionId}.png`,
                expiry: new Date(Date.now() + 3600000).toISOString()
            }
        };
    }
}
