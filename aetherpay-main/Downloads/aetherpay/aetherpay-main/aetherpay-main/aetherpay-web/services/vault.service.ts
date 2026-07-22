import { prisma } from "@/lib/prisma";
import { Prisma, VaultedCard } from "@repo/database";

export interface CreateCardInput {
    merchantId: string;
    encryptedPan: string;
    encryptedExp: string;
    last4: string;
    brand: string;
    expMonth: string;
    expYear: string;
    cardholderName?: string;
    fingerprint: string;
    billingAddress?: any;
    customerId?: string;
}

class VaultService {
    /**
     * Vault a new card
     */
    async vaultCard(input: CreateCardInput): Promise<VaultedCard> {
        console.log('Vaulting card', { merchantId: input.merchantId, last4: input.last4 });

        // Check for duplicate (idempotency by fingerprint) if needed, 
        // but for now we just create or return existing? 
        // Let's just create new one for simplicity or find existing.

        return await prisma.vaultedCard.create({
            data: {
                merchantId: input.merchantId,
                encryptedPan: input.encryptedPan,
                encryptedExp: input.encryptedExp,
                last4: input.last4,
                brand: input.brand,
                expMonth: input.expMonth,
                expYear: input.expYear,
                cardholderName: input.cardholderName,
                fingerprint: input.fingerprint,
                billingAddress: input.billingAddress ?? Prisma.JsonNull,
                customerId: input.customerId,
            },
        });
    }

    /**
     * Get active cards for a merchant
     */
    async getCards(merchantId: string): Promise<VaultedCard[]> {
        return prisma.vaultedCard.findMany({
            where: {
                merchantId,
                isDeleted: false
            },
            orderBy: { createdAt: 'desc' },
        });
    }

    /**
     * Soft delete a card
     */
    async deleteCard(id: string): Promise<void> {
        await prisma.vaultedCard.update({
            where: { id },
            data: {
                isDeleted: true,
                deletedAt: new Date()
            }
        });
    }
}

export const vaultService = new VaultService();
