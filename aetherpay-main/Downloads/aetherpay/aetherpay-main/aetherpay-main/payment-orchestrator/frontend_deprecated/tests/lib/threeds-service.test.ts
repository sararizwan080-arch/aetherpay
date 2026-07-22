import { describe, it, expect, vi, beforeEach } from "vitest";
import { ThreeDSService } from "@/lib/threeds-service";
import { prisma } from "@/lib/db";

describe("ThreeDSService", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(prisma.threeDSLog.create).mockResolvedValue({} as any);
    });

    describe("analyzeTransaction", () => {
        it("should EXEMPT low-value transactions under €30", async () => {
            const result = await ThreeDSService.analyzeTransaction({
                merchantId: "merchant-1",
                transactionId: "tx-1",
                amount: 25,
                currency: "EUR",
                cardBin: "411111",
                cardLast4: "1111",
            });

            expect(result.action).toBe("EXEMPT");
            expect(result.exemptionType).toBe("LOW_VALUE");
            expect(result.confidence).toBeGreaterThan(0.9);
        });

        it("should EXEMPT recurring payments", async () => {
            const result = await ThreeDSService.analyzeTransaction({
                merchantId: "merchant-1",
                transactionId: "tx-1",
                amount: 100,
                currency: "EUR",
                cardBin: "411111",
                cardLast4: "1111",
                isRecurring: true,
            });

            expect(result.action).toBe("EXEMPT");
            expect(result.exemptionType).toBe("RECURRING");
        });

        it("should require CHALLENGE for high-risk transactions", async () => {
            const result = await ThreeDSService.analyzeTransaction({
                merchantId: "merchant-1",
                transactionId: "tx-1",
                amount: 2000,
                currency: "EUR",
                cardBin: "411111",
                cardLast4: "1111",
                billingCountry: "NG", // High-risk country
                customerEmail: "user@tempmail.com", // Disposable email
            });

            expect(result.action).toBe("CHALLENGE");
            expect(result.riskScore).toBeGreaterThan(30);
        });

        it("should attempt FRICTIONLESS for medium-risk transactions", async () => {
            const result = await ThreeDSService.analyzeTransaction({
                merchantId: "merchant-1",
                transactionId: "tx-1",
                amount: 150,
                currency: "EUR",
                cardBin: "411111",
                cardLast4: "1111",
                customerEmail: "legitimate@gmail.com",
            });

            // Should be frictionless or exempt depending on TRA
            expect(["FRICTIONLESS", "EXEMPT"]).toContain(result.action);
        });

        it("should log all 3DS decisions", async () => {
            await ThreeDSService.analyzeTransaction({
                merchantId: "merchant-1",
                transactionId: "tx-1",
                amount: 50,
                currency: "EUR",
                cardBin: "411111",
                cardLast4: "1111",
            });

            expect(prisma.threeDSLog.create).toHaveBeenCalled();
        });
    });

    describe("handleChallengeResponse", () => {
        it("should return authentication result", async () => {
            const result = await ThreeDSService.handleChallengeResponse(
                "tx-1",
                "MOCK_PARES"
            );

            expect(result.authenticated).toBe(true);
            expect(result.eci).toBe("05");
            expect(result.cavv).toBeDefined();
        });
    });

    describe("getStats", () => {
        it("should return 3DS statistics", async () => {
            vi.mocked(prisma.threeDSLog.groupBy).mockResolvedValue([
                { action: "EXEMPT", _count: 50 },
                { action: "CHALLENGE", _count: 30 },
                { action: "FRICTIONLESS", _count: 20 },
            ] as any);

            const stats = await ThreeDSService.getStats("merchant-1");

            expect(stats.total).toBe(100);
            expect(stats.exempt).toBe(50);
            expect(stats.exemptionRate).toBe(50);
        });
    });
});
