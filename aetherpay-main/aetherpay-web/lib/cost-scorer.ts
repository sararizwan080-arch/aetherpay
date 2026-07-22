export interface CostProfile {
    fixed: number;
    variable: number; // percentage (e.g., 0.029 for 2.9%)
    descriptor: string;
}

export class CostScorer {
    // Simulated Fee Profiles for common PSPs
    // In a real app, this would be fetched from the DB (PspConnection.feeStructure)
    private static FEE_PROFILES: Record<string, CostProfile> = {
        'STRIPE': { fixed: 0.30, variable: 0.029, descriptor: 'Premium (High Reliability)' }, // Expensive but reliable
        'MOLLIE': { fixed: 0.25, variable: 0.018, descriptor: 'EU Optimized' }, // Cheaper
        'ADYEN': { fixed: 0.10, variable: 0.015, descriptor: 'Enterprise Rates' }, // Very cheap
        'DLOCAL': { fixed: 0.20, variable: 0.035, descriptor: 'Emerging Markets' }, // Expensive
        'DEFAULT': { fixed: 0.25, variable: 0.025, descriptor: 'Standard' }
    };

    /**
     * Calculates the estimated cost for a transaction.
     * Returns a score (higher is cheaper/better).
     */
    static getCostScore(amount: number, pspName: string): { cost: number; score: number } {
        const profile = this.getAddressableProfile(pspName);
        const estimatedCost = (amount * profile.variable) + profile.fixed;

        // Score Algorithm: 0 to 100
        // Lower cost = Higher score
        // Baseline: 3% + 0.30 is "Average" (Score 50)
        // 1.5% + 0.10 is "Excellent" (Score 90)

        const baselineCost = (amount * 0.03) + 0.30;
        let improvement = 1 - (estimatedCost / baselineCost);

        // Clamp improvement (-0.5 to 0.5 usually)
        if (improvement < -0.5) improvement = -0.5;
        if (improvement > 0.5) improvement = 0.5;

        // Map to 0-100 range (Center at 50)
        const score = 50 + (improvement * 100);

        return {
            cost: parseFloat(estimatedCost.toFixed(2)),
            score: Math.min(100, Math.max(0, Math.round(score)))
        };
    }

    private static getAddressableProfile(pspName: string): CostProfile {
        const key = Object.keys(this.FEE_PROFILES).find(k => pspName.toUpperCase().includes(k));
        return this.FEE_PROFILES[key || 'DEFAULT'];
    }

    /**
     * Re-orders candidates based on Cost Score.
     * Can be combined with Success Score (Weighted Average).
     */
    static optimizeForCost(candidates: any[], amount: number): any[] {
        return [...candidates].sort((a, b) => {
            const costA = this.getCostScore(amount, a.name).score;
            const costB = this.getCostScore(amount, b.name).score;
            return costB - costA; // Descending (Higher score = Cheaper)
        });
    }
}
