import { prisma } from "@/lib/prisma";

/**
 * 3D Secure 2.0 Service
 * 
 * Handles 3DS authentication flows including:
 * - Risk-based exemptions (TRA, Low-Value, Recurring)
 * - Challenge flow coordination
 * - Frictionless flow optimization
 * 
 * Integration with card networks (Visa, Mastercard) via PSP or standalone 3DS server.
 */

export interface ThreeDSRequest {
    merchantId: string;
    transactionId: string;
    amount: number;
    currency: string;
    cardBin: string;
    cardLast4: string;
    customerEmail?: string;
    customerIP?: string;
    billingCountry?: string;
    isRecurring?: boolean;
    merchantRiskIndicator?: MerchantRiskIndicator;
}

export interface MerchantRiskIndicator {
    deliveryTimeframe?: "ELECTRONIC" | "SAME_DAY" | "OVERNIGHT" | "TWO_DAYS_PLUS";
    reorderIndicator?: "FIRST_TIME" | "REORDER";
    shippingMethod?: "DIGITAL" | "SHIP_TO_BILLING" | "SHIP_TO_OTHER" | "PICKUP";
}

export interface ThreeDSResult {
    action: "EXEMPT" | "CHALLENGE" | "FRICTIONLESS";
    exemptionType?: ExemptionType;
    enrollmentStatus?: "Y" | "N" | "U";
    authenticationStatus?: "Y" | "N" | "A" | "U" | "R";
    xid?: string;
    cavv?: string;
    eci?: string;
    dsTransactionId?: string;
    acsUrl?: string;
    paReq?: string;
    riskScore: number;
    confidence: number;
    reason: string;
}

export type ExemptionType =
    | "LOW_VALUE"           // < €30 EUR
    | "TRA"                 // Transaction Risk Analysis
    | "RECURRING"           // Subsequent recurring payments
    | "MERCHANT_INITIATED"  // MIT transactions
    | "CORPORATE"           // Corporate card exemption
    | "TRUSTED_BENEFICIARY" // Whitelisted merchant
    | "NONE";

/**
 * 3DS2 Exemption Engine
 * 
 * Analyzes transactions and determines optimal 3DS strategy.
 */
export class ThreeDSService {

    /**
     * Analyze transaction and return 3DS recommendation
     */
    static async analyzeTransaction(req: ThreeDSRequest): Promise<ThreeDSResult> {
        const startTime = Date.now();
        let riskScore = 0;
        let exemptionType: ExemptionType = "NONE";
        let action: "EXEMPT" | "CHALLENGE" | "FRICTIONLESS" = "CHALLENGE";
        let reason = "";
        let confidence = 0.8;

        try {
            // 1. Low-Value Exemption (< €30)
            if (req.amount < 30 && req.currency === "EUR") {
                exemptionType = "LOW_VALUE";
                action = "EXEMPT";
                reason = "Transaction below €30 low-value threshold";
                confidence = 0.95;
                riskScore = 10;
            }
            // 2. Recurring Payment Exemption
            else if (req.isRecurring) {
                exemptionType = "RECURRING";
                action = "EXEMPT";
                reason = "Subsequent recurring payment (merchant-initiated)";
                confidence = 0.9;
                riskScore = 15;
            }
            // 3. Transaction Risk Analysis (TRA) - requires calculation
            else {
                const traResult = await this.performTRA(req);
                riskScore = traResult.score;

                if (traResult.eligible) {
                    exemptionType = "TRA";
                    action = "EXEMPT";
                    reason = `TRA exemption approved (score: ${riskScore})`;
                    confidence = traResult.confidence;
                } else if (riskScore < 30) {
                    // Low risk - attempt frictionless
                    action = "FRICTIONLESS";
                    reason = `Low risk transaction (score: ${riskScore})`;
                    confidence = 0.85;
                } else {
                    // High risk - require challenge
                    action = "CHALLENGE";
                    reason = `Risk score ${riskScore} requires authentication`;
                    confidence = 0.95;
                }
            }

            // Log the 3DS decision
            await prisma.threeDSLog.create({
                data: {
                    merchantId: req.merchantId,
                    transactionId: req.transactionId,
                    amount: req.amount,
                    currency: req.currency,
                    action,
                    exemptionType: exemptionType !== "NONE" ? exemptionType : null,
                    riskScore,
                    confidence,
                    reason,
                },
            });

            return {
                action,
                exemptionType,
                riskScore,
                confidence,
                reason,
                eci: action === "EXEMPT" ? "07" : undefined,
            };

        } catch (error) {
            console.error("ThreeDSService Error:", error);

            // Fail-safe: require challenge on error
            return {
                action: "CHALLENGE",
                riskScore: 50,
                confidence: 0.5,
                reason: "3DS service error - defaulting to challenge",
            };
        }
    }

    /**
     * Perform Transaction Risk Analysis
     * 
     * PSD2 TRA thresholds:
     * - < €100: Fraud rate must be < 0.13%
     * - < €250: Fraud rate must be < 0.06%
     * - < €500: Fraud rate must be < 0.01%
     */
    private static async performTRA(req: ThreeDSRequest): Promise<{
        eligible: boolean;
        score: number;
        confidence: number;
    }> {
        let score = 0;
        let factors: string[] = [];

        // Factor 1: Geographic Risk
        const highRiskCountries = ["NG", "GH", "PK", "BD", "VN"];
        if (req.billingCountry && highRiskCountries.includes(req.billingCountry)) {
            score += 30;
            factors.push("high_risk_country");
        }

        // Factor 2: BIN Risk (simplified)
        const binPrefix = req.cardBin.substring(0, 2);
        const prepaidBins = ["47", "48", "51"]; // Simplified list
        if (prepaidBins.includes(binPrefix)) {
            score += 15;
            factors.push("prepaid_card");
        }

        // Factor 3: Amount Risk
        if (req.amount > 500) {
            score += 20;
            factors.push("high_value");
        } else if (req.amount > 250) {
            score += 10;
        }

        // Factor 4: Email Domain Risk
        if (req.customerEmail) {
            const disposableDomains = ["tempmail.com", "guerrillamail.com", "10minutemail.com"];
            const domain = req.customerEmail.split("@")[1]?.toLowerCase();
            if (domain && disposableDomains.includes(domain)) {
                score += 25;
                factors.push("disposable_email");
            }
        }

        // Factor 5: Velocity Check (would normally query Redis/DB)
        // Simplified: assume low velocity for now
        score += 5;

        // TRA eligibility based on amount thresholds
        let eligible = false;
        if (req.amount < 100 && score < 20) {
            eligible = true;
        } else if (req.amount < 250 && score < 15) {
            eligible = true;
        } else if (req.amount < 500 && score < 10) {
            eligible = true;
        }

        return {
            eligible,
            score,
            confidence: eligible ? 0.88 : 0.75,
        };
    }

    /**
     * Handle 3DS Challenge Response
     */
    static async handleChallengeResponse(
        transactionId: string,
        paRes: string
    ): Promise<{
        authenticated: boolean;
        cavv?: string;
        eci?: string;
    }> {
        // In production, this would send the PARes to the 3DS server
        // and receive the authentication result

        // For now, simulate successful authentication
        console.log(`Processing 3DS challenge response for ${transactionId}`);

        return {
            authenticated: true,
            cavv: "MOCKED_CAVV_VALUE_" + transactionId.substring(0, 8),
            eci: "05", // Visa: fully authenticated
        };
    }

    /**
     * Get 3DS statistics for merchant
     */
    static async getStats(merchantId: string): Promise<{
        total: number;
        exempt: number;
        challenged: number;
        frictionless: number;
        exemptionRate: number;
    }> {
        const logs = await prisma.threeDSLog.groupBy({
            by: ["action"],
            where: { merchantId },
            _count: true,
        });

        const counts = {
            EXEMPT: 0,
            CHALLENGE: 0,
            FRICTIONLESS: 0,
        };

        for (const log of logs) {
            counts[log.action as keyof typeof counts] = log._count;
        }

        const total = counts.EXEMPT + counts.CHALLENGE + counts.FRICTIONLESS;

        return {
            total,
            exempt: counts.EXEMPT,
            challenged: counts.CHALLENGE,
            frictionless: counts.FRICTIONLESS,
            exemptionRate: total > 0 ? (counts.EXEMPT / total) * 100 : 0,
        };
    }
}
