/**
 * Revenue & Commission Service
 * 
 * Handles calculation of platform fees, commissions, and revenue tracking.
 * Implements the approved revenue model:
 * 1. Platform Fee (Base %)
 * 2. Routing Fee (Fixed per txn)
 * 3. Recovery Share (Success fee for retried txns)
 * 
 * @module services/revenueService
 */

import prisma from '../config/db';
import { logger } from '../utils/logger';
import FEE_CONFIG from '../config/fees';

// Local types for strict mode compatibility
const createDecimal = (value: number): unknown => value;

export interface RevenueCalculation {
    platformFee: number;
    routingFee: number;
    recoveryShare: number;
    totalRevenue: number;
    netAmount: number;
}

export const revenueService = {
    /**
     * Calculate fees for a transaction based on merchant plan
     */
    async calculateFees(merchantId: string, amount: number, isRecovery: boolean): Promise<RevenueCalculation> {
        // 1. Get Merchant Plan
        const merchant = await prisma.merchant.findUnique({
            where: { id: merchantId },
            include: { planDetails: true }
        });

        if (!merchant) {
            logger.warn(`Merchant ${merchantId} not found for fee calc, using defaults`);
            // Fallback defaults
            return this.calculateDefaults(amount, isRecovery);
        }

        // Use plan details or defaults
        const plan = merchant.planDetails || {
            platformFeePercent: FEE_CONFIG.PLATFORM.PERCENT * 100, // stored as whole number
            platformFeeFlat: FEE_CONFIG.PLATFORM.FLAT,
            routingFeeFlat: FEE_CONFIG.PLATFORM.ROUTING_FEE,
            recoverySharePercent: FEE_CONFIG.RECOVERY.SHARE_PERCENT * 100
        };

        // 2. Calculate Components

        // Base Platform Fee
        const platformPct = Number(plan.platformFeePercent) / 100;
        const platformFlat = Number(plan.platformFeeFlat);
        const platformFee = (amount * platformPct) + platformFlat;

        // Routing Fee (for using the orchestration engine)
        const routingFee = Number(plan.routingFeeFlat);

        // Recovery Share (if applicable)
        let recoveryShare = 0;
        if (isRecovery) {
            const sharePct = Number(plan.recoverySharePercent) / 100;
            recoveryShare = amount * sharePct;
        }

        // Total
        const totalRevenue = platformFee + routingFee + recoveryShare;
        const netAmount = amount - totalRevenue; // Note: PSP fees are separate

        return {
            platformFee: Number(platformFee.toFixed(2)),
            routingFee: Number(routingFee.toFixed(2)),
            recoveryShare: Number(recoveryShare.toFixed(2)),
            totalRevenue: Number(totalRevenue.toFixed(2)),
            netAmount: Number(netAmount.toFixed(2))
        };
    },

    /**
     * Default fee calculation if no plan found
     */
    calculateDefaults(amount: number, isRecovery: boolean): RevenueCalculation {
        const platformFee = (amount * FEE_CONFIG.PLATFORM.PERCENT) + FEE_CONFIG.PLATFORM.FLAT;
        const routingFee = FEE_CONFIG.PLATFORM.ROUTING_FEE;
        const recoveryShare = isRecovery ? (amount * FEE_CONFIG.RECOVERY.SHARE_PERCENT) : 0;

        const total = platformFee + routingFee + recoveryShare;

        return {
            platformFee: Number(platformFee.toFixed(2)),
            routingFee: Number(routingFee.toFixed(2)),
            recoveryShare: Number(recoveryShare.toFixed(2)),
            totalRevenue: Number(total.toFixed(2)),
            netAmount: Number((amount - total).toFixed(2))
        };
    },

    /**
     * Record revenue for a transaction
     */
    async recordRevenue(transactionId: string, merchantId: string, calculation: RevenueCalculation) {
        try {
            // Idempotency: Use upsert to prevent double-counting
            await prisma.platformRevenue.upsert({
                where: { transactionId },
                update: {}, // No-op if exists
                create: {
                    transactionId,
                    merchantId,
                    platformFee: createDecimal(calculation.platformFee),
                    routingFee: createDecimal(calculation.routingFee),
                    recoveryShare: createDecimal(calculation.recoveryShare),
                    totalRevenue: createDecimal(calculation.totalRevenue)
                }
            });

            // Also update the transaction record itself
            await prisma.transaction.update({
                where: { id: transactionId },
                data: {
                    platformFee: createDecimal(calculation.platformFee),
                    routingFee: createDecimal(calculation.routingFee),
                    netAmount: createDecimal(calculation.netAmount),
                    recoveredByRetry: calculation.recoveryShare > 0
                }
            });

        } catch (error: any) {
            logger.error('Failed to record revenue', {
                error: error.message,
                transactionId
            });
            // Non-blocking error - don't fail the payment if logging revenue fails
        }
    }
};

export default revenueService;
