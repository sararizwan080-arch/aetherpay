import prisma from '../config/db';

export const walletService = {
    /**
     * Add credits to a merchant's wallet (Top-Up)
     */
    async addCredits(merchantId: string, amount: number, reference: string, description: string) {
        return await prisma.$transaction(async (tx: any) => {
            // 1. Verify merchant exists
            const merchant = await tx.merchant.findUnique({ where: { id: merchantId } });
            if (!merchant) throw new Error("Merchant not found");

            // 1.5 Idempotency Check
            const existingLog = await tx.walletLog.findFirst({
                where: { merchantId, reference }
            });
            if (existingLog) {
                // ✅ FIXED: Return CURRENT merchant state, not the stale one from line 12
                const currentMerchant = await tx.merchant.findUnique({
                    where: { id: merchantId }
                });
                return currentMerchant!;
            }

            // 2. Add credits
            const updatedMerchant = await tx.merchant.update({
                where: { id: merchantId },
                data: { creditBalance: { increment: amount } }
            });

            // 3. Log transaction
            await tx.walletLog.create({
                data: {
                    merchantId,
                    amount: amount, // Positive for top-up
                    type: 'TOPUP',
                    reference,
                    description,
                    balanceAfter: updatedMerchant.creditBalance
                }
            });

            return updatedMerchant;
        });
    },

    /**
     * Get current wallet balance
     */
    async getBalance(merchantId: string) {
        const merchant = await prisma.merchant.findUnique({
            where: { id: merchantId },
            select: { creditBalance: true, billingModel: true, costPerTxn: true }
        });
        return merchant;
    },

    /**
     * Admin/System adjustment (e.g. refunding credits)
     */
    async adjustCredits(merchantId: string, amount: number, reason: string) {
        return this.addCredits(merchantId, amount, `ADJ_${Date.now()}`, reason);
    }
};
