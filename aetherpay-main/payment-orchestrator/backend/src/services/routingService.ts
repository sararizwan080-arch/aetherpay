import { PrismaClient } from '@repo/database';
import prisma from '../config/db';
import { logger } from '../utils/logger';
import { BadRequestError } from '../utils/AppError';
import { routingEngine } from './routingEngine';
import { routingOptimizer } from './routingOptimizer';

// Initial standard pricing for estimation (can be overridden by Merchant config)
const PSP_RATES: Record<string, { fixed: number, percent: number }> = {
    'STRIPE': { fixed: 0.30, percent: 0.029 },
    'PAYPAL': { fixed: 0.49, percent: 0.0349 },
    'MOLLIE': { fixed: 0.25, percent: 0.025 }, // EU centric, often cheaper
    'DLOCAL': { fixed: 0.20, percent: 0.035 }, // High percent, low fixed, great for LATAM
    'LEMONSQUEEZY': { fixed: 0.50, percent: 0.05 }, // Merchant of Record, expensive but handles tax
    'PIX': { fixed: 0.10, percent: 0.009 }, // Very cheap for Brazil
    'UPI': { fixed: 0.05, percent: 0.000 }, // Free/Fixed for India
    'MOCK': { fixed: 0, percent: 0 }
};

export interface RoutingContext {
    merchantId: string;
    amount: number;
    currency: string;
    cardBrand?: string;
    country?: string;
    paymentMethod?: string; // 'CARD', 'SEPA', 'ACH'
}

/** Condition for routing rule evaluation */
export interface RoutingCondition {
    field: keyof RoutingContext;
    operator: 'eq' | 'neq' | 'gt' | 'lt' | 'gte' | 'lte' | 'in';
    value: string | number | string[];
}

/** Routing rule with conditions and actions */
export interface RoutingRule {
    conditions?: RoutingCondition | RoutingCondition[];
    actions?: Array<{ type: 'PREFER_PSP' | 'BLOCK_PSP'; pspType: string }>;
}

export interface PrioritizedPSP {
    connectionId: string;
    pspType: string;
    priorityScore: number; // Lower is better (1 = Top pick)
    estimatedFee: number;
    reason: string;
}

export const routingService = {
    /**
     * The Brain: Determines the optimal order of PSPs to try
     * POWERED BY STATISTICAL HEURISTICS (Thompson Sampling + Context Rules)
     */
    async determineRouting(context: RoutingContext): Promise<PrioritizedPSP[]> {
        // 1. Fetch Merchant and their Connections
        const merchant = await prisma.merchant.findUnique({
            where: { id: context.merchantId },
            include: {
                pspAccounts: { where: { isLive: true } }
            }
        });

        if (!merchant || !merchant.pspAccounts || merchant.pspAccounts.length === 0) {
            throw new BadRequestError("No active PSP connections found for merchant");
        }

        // Define basic PSP account shape from Prisma result
        interface PSPAccount {
            id: string;
            pspType: string;
            credentials: Record<string, unknown>;
            isLive: boolean;
        }

        const availablePSPs: PSPAccount[] = merchant.pspAccounts as unknown as PSPAccount[];
        const candidateIds = availablePSPs.map((psp) => psp.id);

        // 2. Evaluate Visual Routing Rules (Hard Constraints)
        const ruleDecision = await routingEngine.evaluate({
            merchantId: context.merchantId,
            amount: context.amount,
            currency: context.currency,
            country: context.country,
            cardBrand: context.cardBrand
        });

        if (ruleDecision.blocked) {
            logger.warn('[Routing] Transaction blocked by rule', { ruleId: ruleDecision.ruleId });
            return []; // Processor handles empty as failure/block
        }

        // 3. Use Statistical Routing Optimizer (Thompson Sampling)
        const mlContext = {
            merchantId: context.merchantId,
            amount: context.amount,
            currency: context.currency,
            cardBin: context.cardBrand ? context.cardBrand.substring(0, 6) : undefined,
            country: context.country,
            timeOfDay: new Date().getHours()
        };

        const mlRankings = await routingOptimizer.selectOptimalPSP(candidateIds, mlContext);

        // 4. Build prioritized list
        let candidates: PrioritizedPSP[] = [];

        // If rule explicitly prefers certain PSPs, they go first
        const forcedPspIds = ruleDecision.pspConnectionIds || [];

        for (const psp of availablePSPs) {
            const rate = PSP_RATES[psp.pspType] || { fixed: 0.30, percent: 0.029 };
            const estimatedFee = (context.amount * rate.percent) + rate.fixed;

            let score = 50;
            let reason = 'Standard routing';

            // Priority 1: Forced by Visual Rule
            if (forcedPspIds.includes(psp.id)) {
                score = 1;
                reason = `Rule: ${ruleDecision.ruleName || 'Hard Constraint'}`;
            }
            // Priority 2: ML Optimization (Thompson Sampling)
            else if (psp.id === mlRankings.pspId) {
                score = 10;
                reason = `Statistical: ${mlRankings.reason} (${(mlRankings.confidence * 100).toFixed(1)}% confidence)`;
            }
            // Priority 3: Fallback ranks
            else {
                const strategy = merchant.routingPreference || 'RATES';
                if (strategy === 'RATES') score += estimatedFee * 10;

                // Regional Bias (Manual overrides for A+ local experience)
                if (context.country === 'BR' && psp.pspType === 'PIX') score -= 20;
                if (context.country === 'IN' && psp.pspType === 'UPI') score -= 20;

                reason = `Fallback: ${strategy} optimization`;
            }

            candidates.push({
                connectionId: psp.id,
                pspType: psp.pspType,
                priorityScore: score,
                estimatedFee,
                reason
            });
        }

        // 5. Sort by priority score (Lowest first)
        return candidates
            .filter(c => c.priorityScore < 900)
            .sort((a, b) => a.priorityScore - b.priorityScore);
    },


};
