export type MerchantPlan = 'STARTER' | 'PRO' | 'ENTERPRISE';

export interface FeeStructure {
    fixed: number;
    percentage: number;
}

export class FeeStrategy {
    private static P_FEE_MAP: Record<MerchantPlan, FeeStructure> = {
        'STARTER': { fixed: 0.20, percentage: 0.01 },
        'PRO': { fixed: 0.15, percentage: 0.005 },
        'ENTERPRISE': { fixed: 0.10, percentage: 0.002 }
    };

    /**
     * Calculates the service fee for a given amount and merchant plan.
     */
    static calculate(amount: number, plan: string): number {
        const p = (plan as MerchantPlan) || 'STARTER';
        const fee = this.P_FEE_MAP[p] || this.P_FEE_MAP['STARTER'];

        const totalFee = (amount * fee.percentage) + fee.fixed;
        return parseFloat(totalFee.toFixed(2));
    }

    /**
     * Returns the fee structure for a plan
     */
    static getStructure(plan: string): FeeStructure {
        const p = (plan as MerchantPlan) || 'STARTER';
        return this.P_FEE_MAP[p] || this.P_FEE_MAP['STARTER'];
    }
}
