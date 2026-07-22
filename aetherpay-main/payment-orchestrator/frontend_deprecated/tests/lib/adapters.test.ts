import { describe, it, expect, vi, beforeEach } from "vitest";
import { AdapterFactory } from "@/lib/adapters/factory";
import { StripeAdapter } from "@/lib/adapters/stripe";
import { EmerchantpayAdapter } from "@/lib/adapters/emerchantpay";
import { NMIAdapter } from "@/lib/adapters/nmi";

describe("AdapterFactory", () => {
    describe("getAdapter", () => {
        it("should create StripeAdapter for STRIPE type", () => {
            const adapter = AdapterFactory.getAdapter("STRIPE", {
                api_key: "sk_test_123",
            });

            expect(adapter).toBeInstanceOf(StripeAdapter);
        });

        it("should create EmerchantpayAdapter for EMERCHANTPAY type", () => {
            const adapter = AdapterFactory.getAdapter("EMERCHANTPAY", {
                username: "test",
                password: "test",
                token: "test-token",
            });

            expect(adapter).toBeInstanceOf(EmerchantpayAdapter);
        });

        it("should create NMIAdapter for NMI type", () => {
            const adapter = AdapterFactory.getAdapter("NMI", {
                api_key: "test-key",
            });

            expect(adapter).toBeInstanceOf(NMIAdapter);
        });

        it("should be case-insensitive", () => {
            const adapter1 = AdapterFactory.getAdapter("stripe", { api_key: "test" });
            const adapter2 = AdapterFactory.getAdapter("STRIPE", { api_key: "test" });
            const adapter3 = AdapterFactory.getAdapter("Stripe", { api_key: "test" });

            expect(adapter1).toBeInstanceOf(StripeAdapter);
            expect(adapter2).toBeInstanceOf(StripeAdapter);
            expect(adapter3).toBeInstanceOf(StripeAdapter);
        });

        it("should throw error for unsupported PSP types", () => {
            expect(() => {
                AdapterFactory.getAdapter("UNKNOWN_PSP", {});
            }).toThrow("Unsupported PSP Type");
        });

        it("should throw error for unimplemented PSPs", () => {
            expect(() => {
                AdapterFactory.getAdapter("AUTHORIZENET", {});
            }).toThrow("not yet implemented");
        });
    });

    describe("getSupportedPSPs", () => {
        it("should return all supported PSP types", () => {
            const psps = AdapterFactory.getSupportedPSPs();

            expect(psps).toContain("STRIPE");
            expect(psps).toContain("ADYEN");
            expect(psps).toContain("CHECKOUT");
            expect(psps).toContain("EMERCHANTPAY");
            expect(psps).toContain("NMI");
            expect(psps.length).toBeGreaterThanOrEqual(8);
        });
    });
});

describe("StripeAdapter", () => {
    let adapter: StripeAdapter;

    beforeEach(() => {
        adapter = new StripeAdapter({ api_key: "sk_test_123" });
    });

    describe("processPayment", () => {
        it("should format amount in cents for Stripe", async () => {
            const mockCreate = vi.fn().mockResolvedValue({
                id: "pi_123",
                status: "succeeded",
            });

            // @ts-ignore - accessing private property for testing
            adapter.client = {
                paymentIntents: { create: mockCreate },
            } as any;

            await adapter.processPayment({
                id: "tx-1",
                amount: 100,
                currency: "EUR",
                merchantId: "merchant-1",
            });

            expect(mockCreate).toHaveBeenCalledWith(
                expect.objectContaining({
                    amount: 10000, // 100 EUR = 10000 cents
                })
            );
        });
    });

    describe("checkHealth", () => {
        it("should return true when API is accessible", async () => {
            // @ts-ignore
            adapter.client = {
                balance: { retrieve: vi.fn().mockResolvedValue({}) },
            } as any;

            const result = await adapter.checkHealth();
            expect(result).toBe(true);
        });

        it("should return false when API is inaccessible", async () => {
            // @ts-ignore
            adapter.client = {
                balance: { retrieve: vi.fn().mockRejectedValue(new Error("Unauthorized")) },
            } as any;

            const result = await adapter.checkHealth();
            expect(result).toBe(false);
        });
    });
});
