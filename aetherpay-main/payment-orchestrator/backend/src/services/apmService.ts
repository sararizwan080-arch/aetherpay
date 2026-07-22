/**
 * Alternative Payment Methods (APM) Service
 * 
 * Unified interface for:
 * - Apple Pay / Google Pay (digital wallets)
 * - SEPA Direct Debit (EU bank transfers)
 * - iDEAL (Netherlands)
 * - Pix (Brazil)
 * - UPI (India)
 * - Klarna/Affirm (BNPL)
 * 
 * @module services/apmService
 */
import prisma from '../config/db';
import { PrismaClient } from '@repo/database';
import { logger } from '../utils/logger';
import { BadRequestError } from '../utils/ApplicationError';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type APMType =
    | 'APPLE_PAY'
    | 'GOOGLE_PAY'
    | 'SEPA_DEBIT'
    | 'IDEAL'
    | 'PIX'
    | 'UPI'
    | 'KLARNA'
    | 'AFFIRM'
    | 'BANCONTACT'
    | 'GIROPAY'
    | 'SOFORT'
    | 'ALIPAY'
    | 'WECHAT_PAY';

export interface APMRequest {
    merchantId: string;
    method: APMType;
    amount: number;
    currency: string;
    customerId?: string;
    returnUrl: string;
    metadata?: Record<string, string>;
    // Method-specific data
    applePayToken?: string;
    googlePayToken?: string;
    sepaMandate?: {
        iban: string;
        accountHolderName: string;
        mandateReference?: string;
    };
    upiId?: string;
    pixKey?: string;
}

export interface APMResult {
    success: boolean;
    transactionId?: string;
    status: 'PENDING' | 'REQUIRES_ACTION' | 'COMPLETED' | 'FAILED';
    redirectUrl?: string;      // For redirect-based APMs
    qrCode?: string;           // For Pix, Alipay, WeChat
    expiresAt?: Date;          // For time-limited payment methods
    error?: string;
}

export interface APMCapabilities {
    method: APMType;
    displayName: string;
    countries: string[];
    currencies: string[];
    supportsRecurring: boolean;
    requiresRedirect: boolean;
    minAmount?: number;
    maxAmount?: number;
    icon: string;
}

// ============================================================================
// APM CAPABILITIES REGISTRY
// ============================================================================

export const APM_CAPABILITIES: APMCapabilities[] = [
    {
        method: 'APPLE_PAY',
        displayName: 'Apple Pay',
        countries: ['US', 'GB', 'CA', 'AU', 'EU', 'SG', 'HK', 'JP'],
        currencies: ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'SGD', 'HKD', 'JPY'],
        supportsRecurring: true,
        requiresRedirect: false,
        icon: 'apple-pay'
    },
    {
        method: 'GOOGLE_PAY',
        displayName: 'Google Pay',
        countries: ['US', 'GB', 'CA', 'AU', 'EU', 'IN', 'SG', 'BR'],
        currencies: ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'INR', 'SGD', 'BRL'],
        supportsRecurring: true,
        requiresRedirect: false,
        icon: 'google-pay'
    },
    {
        method: 'SEPA_DEBIT',
        displayName: 'SEPA Direct Debit',
        countries: ['DE', 'FR', 'ES', 'IT', 'NL', 'BE', 'AT', 'PT'],
        currencies: ['EUR'],
        supportsRecurring: true,
        requiresRedirect: false,
        icon: 'bank'
    },
    {
        method: 'IDEAL',
        displayName: 'iDEAL',
        countries: ['NL'],
        currencies: ['EUR'],
        supportsRecurring: false,
        requiresRedirect: true,
        icon: 'ideal'
    },
    {
        method: 'PIX',
        displayName: 'Pix',
        countries: ['BR'],
        currencies: ['BRL'],
        supportsRecurring: false,
        requiresRedirect: false,
        minAmount: 1,
        maxAmount: 100000,
        icon: 'pix'
    },
    {
        method: 'UPI',
        displayName: 'UPI',
        countries: ['IN'],
        currencies: ['INR'],
        supportsRecurring: false,
        requiresRedirect: false,
        minAmount: 1,
        maxAmount: 100000,
        icon: 'upi'
    },
    {
        method: 'KLARNA',
        displayName: 'Klarna',
        countries: ['US', 'GB', 'DE', 'SE', 'NO', 'FI', 'NL', 'AT'],
        currencies: ['USD', 'EUR', 'GBP', 'SEK', 'NOK'],
        supportsRecurring: false,
        requiresRedirect: true,
        minAmount: 10,
        maxAmount: 10000,
        icon: 'klarna'
    },
    {
        method: 'AFFIRM',
        displayName: 'Affirm',
        countries: ['US', 'CA'],
        currencies: ['USD', 'CAD'],
        supportsRecurring: false,
        requiresRedirect: true,
        minAmount: 50,
        maxAmount: 30000,
        icon: 'affirm'
    }
];

// ============================================================================
// APM SERVICE
// ============================================================================

export const apmService = {
    /**
     * Get available APMs for a given context
     */
    getAvailableMethods(country: string, currency: string): APMCapabilities[] {
        return APM_CAPABILITIES.filter(apm =>
            (apm.countries.includes(country) || apm.countries.includes('EU')) &&
            apm.currencies.includes(currency)
        );
    },

    /**
     * Process an APM payment
     */
    async processPayment(request: APMRequest): Promise<APMResult> {
        try {
            logger.info('[APM] Processing payment', {
                merchantId: request.merchantId,
                method: request.method,
                amount: request.amount,
                currency: request.currency
            });

            // 1. Validate method is available
            const capability = APM_CAPABILITIES.find(c => c.method === request.method);
            if (!capability) {
                throw new BadRequestError(`Unsupported payment method: ${request.method}`);
            }

            // 2. Validate amount limits
            if (capability.minAmount && request.amount < capability.minAmount) {
                throw new BadRequestError(`Minimum amount for ${request.method} is ${capability.minAmount} ${request.currency}`);
            }
            if (capability.maxAmount && request.amount > capability.maxAmount) {
                throw new BadRequestError(`Maximum amount for ${request.method} is ${capability.maxAmount} ${request.currency}`);
            }

            // 3. Route to appropriate handler
            let result: APMResult;

            switch (request.method) {
                case 'APPLE_PAY':
                    result = await this.processApplePay(request);
                    break;
                case 'GOOGLE_PAY':
                    result = await this.processGooglePay(request);
                    break;
                case 'SEPA_DEBIT':
                    result = await this.processSepaDebit(request);
                    break;
                case 'PIX':
                    result = await this.processPix(request);
                    break;
                case 'UPI':
                    result = await this.processUPI(request);
                    break;
                case 'KLARNA':
                case 'AFFIRM':
                    result = await this.processBNPL(request);
                    break;
                default:
                    result = await this.processRedirectAPM(request);
            }

            // 4. Store transaction
            if (result.transactionId) {
                await prisma.transaction.update({
                    where: { id: result.transactionId },
                    data: {
                        paymentMethod: request.method,
                        metadata: { apmResult: result as any }
                    }
                });
            }

            logger.info('[APM] Payment processed', {
                method: request.method,
                status: result.status,
                transactionId: result.transactionId
            });

            return result;

        } catch (error) {
            const err = error instanceof Error ? error : new Error(String(error));
            logger.error('[APM] Payment failed', { error: err.message });
            return {
                success: false,
                status: 'FAILED',
                error: err.message
            };
        }
    },

    /**
     * Process Apple Pay payment
     */
    async processApplePay(request: APMRequest): Promise<APMResult> {
        if (!request.applePayToken) {
            throw new BadRequestError('Apple Pay token required');
        }

        // In production: Decrypt Apple Pay token and process via PSP
        // The token contains encrypted card data from Apple's secure element

        const transaction = await prisma.transaction.create({
            data: {
                merchantId: request.merchantId,
                amount: request.amount,
                currency: request.currency,
                status: 'COMPLETED',
                paymentMethod: 'APPLE_PAY',
                metadata: { applePayToken: request.applePayToken.substring(0, 20) + '...' }
            }
        });

        return {
            success: true,
            transactionId: transaction.id,
            status: 'COMPLETED'
        };
    },

    /**
     * Process Google Pay payment
     */
    async processGooglePay(request: APMRequest): Promise<APMResult> {
        if (!request.googlePayToken) {
            throw new BadRequestError('Google Pay token required');
        }

        // In production: Decrypt Google Pay token and process via PSP

        const transaction = await prisma.transaction.create({
            data: {
                merchantId: request.merchantId,
                amount: request.amount,
                currency: request.currency,
                status: 'COMPLETED',
                paymentMethod: 'GOOGLE_PAY',
                metadata: { googlePayToken: request.googlePayToken.substring(0, 20) + '...' }
            }
        });

        return {
            success: true,
            transactionId: transaction.id,
            status: 'COMPLETED'
        };
    },

    /**
     * Process SEPA Direct Debit
     */
    async processSepaDebit(request: APMRequest): Promise<APMResult> {
        if (!request.sepaMandate) {
            throw new BadRequestError('SEPA mandate details required');
        }

        // SEPA takes 5-7 days to complete
        const transaction = await prisma.transaction.create({
            data: {
                merchantId: request.merchantId,
                amount: request.amount,
                currency: request.currency,
                status: 'PENDING',
                paymentMethod: 'SEPA_DEBIT',
                metadata: {
                    iban: request.sepaMandate.iban.substring(0, 4) + '****',
                    accountHolder: request.sepaMandate.accountHolderName
                }
            }
        });

        return {
            success: true,
            transactionId: transaction.id,
            status: 'PENDING'
        };
    },

    /**
     * Process Pix (Brazil instant payment)
     */
    async processPix(request: APMRequest): Promise<APMResult> {
        // Generate Pix QR code
        const pixCode = `00020126580014BR.GOV.BCB.PIX0136${request.pixKey || 'aetherpay@pix.com'}5204000053039865802BR5925AETHERPAY6009SAO PAULO62070503***6304`;

        const qrCodeData = Buffer.from(pixCode).toString('base64');

        const transaction = await prisma.transaction.create({
            data: {
                merchantId: request.merchantId,
                amount: request.amount,
                currency: request.currency,
                status: 'PENDING',
                paymentMethod: 'PIX',
                metadata: { pixCode: pixCode.substring(0, 50) }
            }
        });

        return {
            success: true,
            transactionId: transaction.id,
            status: 'REQUIRES_ACTION',
            qrCode: qrCodeData,
            expiresAt: new Date(Date.now() + 30 * 60 * 1000) // 30 mins
        };
    },

    /**
     * Process UPI (India)
     */
    async processUPI(request: APMRequest): Promise<APMResult> {
        // Generate UPI intent
        const upiUrl = `upi://pay?pa=aetherpay@upi&pn=AetherPay&am=${request.amount}&cu=INR&tn=Payment`;

        const transaction = await prisma.transaction.create({
            data: {
                merchantId: request.merchantId,
                amount: request.amount,
                currency: request.currency,
                status: 'PENDING',
                paymentMethod: 'UPI',
                metadata: { upiId: request.upiId }
            }
        });

        return {
            success: true,
            transactionId: transaction.id,
            status: 'REQUIRES_ACTION',
            redirectUrl: upiUrl,
            expiresAt: new Date(Date.now() + 10 * 60 * 1000) // 10 mins
        };
    },

    /**
     * Process BNPL (Klarna, Affirm)
     */
    async processBNPL(request: APMRequest): Promise<APMResult> {
        // In production: Call Klarna/Affirm API to create session
        const sessionId = `${request.method}_${Date.now()}`;
        const redirectUrl = `https://${request.method.toLowerCase()}.com/checkout/${sessionId}`;

        const transaction = await prisma.transaction.create({
            data: {
                merchantId: request.merchantId,
                amount: request.amount,
                currency: request.currency,
                status: 'PENDING',
                paymentMethod: request.method,
                metadata: { bnplSessionId: sessionId }
            }
        });

        return {
            success: true,
            transactionId: transaction.id,
            status: 'REQUIRES_ACTION',
            redirectUrl
        };
    },

    /**
     * Process generic redirect-based APM
     */
    async processRedirectAPM(request: APMRequest): Promise<APMResult> {
        const redirectUrl = `https://checkout.${request.method.toLowerCase()}.com/pay?amount=${request.amount}&return=${encodeURIComponent(request.returnUrl)}`;

        const transaction = await prisma.transaction.create({
            data: {
                merchantId: request.merchantId,
                amount: request.amount,
                currency: request.currency,
                status: 'PENDING',
                paymentMethod: request.method,
                metadata: {}
            }
        });

        return {
            success: true,
            transactionId: transaction.id,
            status: 'REQUIRES_ACTION',
            redirectUrl
        };
    },

    /**
     * Handle APM webhook callback
     */
    async handleCallback(transactionId: string, status: 'completed' | 'failed', details?: Record<string, unknown>) {
        const transaction = await prisma.transaction.findUnique({
            where: { id: transactionId }
        });

        if (!transaction) {
            logger.warn('[APM] Callback for unknown transaction', { transactionId });
            return;
        }

        await prisma.transaction.update({
            where: { id: transactionId },
            data: {
                status: status === 'completed' ? 'COMPLETED' : 'FAILED',
                processedAt: new Date(),
                metadata: { ...transaction.metadata as object, callbackDetails: details as any }
            }
        });

        logger.info('[APM] Transaction updated via callback', { transactionId, status });
    }
};

export default apmService;
