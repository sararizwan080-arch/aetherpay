/**
 * PSP Adapter Interface
 * 
 * Each PSP (Stripe, dLocal, Adyen, etc.) must implement this interface.
 * This enables dynamic webhook verification based on which PSP the merchant is using.
 */
import { Request } from 'express';

export interface WebhookVerificationResult {
    verified: boolean;
    event?: string;          // e.g., 'payment.success', 'payment.failed', 'refund', 'dispute'
    transactionId?: string;  // Our internal transaction ID
    pspReference?: string;   // The PSP's payment ID
    merchantId?: string;     // Our merchant ID (from metadata)
    rawPayload?: unknown;        // The decoded webhook payload
    error?: string;          // Error message if verification failed
}

export interface PSPCredentials {
    apiKey?: string;
    secretKey?: string;
    webhookSecret?: string;
    merchantId?: string;      // Some PSPs call this "terminal ID"
    xLogin?: string;          // dLocal specific
    xTransKey?: string;       // dLocal specific
    [key: string]: unknown;       // Allow extension for other PSPs
}

export interface IPSPAdapter {
    /**
     * Unique identifier for this PSP (e.g., 'stripe', 'dlocal', 'adyen')
     */
    readonly pspType: string;

    /**
     * Verify the webhook signature and parse the event.
     * 
     * @param req - The Express request object (with raw body for signature verification)
     * @param credentials - Decrypted PSP credentials (including webhookSecret)
     * @returns Verification result with parsed event data
     */
    verifyWebhook(req: Request, credentials: PSPCredentials): Promise<WebhookVerificationResult>;

    /**
     * Process a payment (for outbound requests)
     */
    processPayment?(data: unknown, credentials: PSPCredentials): Promise<unknown>;

    /**
     * Optional: Check the status of a transaction directly with the PSP
     */
    getTransactionStatus?(pspReference: string, credentials: PSPCredentials): Promise<unknown>;
}
