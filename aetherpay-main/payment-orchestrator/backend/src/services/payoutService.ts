/**
 * Payout / Disbursement Service
 * 
 * Send money TO customers for:
 * - Marketplace seller payouts
 * - Refunds to bank accounts
 * - Gig economy worker payments
 * - Affiliate commissions
 * 
 * @module services/payoutService
 */
import prisma from '../config/db';
import { logger } from '../utils/logger';
import { BadRequestError, NotFoundError } from '../utils/ApplicationError';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type PayoutMethod = 'BANK_TRANSFER' | 'CARD' | 'WALLET' | 'CHECK';
export type PayoutStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';

export interface PayoutRequest {
    merchantId: string;
    recipientId: string;
    amount: number;
    currency: string;
    method: PayoutMethod;
    description?: string;
    metadata?: Record<string, string>;
    bankDetails?: {
        accountNumber: string;
        routingNumber?: string;
        iban?: string;
        swiftBic?: string;
        accountHolderName: string;
        bankName?: string;
        country: string;
    };
    cardDetails?: {
        cardNumber: string;
        expMonth: string;
        expYear: string;
    };
}

export interface PayoutResult {
    success: boolean;
    payoutId?: string;
    status?: PayoutStatus;
    reference?: string;
    estimatedArrival?: Date;
    error?: string;
}

export interface PayoutSummary {
    id: string;
    merchantId: string;
    recipientId: string;
    amount: number;
    currency: string;
    method: PayoutMethod;
    status: PayoutStatus;
    reference?: string;
    createdAt: Date;
    completedAt?: Date;
}

// ============================================================================
// PAYOUT SERVICE
// ============================================================================

export const payoutService = {
    /**
     * Create a new payout
     */
    async createPayout(request: PayoutRequest): Promise<PayoutResult> {
        try {
            logger.info('[Payout] Creating payout', {
                merchantId: request.merchantId,
                amount: request.amount,
                currency: request.currency,
                method: request.method
            });

            // 1. Validate merchant balance (in production, check ledger)
            const balance = await this.getMerchantBalance(request.merchantId, request.currency);
            if (balance < request.amount) {
                throw new BadRequestError(`Insufficient balance. Available: ${balance} ${request.currency}`);
            }

            // 2. Validate recipient
            if (!request.recipientId) {
                throw new BadRequestError('Recipient ID required');
            }

            // 3. Create payout record
            const payout = await prisma.payout.create({
                data: {
                    merchantId: request.merchantId,
                    recipientId: request.recipientId,
                    amount: request.amount,
                    currency: request.currency,
                    method: request.method,
                    status: 'PENDING',
                    description: request.description,
                    metadata: request.metadata ?? undefined,
                    bankDetails: request.bankDetails ?? undefined,
                }
            });

            // 4. Execute payout via PSP
            const result = await this.executePayout(payout, request);

            // 5. Update status
            await prisma.payout.update({
                where: { id: payout.id },
                data: {
                    status: result.success ? 'PROCESSING' : 'FAILED',
                    reference: result.reference,
                    pspResponse: result.success ? (result as any) : null,
                    errorMessage: result.error
                }
            });

            logger.info('[Payout] Payout created', {
                payoutId: payout.id,
                status: result.success ? 'PROCESSING' : 'FAILED'
            });

            return {
                success: result.success,
                payoutId: payout.id,
                status: result.success ? 'PROCESSING' : 'FAILED',
                reference: result.reference,
                estimatedArrival: result.success ? this.estimateArrival(request.method) : undefined,
                error: result.error
            };

        } catch (error) {
            const err = error instanceof Error ? error : new Error(String(error));
            logger.error('[Payout] Failed', { error: err.message });
            return { success: false, error: err.message };
        }
    },

    /**
     * Get payout status
     */
    async getPayoutStatus(payoutId: string, merchantId: string): Promise<PayoutSummary | null> {
        const payout = await prisma.payout.findFirst({
            where: { id: payoutId, merchantId }
        });

        if (!payout) {
            throw new NotFoundError('Payout not found');
        }

        return {
            id: payout.id,
            merchantId: payout.merchantId,
            recipientId: payout.recipientId,
            amount: payout.amount.toNumber(),
            currency: payout.currency,
            method: payout.method as PayoutMethod,
            status: payout.status as PayoutStatus,
            reference: payout.reference || undefined,
            createdAt: payout.createdAt,
            completedAt: payout.completedAt || undefined
        };
    },

    /**
     * List payouts for merchant
     */
    async listPayouts(
        merchantId: string,
        options: { page?: number; limit?: number; status?: PayoutStatus } = {}
    ) {
        const page = options.page || 1;
        const limit = options.limit || 20;
        const where: Record<string, unknown> = { merchantId };
        if (options.status) where.status = options.status;

        const [payouts, total] = await Promise.all([
            prisma.payout.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { createdAt: 'desc' },
                select: {
                    id: true,
                    recipientId: true,
                    amount: true,
                    currency: true,
                    method: true,
                    status: true,
                    reference: true,
                    createdAt: true,
                    completedAt: true
                }
            }),
            prisma.payout.count({ where })
        ]);

        return {
            payouts: payouts.map((p: any) => ({
                ...p,
                amount: p.amount.toNumber()
            })),
            total,
            page,
            pages: Math.ceil(total / limit)
        };
    },

    /**
     * Cancel a pending payout
     */
    async cancelPayout(payoutId: string, merchantId: string): Promise<boolean> {
        const payout = await prisma.payout.findFirst({
            where: { id: payoutId, merchantId }
        });

        if (!payout) {
            throw new NotFoundError('Payout not found');
        }

        if (payout.status !== 'PENDING') {
            throw new BadRequestError('Only pending payouts can be cancelled');
        }

        await prisma.payout.update({
            where: { id: payoutId },
            data: { status: 'CANCELLED', cancelledAt: new Date() }
        });

        logger.info('[Payout] Cancelled', { payoutId });
        return true;
    },

    /**
     * Process payout webhook (status update from PSP)
     */
    async handleWebhook(reference: string, status: 'completed' | 'failed', details?: Record<string, unknown>) {
        const payout = await prisma.payout.findFirst({
            where: { reference }
        });

        if (!payout) {
            logger.warn('[Payout] Webhook for unknown payout', { reference });
            return;
        }

        const newStatus: PayoutStatus = status === 'completed' ? 'COMPLETED' : 'FAILED';

        await prisma.payout.update({
            where: { id: payout.id },
            data: {
                status: newStatus,
                completedAt: status === 'completed' ? new Date() : null,
                pspResponse: (details as any) ?? undefined
            }
        });

        logger.info('[Payout] Status updated via webhook', { payoutId: payout.id, status: newStatus });
    },

    // ========================================================================
    // HELPERS
    // ========================================================================

    async getMerchantBalance(merchantId: string, currency: string): Promise<number> {
        // In production, integrate with ledger service
        // For now, return simulated balance
        const completedPayments = await prisma.transaction.aggregate({
            where: { merchantId, status: 'COMPLETED', currency },
            _sum: { amount: true }
        });

        const completedPayouts = await prisma.payout.aggregate({
            where: { merchantId, status: { in: ['COMPLETED', 'PROCESSING'] }, currency },
            _sum: { amount: true }
        });

        const payments = Number(completedPayments._sum.amount || 0);
        const payouts = Number(completedPayouts._sum.amount || 0);

        return payments - payouts;
    },

    async executePayout(payout: { id: string; amount: unknown; currency: string }, request: PayoutRequest) {
        // In production, call PSP API based on method
        // Stripe: stripe.payouts.create() or stripe.transfers.create()
        // PayPal: /v1/payments/payouts
        // etc.

        // Simulated success
        const reference = `PO_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        logger.debug('[Payout] Executed (simulated)', { payoutId: payout.id, reference });

        return {
            success: true,
            reference,
            status: 'PROCESSING' as PayoutStatus,
            error: undefined
        };
    },

    estimateArrival(method: PayoutMethod): Date {
        const now = new Date();
        switch (method) {
            case 'BANK_TRANSFER':
                return new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000); // 3 days
            case 'CARD':
                return new Date(now.getTime() + 30 * 60 * 1000); // 30 mins (instant)
            case 'WALLET':
                return new Date(now.getTime() + 5 * 60 * 1000); // 5 mins
            case 'CHECK':
                return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days
            default:
                return new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
        }
    }
};

export default payoutService;
