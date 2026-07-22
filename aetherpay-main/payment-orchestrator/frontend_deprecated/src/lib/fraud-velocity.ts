import { prisma } from "./prisma";

export interface RiskSignal {
    level: "LOW" | "MEDIUM" | "HIGH";
    reason: string;
    score: number;
}

export class FraudVelocity {
    /**
     * Analyzes if a specific customer identifier (EMAIL/IP/BIN) is exhibiting 
     * suspicious velocity across the entire AetherPay platform.
     */
    static async checkGlobalVelocity(data: {
        email?: string;
        ip?: string;
        bin?: string;
        windowMinutes?: number;
    }): Promise<RiskSignal> {
        const { email, ip, bin, windowMinutes = 15 } = data;
        const since = new Date(Date.now() - windowMinutes * 60000);

        // 1. Check Cross-Merchant Pattern (Sovereign Signal)
        // How many DIFFERENT merchants has this identifier attempted to pay in the last X mins?
        const distinctMerchants = await prisma.transaction.groupBy({
            by: ['merchantId'],
            where: {
                OR: [
                    email ? { customerEmail: email } : {},
                    ip ? { customerIP: ip } : {},
                    bin ? { cardLast4: bin } : {} // Using last4 as a proxy for this demo, usually would use BIN or hashed finger-print
                ].filter(o => Object.keys(o).length > 0),
                createdAt: { gte: since }
            }
        });

        const merchantCount = distinctMerchants.length;

        if (merchantCount > 5) {
            return {
                level: "HIGH",
                reason: `Card testing detected: Entity seen across ${merchantCount} different merchants in ${windowMinutes}m.`,
                score: 90
            };
        }

        if (merchantCount > 2) {
            return {
                level: "MEDIUM",
                reason: `High velocity: Entity seen across ${merchantCount} merchants in ${windowMinutes}m.`,
                score: 45
            };
        }

        return { level: "LOW", reason: "Normal behavior", score: 0 };
    }

    /**
     * Advanced: Fingerprint matching (Future implementation in S12)
     */
    static async analyzeRisk(payload: any): Promise<RiskSignal[]> {
        const signals: RiskSignal[] = [];

        const velocity = await this.checkGlobalVelocity({
            email: payload.email,
            ip: payload.ip,
            bin: payload.bin
        });

        if (velocity.level !== "LOW") {
            signals.push(velocity);
        }

        return signals;
    }
}
