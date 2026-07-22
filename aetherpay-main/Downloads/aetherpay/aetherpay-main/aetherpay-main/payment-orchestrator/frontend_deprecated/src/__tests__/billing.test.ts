function calculateFee(amount: number, plan: string): number {
    if (plan === "ENTERPRISE") return (amount * 0.002) + 0.10;
    if (plan === "PRO") return (amount * 0.005) + 0.15;
    return (amount * 0.01) + 0.20;
}

describe("Billing Fee Engine", () => {
    test("Starter plan fee for €100 should be €1.20", () => {
        expect(calculateFee(100, "STARTER")).toBe(1.20);
    });

    test("Pro plan fee for €100 should be €0.65", () => {
        expect(calculateFee(100, "PRO")).toBe(0.65);
    });

    test("Enterprise plan fee for €1000 should be €2.10", () => {
        expect(calculateFee(1000, "ENTERPRISE")).toBe(2.10);
    });
});
