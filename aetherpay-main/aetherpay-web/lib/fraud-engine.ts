import { prisma } from "./prisma";

export interface FraudCheckRequest {
    merchantId: string;
    amount: number;
    currency: string;
    customerEmail: string;
    customerIP?: string;
    cardBin?: string;
    cardLast4?: string;
}

export interface FraudCheckResult {
    score: number;
    action: "ALLOW" | "FLAG" | "BLOCK";
    reasons: string[];
}

export class FraudEngine {
    /**
     * Executes all active fraud rules and checks against the blocklist.
     */
    static async checkTransaction(req: FraudCheckRequest): Promise<FraudCheckResult> {
        let score = 0;
        const reasons: string[] = [];

        try {
            // 1. Blocklist Check (Zero Tolerance)
            const blocklistEntry = await prisma.blocklist.findFirst({
                where: {
                    merchantId: req.merchantId,
                    OR: [
                        { type: "EMAIL", value: req.customerEmail },
                        { type: "IP", value: req.customerIP || "unknown" },
                        { type: "BIN", value: req.cardBin || "000000" }
                    ]
                }
            });

            if (blocklistEntry) {
                return {
                    score: 100,
                    action: "BLOCK",
                    reasons: [`Blocked by merchant rules: ${blocklistEntry.reason || "Manual Block"}`]
                };
            }

            // 2. Velocity Checks
            const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
            const recentTransactions = await prisma.transaction.count({
                where: {
                    merchantId: req.merchantId,
                    customerEmail: req.customerEmail,
                    createdAt: { gte: oneHourAgo }
                }
            });

            if (recentTransactions >= 5) {
                score += 40;
                reasons.push(`High velocity: ${recentTransactions} transactions in the last hour.`);
            }

            // 3. High Value Transaction Check
            if (req.amount > 5000) {
                score += 30;
                reasons.push("High value transaction (> 5000).");
            }

            // 4. Custom Merchant Rules
            const customRules = await prisma.fraudRule.findMany({
                where: { merchantId: req.merchantId, active: true }
            });

            for (const rule of customRules) {
                // Rule logic implementation based on type
                if (rule.type === "VELOCITY") {
                    const config = rule.config as any;
                    const threshold = config.threshold || 10;
                    const windowMs = (config.windowMinutes || 60) * 60 * 1000;

                    const count = await prisma.transaction.count({
                        where: {
                            merchantId: req.merchantId,
                            customerEmail: req.customerEmail,
                            createdAt: { gte: new Date(Date.now() - windowMs) }
                        }
                    });

                    if (count >= threshold) {
                        score += rule.weight;
                        reasons.push(`Triggered custom rule: ${rule.name}`);
                    }
                }
            }

            // Final Action selection
            let action: "ALLOW" | "FLAG" | "BLOCK" = "ALLOW";
            if (score >= 70) action = "BLOCK";
            else if (score >= 30) action = "FLAG";

            return { score, action, reasons };

        } catch (error) {
            console.error("Fraud Engine Error:", error);
            // Default to FLAG on failure (Fail-Aware)
            return { score: 50, action: "FLAG", reasons: ["Fraud Engine internal error - flagged for review"] };
        }
    }
}
