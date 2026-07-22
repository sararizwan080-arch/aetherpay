import { describe, it, expect, vi, beforeEach } from "vitest";
import { FraudEngine } from "@/lib/fraud-engine";
import { prisma } from "@/lib/db";

describe("FraudEngine", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe("checkTransaction", () => {
        it("should BLOCK transactions from blocklisted emails", async () => {
            vi.mocked(prisma.blocklist.findFirst).mockResolvedValue({
                id: "block-1",
                merchantId: "merchant-1",
                type: "EMAIL",
                value: "fraud@example.com",
                reason: "Known fraudster",
                createdAt: new Date(),
                updatedAt: new Date(),
            });

            const result = await FraudEngine.checkTransaction({
                merchantId: "merchant-1",
                amount: 100,
                currency: "EUR",
                customerEmail: "fraud@example.com",
            });

            expect(result.action).toBe("BLOCK");
            expect(result.score).toBe(100);
            expect(result.reasons).toContain(expect.stringContaining("Blocked"));
        });

        it("should ALLOW low-risk transactions", async () => {
            vi.mocked(prisma.blocklist.findFirst).mockResolvedValue(null);
            vi.mocked(prisma.fraudRule.findMany).mockResolvedValue([]);

            const result = await FraudEngine.checkTransaction({
                merchantId: "merchant-1",
                amount: 50,
                currency: "EUR",
                customerEmail: "good@example.com",
                customerIP: "192.168.1.1",
            });

            expect(result.action).toBe("ALLOW");
            expect(result.score).toBeLessThan(50);
        });

        it("should FLAG suspicious transactions for review", async () => {
            vi.mocked(prisma.blocklist.findFirst).mockResolvedValue(null);
            vi.mocked(prisma.fraudRule.findMany).mockResolvedValue([
                {
                    id: "rule-1",
                    merchantId: "merchant-1",
                    name: "High Amount",
                    type: "AMOUNT",
                    config: { threshold: 500 },
                    weight: 40,
                    active: true,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                },
            ]);

            const result = await FraudEngine.checkTransaction({
                merchantId: "merchant-1",
                amount: 1000,
                currency: "EUR",
                customerEmail: "customer@example.com",
            });

            // High amount should increase score
            expect(result.score).toBeGreaterThan(30);
        });

        it("should handle errors gracefully with FLAG action", async () => {
            vi.mocked(prisma.blocklist.findFirst).mockRejectedValue(new Error("DB Error"));

            const result = await FraudEngine.checkTransaction({
                merchantId: "merchant-1",
                amount: 100,
                currency: "EUR",
                customerEmail: "test@example.com",
            });

            expect(result.action).toBe("FLAG");
            expect(result.reasons).toContain(expect.stringContaining("error"));
        });
    });
});
