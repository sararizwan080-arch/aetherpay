import { prisma } from "@/lib/prisma";
import { Prisma, PaymentLink } from "@repo/database";
import { nanoid } from 'nanoid';

export interface CreateLinkInput {
    merchantId: string;
    title: string;
    amount: number;
    currency: string;
    expiresAt?: Date;
    reusable?: boolean;
}

class PaymentLinkService {
    /**
     * Create a new payment link
     */
    async createLink(input: CreateLinkInput): Promise<PaymentLink> {
        const slug = nanoid(10); // Generate unique slug

        return await prisma.paymentLink.create({
            data: {
                merchantId: input.merchantId,
                description: input.title, // using description as title
                amount: new Prisma.Decimal(input.amount),
                currency: input.currency,
                slug: `pl_${slug}`,
                expiresAt: input.expiresAt,
                reusable: input.reusable ?? true,
                active: true,
            },
        });
    }

    /**
     * Get links for a merchant
     */
    async getLinks(merchantId: string): Promise<PaymentLink[]> {
        return prisma.paymentLink.findMany({
            where: { merchantId },
            orderBy: { createdAt: 'desc' },
        });
    }

    /**
     * Get public link by slug
     */
    async getBySlug(slug: string): Promise<PaymentLink | null> {
        return prisma.paymentLink.findUnique({
            where: { slug },
        });
    }

    /**
     * Deactivate link
     */
    async deactivate(id: string): Promise<PaymentLink> {
        return await prisma.paymentLink.update({
            where: { id },
            data: { active: false }
        });
    }
}

export const paymentLinkService = new PaymentLinkService();
