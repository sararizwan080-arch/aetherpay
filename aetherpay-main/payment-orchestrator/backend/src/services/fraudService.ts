/**
 * Fraud Detection & Prevention Service
 * 
 * Rule-based heuristic scoring with:
 * - Threshold checks (velocity, BIN, geo)
 * - Composite risk scoring (NOT ML — weighted heuristics)
 * - Integration-ready for Sift, Forter, Signifyd
 * 
 * @module services/fraudService
 */
import prisma from '../config/db';
import { logger } from '../utils/logger';
import { binIntelligence } from './binIntelligence';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type FraudAction = 'ALLOW' | 'REVIEW' | 'CHALLENGE' | 'BLOCK';

export interface FraudCheckRequest {
    merchantId: string;
    transactionId?: string;
    amount: number;
    currency: string;
    cardBin?: string;
    customerEmail?: string;
    customerIp?: string;
    customerPhone?: string;
    billingCountry?: string;
    shippingCountry?: string;
    deviceFingerprint?: string;
    isNewCustomer?: boolean;
}

export interface FraudCheckResult {
    score: number;              // 0-100, higher = more risky
    riskLevel: RiskLevel;
    action: FraudAction;
    signals: FraudSignal[];
    modelVersion: string;
    processingTimeMs: number;
}

export interface FraudSignal {
    type: string;
    weight: number;
    description: string;
    value?: string;
}

// ============================================================================
// FRAUD RULES CONFIGURATION
// ============================================================================

const THRESHOLDS = {
    lowRisk: 30,
    mediumRisk: 50,
    highRisk: 75,
    criticalRisk: 90
};

const HIGH_RISK_COUNTRIES = ['NG', 'GH', 'PK', 'BD', 'UA', 'RU', 'BY', 'VE'];
const MEDIUM_RISK_COUNTRIES = ['BR', 'IN', 'ID', 'PH', 'EG', 'TH', 'VN'];

const DISPOSABLE_EMAIL_DOMAINS = [
    'tempmail.com', 'throwaway.email', 'guerrillamail.com', 'mailinator.com',
    'temp-mail.org', '10minutemail.com', 'fakeinbox.com', 'trashmail.com'
];

// ============================================================================
// FRAUD SERVICE
// ============================================================================

export const fraudService = {
    /**
     * Perform comprehensive fraud check
     */
    async check(request: FraudCheckRequest): Promise<FraudCheckResult> {
        const startTime = Date.now();
        const signals: FraudSignal[] = [];
        let score = 0;

        logger.info('[Fraud] Starting check', {
            merchantId: request.merchantId,
            amount: request.amount
        });

        // ====================================================================
        // RULE-BASED CHECKS
        // ====================================================================

        // 1. Amount-based risk
        const amountSignal = this.checkAmount(request.amount, request.currency);
        if (amountSignal) {
            signals.push(amountSignal);
            score += amountSignal.weight;
        }

        // 2. Geographic risk
        const geoSignal = this.checkGeography(request.billingCountry, request.shippingCountry);
        if (geoSignal) {
            signals.push(geoSignal);
            score += geoSignal.weight;
        }

        // 3. Email risk
        const emailSignal = await this.checkEmail(request.customerEmail);
        if (emailSignal) {
            signals.push(emailSignal);
            score += emailSignal.weight;
        }

        // 4. Velocity checks
        const velocitySignals = await this.checkVelocity(request);
        for (const signal of velocitySignals) {
            signals.push(signal);
            score += signal.weight;
        }

        // 5. BIN intelligence
        if (request.cardBin) {
            const binSignal = await this.checkBIN(request.cardBin);
            if (binSignal) {
                signals.push(binSignal);
                score += binSignal.weight;
            }
        }

        // 6. New customer risk
        if (request.isNewCustomer) {
            signals.push({
                type: 'NEW_CUSTOMER',
                weight: 10,
                description: 'First-time customer'
            });
            score += 10;
        }

        // 7. IP reputation (placeholder for external API)
        if (request.customerIp) {
            const ipSignal = await this.checkIP(request.customerIp);
            if (ipSignal) {
                signals.push(ipSignal);
                score += ipSignal.weight;
            }
        }

        // ====================================================================
        // ML MODEL SCORING (placeholder)
        // ====================================================================
        const mlScore = await this.getHeuristicScore(request);
        if (mlScore !== null) {
            signals.push({
                type: 'ML_MODEL',
                weight: mlScore,
                description: `ML model prediction: ${mlScore}`
            });
            // Blend rule-based and ML scores
            score = Math.round(score * 0.4 + mlScore * 0.6);
        }

        // Cap score at 100
        score = Math.min(100, Math.max(0, score));

        // ====================================================================
        // DETERMINE ACTION
        // ====================================================================
        const riskLevel = this.getRiskLevel(score);
        const action = this.getAction(riskLevel);

        const result: FraudCheckResult = {
            score,
            riskLevel,
            action,
            signals,
            modelVersion: 'aetherpay-fraud-v1.0',
            processingTimeMs: Date.now() - startTime
        };

        // Log for analytics
        await this.logCheck(request, result);

        logger.info('[Fraud] Check complete', {
            score,
            riskLevel,
            action,
            signalCount: signals.length,
            processingTimeMs: result.processingTimeMs
        });

        return result;
    },

    // ========================================================================
    // RULE-BASED CHECKS
    // ========================================================================

    checkAmount(amount: number, currency: string): FraudSignal | null {
        // High-value transactions are riskier
        if (amount > 5000) {
            return {
                type: 'HIGH_VALUE',
                weight: 20,
                description: `High value transaction: ${amount} ${currency}`,
                value: amount.toString()
            };
        }
        if (amount > 1000) {
            return {
                type: 'ELEVATED_VALUE',
                weight: 10,
                description: `Elevated value: ${amount} ${currency}`,
                value: amount.toString()
            };
        }
        return null;
    },

    checkGeography(billingCountry?: string, shippingCountry?: string): FraudSignal | null {
        if (!billingCountry) return null;

        if (HIGH_RISK_COUNTRIES.includes(billingCountry)) {
            return {
                type: 'HIGH_RISK_COUNTRY',
                weight: 30,
                description: `High-risk billing country: ${billingCountry}`,
                value: billingCountry
            };
        }

        if (MEDIUM_RISK_COUNTRIES.includes(billingCountry)) {
            return {
                type: 'MEDIUM_RISK_COUNTRY',
                weight: 15,
                description: `Medium-risk billing country: ${billingCountry}`,
                value: billingCountry
            };
        }

        // Shipping/billing mismatch
        if (shippingCountry && billingCountry !== shippingCountry) {
            return {
                type: 'COUNTRY_MISMATCH',
                weight: 15,
                description: `Billing (${billingCountry}) differs from shipping (${shippingCountry})`,
                value: `${billingCountry}/${shippingCountry}`
            };
        }

        return null;
    },

    async checkEmail(email?: string): Promise<FraudSignal | null> {
        if (!email) return null;

        const domain = email.split('@')[1]?.toLowerCase();

        if (DISPOSABLE_EMAIL_DOMAINS.includes(domain)) {
            return {
                type: 'DISPOSABLE_EMAIL',
                weight: 40,
                description: 'Disposable/temporary email domain',
                value: domain
            };
        }

        // Check if email has been seen in fraud before (simulated)
        const fraudHistory = await prisma.fraudLog.count({
            where: {
                customerEmail: email,
                action: 'BLOCK',
                createdAt: { gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) }
            }
        });

        if (fraudHistory > 0) {
            return {
                type: 'KNOWN_FRAUD_EMAIL',
                weight: 60,
                description: 'Email associated with previous fraud',
                value: email
            };
        }

        return null;
    },

    async checkVelocity(request: FraudCheckRequest): Promise<FraudSignal[]> {
        const signals: FraudSignal[] = [];
        const oneHourAgo = new Date(Date.now() - 3600000);
        const fifteenMinsAgo = new Date(Date.now() - 900000);
        const oneDayAgo = new Date(Date.now() - 86400000);

        // 1. Cross-Merchant Velocity (Card Testing Detection)
        const distinctMerchants = await prisma.transaction.groupBy({
            by: ['merchantId'],
            where: {
                OR: [
                    request.customerEmail ? { customerEmail: request.customerEmail } : {},
                    request.customerIp ? { customerIP: request.customerIp } : {},
                    request.cardBin ? { cardLast4: request.cardBin } : {} // Last4 proxy
                ].filter(o => Object.keys(o).length > 0),
                createdAt: { gte: fifteenMinsAgo }
            }
        });

        if (distinctMerchants.length > 5) {
            signals.push({
                type: 'CROSS_MERCHANT_VELOCITY_HIGH',
                weight: 60,
                description: `Entity seen across ${distinctMerchants.length} different merchants in 15m (Potential Card Testing)`
            });
        } else if (distinctMerchants.length > 2) {
            signals.push({
                type: 'CROSS_MERCHANT_VELOCITY_MED',
                weight: 25,
                description: `Entity seen across ${distinctMerchants.length} different merchants in 15m`
            });
        }

        // Cards per email in last hour
        if (request.customerEmail) {
            const cardsPerEmail = await prisma.transaction.groupBy({
                by: ['cardLast4'],
                where: {
                    metadata: { path: ['customerEmail'], equals: request.customerEmail },
                    createdAt: { gte: oneHourAgo }
                }
            });

            if (cardsPerEmail.length > 3) {
                signals.push({
                    type: 'VELOCITY_CARDS_PER_EMAIL',
                    weight: 35,
                    description: `${cardsPerEmail.length} different cards used by this email in 1 hour`
                });
            }
        }

        // Transactions per IP in last hour
        if (request.customerIp) {
            const txPerIp = await prisma.transaction.count({
                where: {
                    metadata: { path: ['customerIp'], equals: request.customerIp },
                    createdAt: { gte: oneHourAgo }
                }
            });

            if (txPerIp > 10) {
                signals.push({
                    type: 'VELOCITY_TX_PER_IP',
                    weight: 30,
                    description: `${txPerIp} transactions from this IP in 1 hour`
                });
            } else if (txPerIp > 5) {
                signals.push({
                    type: 'VELOCITY_TX_PER_IP',
                    weight: 15,
                    description: `${txPerIp} transactions from this IP in 1 hour`
                });
            }
        }

        // Total spend per email in 24h
        if (request.customerEmail) {
            const dailySpend = await prisma.transaction.aggregate({
                where: {
                    metadata: { path: ['customerEmail'], equals: request.customerEmail },
                    createdAt: { gte: oneDayAgo },
                    status: { in: ['COMPLETED', 'PENDING'] }
                },
                _sum: { amount: true }
            });

            const totalSpend = Number(dailySpend._sum.amount || 0) + request.amount;
            if (totalSpend > 10000) {
                signals.push({
                    type: 'VELOCITY_HIGH_DAILY_SPEND',
                    weight: 25,
                    description: `${totalSpend} ${request.currency} spent by this email in 24h`
                });
            }
        }

        return signals;
    },

    async checkBIN(bin: string): Promise<FraudSignal | null> {
        const info = binIntelligence.analyzeBIN(bin);

        if (info && info.cardType === 'PREPAID') {
            return {
                type: 'PREPAID_CARD',
                weight: 20,
                description: 'Prepaid card detected',
                value: info.issuer
            };
        }

        return null;
    },

    async checkIP(ip: string): Promise<FraudSignal | null> {
        // In production: Call IP reputation API (MaxMind, ipinfo, etc.)
        // Check for VPN, proxy, TOR, datacenter IPs

        // Simulated check for known bad patterns
        if (ip.startsWith('10.') || ip.startsWith('192.168.')) {
            return {
                type: 'PRIVATE_IP',
                weight: 10,
                description: 'Private IP address detected',
                value: ip
            };
        }

        return null;
    },

    // ========================================================================
    // HEURISTIC SCORING (placeholder for external ML API integration)
    // ========================================================================

    async getHeuristicScore(request: FraudCheckRequest): Promise<number | null> {
        // In production: Call external fraud API
        // - Sift Science: https://sift.com/
        // - Forter: https://www.forter.com/
        // - Signifyd: https://www.signifyd.com/

        // Simulated ML response based on basic heuristics
        let mlScore = 30;
        if (request.isNewCustomer) mlScore += 15;
        if (request.amount > 500) mlScore += 10;
        if (request.billingCountry && MEDIUM_RISK_COUNTRIES.includes(request.billingCountry)) mlScore += 10;

        return mlScore;
    },

    // ========================================================================
    // HELPERS
    // ========================================================================

    getRiskLevel(score: number): RiskLevel {
        if (score >= THRESHOLDS.criticalRisk) return 'CRITICAL';
        if (score >= THRESHOLDS.highRisk) return 'HIGH';
        if (score >= THRESHOLDS.mediumRisk) return 'MEDIUM';
        return 'LOW';
    },

    getAction(riskLevel: RiskLevel): FraudAction {
        switch (riskLevel) {
            case 'CRITICAL': return 'BLOCK';
            case 'HIGH': return 'CHALLENGE';
            case 'MEDIUM': return 'REVIEW';
            default: return 'ALLOW';
        }
    },

    async logCheck(request: FraudCheckRequest, result: FraudCheckResult): Promise<void> {
        try {
            await prisma.fraudLog.create({
                data: {
                    merchantId: request.merchantId,
                    transactionId: request.transactionId,
                    amount: request.amount,
                    currency: request.currency,
                    customerEmail: request.customerEmail,
                    customerIp: request.customerIp,
                    billingCountry: request.billingCountry,
                    score: result.score,
                    riskLevel: result.riskLevel,
                    action: result.action,
                    signals: JSON.stringify(result.signals),
                    modelVersion: result.modelVersion,
                    processingTimeMs: result.processingTimeMs
                }
            });
        } catch (error) {
            logger.warn('[Fraud] Failed to log check', { error });
        }
    }
};

export default fraudService;
