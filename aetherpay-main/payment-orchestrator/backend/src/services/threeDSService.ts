/**
 * 3D Secure Orchestration Service
 * 
 * Provides intelligent 3DS handling for:
 * - SCA compliance (EU PSD2)
 * - Smart exemption routing (low-risk, TRA, etc.)
 * - Reduced customer friction
 * - Higher conversion rates
 * 
 * @module services/threeDSService
 */
import prisma from '../config/db';
import { logger } from '../utils/logger';
import { ApplicationError, BadRequestError } from '../utils/ApplicationError';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface ThreeDSRequest {
    transactionId: string;
    merchantId: string;
    amount: number;
    currency: string;
    cardBin?: string;
    customerEmail?: string;
    customerIp?: string;
    billingCountry?: string;
    isRecurring?: boolean;
    previousTransactionId?: string;
}

export interface ThreeDSDecision {
    action: 'EXEMPT' | 'CHALLENGE' | 'FRICTIONLESS';
    exemptionType?: ExemptionType;
    reason: string;
    riskScore: number;
    confidence: number;
}

export type ExemptionType =
    | 'LOW_VALUE'           // < €30
    | 'LOW_RISK_TRA'        // Transaction Risk Analysis
    | 'RECURRING'           // Subsequent recurring
    | 'MERCHANT_INITIATED'  // MIT
    | 'TRUSTED_BENEFICIARY' // Whitelisted merchant
    | 'SECURE_CORPORATE'    // B2B exempt cards
    | 'NONE';

export interface ThreeDSResult {
    success: boolean;
    decision: ThreeDSDecision;
    acsUrl?: string;          // For challenge flow
    creq?: string;            // Challenge request
    transStatus?: string;     // Y, N, U, A, C
    eci?: string;             // E-commerce indicator
    cavv?: string;            // Cardholder auth value
    error?: string;
}

// ============================================================================
// CONFIGURATION
// ============================================================================

const THRESHOLDS = {
    LOW_VALUE_EUR: 30,
    LOW_VALUE_GBP: 25,
    LOW_VALUE_USD: 35,
    TRA_LOW_RISK_MAX: 100,      // €100 for low-risk TRA
    TRA_MEDIUM_RISK_MAX: 250,   // €250 for medium-risk TRA
    RISK_SCORE_LOW: 30,
    RISK_SCORE_MEDIUM: 60,
    RISK_SCORE_HIGH: 80,
};

// ============================================================================
// 3DS ORCHESTRATION SERVICE
// ============================================================================

export const threeDSService = {
    /**
     * Analyze transaction and determine 3DS strategy
     */
    async analyze(request: ThreeDSRequest): Promise<ThreeDSResult> {
        try {
            logger.info('[3DS] Analyzing transaction', {
                transactionId: request.transactionId,
                amount: request.amount,
                currency: request.currency
            });

            // 1. Calculate risk score
            const riskScore = await this.calculateRiskScore(request);

            // 2. Check exemption eligibility
            const decision = await this.determineDecision(request, riskScore);

            // 3. Log decision for analytics
            await this.logDecision(request, decision);

            logger.info('[3DS] Decision made', {
                transactionId: request.transactionId,
                action: decision.action,
                exemption: decision.exemptionType,
                riskScore
            });

            return {
                success: true,
                decision,
                eci: this.getECI(decision),
            };

        } catch (error) {
            const err = error instanceof Error ? error : new Error(String(error));
            logger.error('[3DS] Analysis failed', { error: err.message });
            return {
                success: false,
                decision: {
                    action: 'CHALLENGE',
                    reason: 'Analysis failed, defaulting to challenge',
                    riskScore: 100,
                    confidence: 0
                },
                error: err.message
            };
        }
    },

    /**
     * Calculate risk score based on multiple factors
     */
    async calculateRiskScore(request: ThreeDSRequest): Promise<number> {
        let score = 50; // Base score

        // Factor 1: Amount (higher amount = higher risk)
        if (request.amount > 500) score += 15;
        else if (request.amount > 200) score += 10;
        else if (request.amount < 30) score -= 20;

        // Factor 2: Customer history
        if (request.customerEmail) {
            const previousTx = await prisma.transaction.count({
                where: {
                    merchantId: request.merchantId,
                    metadata: {
                        path: ['customerEmail'],
                        equals: request.customerEmail
                    },
                    status: 'COMPLETED'
                }
            });

            if (previousTx > 10) score -= 25;      // Trusted customer
            else if (previousTx > 3) score -= 15;
            else if (previousTx === 0) score += 10; // First purchase
        }

        // Factor 3: Geographic risk
        const highRiskCountries = ['NG', 'GH', 'PK', 'BD', 'UA', 'RU'];
        const mediumRiskCountries = ['BR', 'IN', 'ID', 'PH', 'EG'];

        if (request.billingCountry) {
            if (highRiskCountries.includes(request.billingCountry)) score += 25;
            else if (mediumRiskCountries.includes(request.billingCountry)) score += 10;
        }

        // Factor 4: Time of day (fraud often happens at night)
        const hour = new Date().getUTCHours();
        if (hour >= 1 && hour <= 5) score += 10;

        // Factor 5: Velocity check
        if (request.customerIp) {
            const recentFromIp = await prisma.transaction.count({
                where: {
                    createdAt: { gte: new Date(Date.now() - 3600000) }, // Last hour
                    metadata: {
                        path: ['customerIp'],
                        equals: request.customerIp
                    }
                }
            });

            if (recentFromIp > 5) score += 30;
            else if (recentFromIp > 2) score += 15;
        }

        // Factor 6: Recurring payment (lower risk)
        if (request.isRecurring && request.previousTransactionId) {
            score -= 30;
        }

        // Clamp to 0-100
        return Math.max(0, Math.min(100, score));
    },

    /**
     * Determine 3DS action based on risk and exemptions
     */
    async determineDecision(request: ThreeDSRequest, riskScore: number): Promise<ThreeDSDecision> {
        // Check exemptions in priority order

        // 1. Low Value Exemption (<€30)
        const lowValueThreshold = this.getLowValueThreshold(request.currency);
        if (request.amount < lowValueThreshold && riskScore < THRESHOLDS.RISK_SCORE_MEDIUM) {
            return {
                action: 'EXEMPT',
                exemptionType: 'LOW_VALUE',
                reason: `Amount ${request.amount} ${request.currency} below threshold`,
                riskScore,
                confidence: 0.95
            };
        }

        // 2. Recurring/MIT Exemption
        if (request.isRecurring && request.previousTransactionId) {
            const originalTx = await prisma.transaction.findUnique({
                where: { id: request.previousTransactionId }
            });

            if (originalTx && originalTx.status === 'COMPLETED') {
                return {
                    action: 'EXEMPT',
                    exemptionType: 'RECURRING',
                    reason: 'Subsequent recurring payment with original SCA',
                    riskScore,
                    confidence: 0.9
                };
            }
        }

        // 3. Transaction Risk Analysis (TRA) Exemption
        if (riskScore < THRESHOLDS.RISK_SCORE_LOW && request.amount <= THRESHOLDS.TRA_LOW_RISK_MAX) {
            return {
                action: 'EXEMPT',
                exemptionType: 'LOW_RISK_TRA',
                reason: `Low risk score (${riskScore}) with amount under TRA limit`,
                riskScore,
                confidence: 0.85
            };
        }

        // 4. Frictionless flow for medium risk
        if (riskScore < THRESHOLDS.RISK_SCORE_MEDIUM) {
            return {
                action: 'FRICTIONLESS',
                exemptionType: 'NONE',
                reason: 'Risk acceptable for frictionless 3DS',
                riskScore,
                confidence: 0.7
            };
        }

        // 5. Challenge for high risk
        return {
            action: 'CHALLENGE',
            exemptionType: 'NONE',
            reason: `High risk score (${riskScore}) requires challenge`,
            riskScore,
            confidence: 0.9
        };
    },

    /**
     * Get low value threshold for currency
     */
    getLowValueThreshold(currency: string): number {
        switch (currency.toUpperCase()) {
            case 'EUR': return THRESHOLDS.LOW_VALUE_EUR;
            case 'GBP': return THRESHOLDS.LOW_VALUE_GBP;
            case 'USD': return THRESHOLDS.LOW_VALUE_USD;
            default: return THRESHOLDS.LOW_VALUE_EUR;
        }
    },

    /**
     * Get ECI for decision type
     */
    getECI(decision: ThreeDSDecision): string {
        switch (decision.action) {
            case 'EXEMPT': return '07';      // Exemption applied
            case 'FRICTIONLESS': return '05'; // Frictionless success
            case 'CHALLENGE': return '02';    // Challenge required
            default: return '07';
        }
    },

    /**
     * Log 3DS decision for analytics
     */
    async logDecision(request: ThreeDSRequest, decision: ThreeDSDecision): Promise<void> {
        try {
            await prisma.threeDSLog.create({
                data: {
                    transactionId: request.transactionId,
                    merchantId: request.merchantId,
                    amount: request.amount,
                    currency: request.currency,
                    action: decision.action,
                    exemptionType: decision.exemptionType || null,
                    riskScore: decision.riskScore,
                    confidence: decision.confidence,
                    reason: decision.reason,
                }
            });
        } catch (error) {
            // Non-critical - log but don't fail
            logger.warn('[3DS] Failed to log decision', { error });
        }
    },

    /**
     * Get 3DS analytics for merchant
     */
    async getAnalytics(merchantId: string, days: number = 30) {
        const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

        const stats = await prisma.threeDSLog.groupBy({
            by: ['action'],
            where: { merchantId, createdAt: { gte: since } },
            _count: true,
            _avg: { riskScore: true }
        });

        const byExemption = await prisma.threeDSLog.groupBy({
            by: ['exemptionType'],
            where: { merchantId, createdAt: { gte: since }, exemptionType: { not: null } },
            _count: true
        });

        return {
            period: `${days} days`,
            actionBreakdown: stats,
            exemptionBreakdown: byExemption,
            totalDecisions: stats.reduce((sum: number, s: any) => sum + s._count, 0)
        };
    }
};

export default threeDSService;
