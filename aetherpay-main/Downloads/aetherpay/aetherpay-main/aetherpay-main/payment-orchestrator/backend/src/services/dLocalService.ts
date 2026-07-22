import { PSPResult } from './transactionService';
import { logger } from '../utils/logger';
import { createHmac } from 'crypto';

const DLOCAL_API = process.env.DLOCAL_API_URL || 'https://sandbox.dlocal.com'; // Use sandbox by default

/**
 * Generate dLocal V2-HMAC-SHA256 Signature
 * Format: HMAC-SHA256(x_login + x_date + request_body, secret_key)
 */
function generateSignature(xLogin: string, xDate: string, body: string, secretKey: string): string {
    const message = xLogin + xDate + body;
    return createHmac('sha256', secretKey).update(message).digest('hex');
}

/**
 * Process payment via dLocal REST API (v1)
 */
export async function processDLocalPayment(data: {
    amount: number;
    currency: string;
    description?: string;
    xLogin: string;
    xTransKey: string;
    secretKey: string;
    country?: string; // Add country support
    cardDetails?: {
        number: string;
        cvc: string;
        expYear: number;
        expMonth: number;
        holderName?: string;
    };
}): Promise<PSPResult> {
    try {
        logger.info(`[dLocalService] Processing payment`, { amount: data.amount, currency: data.currency });

        const requestBody = JSON.stringify({
            amount: data.amount,
            currency: data.currency.toUpperCase(),
            description: data.description || 'AetherPay Transaction',
            country: data.country || 'BR', // Default to Brazil if not provided
            payment_method_id: 'CARD',
            payment_method_flow: 'DIRECT',
            card: data.cardDetails ? {
                number: data.cardDetails.number,
                expiration_month: data.cardDetails.expMonth,
                expiration_year: data.cardDetails.expYear,
                cvv: data.cardDetails.cvc,
                holder_name: data.cardDetails.holderName || 'Valued Customer'
            } : undefined
        });

        const xDate = new Date().toISOString();
        const signature = generateSignature(data.xLogin, xDate, requestBody, data.secretKey);

        // Real API Call
        const response = await fetch(`${DLOCAL_API}/payments`, {
            method: 'POST',
            headers: {
                'X-Login': data.xLogin,
                'X-Trans-Key': data.xTransKey,
                'Content-Type': 'application/json',
                'X-Date': xDate,
                'Authorization': `V2-HMAC-SHA256, Signature: ${signature}`
            },
            body: requestBody,
        });

        const dlocalResponse = await response.json() as any;

        if (!dlocalResponse || !response.ok) {
            logger.error('[dLocalService] API Error', { response: dlocalResponse });
            return {
                success: false,
                error: dlocalResponse?.message || 'dLocal API Error',
                status: 'FAILED',
            };
        }

        return {
            success: dlocalResponse.status === 'PENDING' || dlocalResponse.status === 'PAID',
            reference: dlocalResponse.id,
            status: dlocalResponse.status === 'PAID' ? 'COMPLETED' : 'PENDING',
        };

    } catch (error: any) {
        logger.error('[dLocalService] Network/System Error', { error: error.message });
        return {
            success: false,
            error: error.message,
            status: 'FAILED',
        };
    }
}
