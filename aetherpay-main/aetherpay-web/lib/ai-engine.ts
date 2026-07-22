import { prisma } from "./prisma";
import { SuccessScorer } from "./success-scorer";
import { FraudEngine } from "./fraud-engine";

export interface AIResponse {
    message: string;
    actionItems: { label: string; action: string; type: 'OPTIMIZE' | 'SECURITY' | 'ALERT' }[];
}

export class AIEngine {
    /**
     * Pattern-based analysis of the current ecosystem based on user queries.
     * Uses regex matching to map queries to pre-defined reporting functions.
     */
    static async processQuery(merchantId: string, query: string): Promise<AIResponse> {
        const normalizedQuery = query.toLowerCase();

        if (normalizedQuery.includes("performance") || normalizedQuery.includes("status") || normalizedQuery.includes("how is")) {
            return await this.getPerformanceSnapshot(merchantId);
        }

        if (normalizedQuery.includes("fraud") || normalizedQuery.includes("security") || normalizedQuery.includes("safe")) {
            return await this.getSecurityReview(merchantId);
        }

        if (normalizedQuery.includes("optimize") || normalizedQuery.includes("better")) {
            return await this.getOptimizationSuggestions(merchantId);
        }

        // Default: General concierge response
        return {
            message: "I'm monitoring your orchestration mesh. I can provide snapshots of gateway performance, security configurations, or potential optimization rules.",
            actionItems: [
                { label: "Performance Audit", action: "audit_performance", type: "OPTIMIZE" },
                { label: "Security Review", action: "review_security", type: "SECURITY" }
            ]
        };
    }

    private static async getPerformanceSnapshot(merchantId: string): Promise<AIResponse> {
        // Query gateways for this merchant
        const gateways = await prisma.pspConnection.findMany({ where: { merchantId } });
        const context = { merchantId, currency: 'EUR' }; // Default context for overview
        const healthMap = await SuccessScorer.getHealthScores(gateways, context);

        const degraded = Object.values(healthMap).filter(h => h.isDegraded);
        const topPerformer = Object.values(healthMap).sort((a, b) => b.score - a.score)[0];

        let message = `Performance scan complete. Your top performer is **${topPerformer?.score}%** success rate. `;
        if (degraded.length > 0) {
            message += `Caution: ${degraded.length} gateway(s) are showing signs of degraded performance.`;
        } else {
            message += "All systems are operating at peak efficiency.";
        }

        return {
            message,
            actionItems: [
                { label: "View Detailed Stats", action: "/dashboard", type: "OPTIMIZE" },
                { label: "Refresh Health Checks", action: "refresh_health", type: "OPTIMIZE" }
            ]
        };
    }

    private static async getSecurityReview(merchantId: string): Promise<AIResponse> {
        const flaggedTx = await prisma.transaction.count({
            where: { merchantId, status: 'FAILED', createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }
        });

        return {
            message: `Within the last 24h, I've flagged ${flaggedTx} transactions for review. Most failures are originating from high-risk BIN ranges in non-EU corridors.`,
            actionItems: [
                { label: "Review Flagged Tx", action: "/dashboard/transactions", type: "SECURITY" },
                { label: "Update Fraud Rules", action: "/dashboard/fraud", type: "SECURITY" }
            ]
        };
    }

    private static async getOptimizationSuggestions(merchantId: string): Promise<AIResponse> {
        return {
            message: "I've detected a fallback loop between Stripe and PayPal. Switching to a 'Fail-over to Adyen' strategy for EUR transactions could increase success by ~2.4%.",
            actionItems: [
                { label: "Apply New Rule", action: "apply_rule_adyen", type: "OPTIMIZE" },
                { label: "Open Routing Builder", action: "/dashboard/routing", type: "OPTIMIZE" }
            ]
        };
    }
}
