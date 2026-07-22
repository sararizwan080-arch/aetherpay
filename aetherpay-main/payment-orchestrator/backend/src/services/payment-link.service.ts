import { PrismaClient } from '@repo/database';
import { nanoid } from 'nanoid';

const prisma = new PrismaClient();

export class PaymentLinkService {
    /**
     * Create a new payment link
     */
    async createLink(merchantId: string, data: {
        amount: number;
        currency: string;
        description?: string;
        reusable?: boolean;
        expiresAt?: Date;
        redirectUrl?: string;
    }) {
        // Generate a short, unique slug
        // We use nanoid with a custom alphabet for readability
        const slug = `pl_${nanoid(10)}`;

        return prisma.paymentLink.create({
            data: {
                merchantId,
                slug,
                amount: data.amount,
                currency: data.currency,
                description: data.description,
                reusable: data.reusable ?? true,
                expiresAt: data.expiresAt,
                redirectUrl: data.redirectUrl,
                active: true
            }
        });
    }

    /**
     * Get a generic link by slug (public access)
     */
    async getLinkBySlug(slug: string) {
        const link = await prisma.paymentLink.findUnique({
            where: { slug },
            include: {
                merchant: {
                    select: {
                        name: true,
                        brandName: true,
                        logoUrl: true,
                        primaryColor: true
                    }
                }
            }
        });

        if (!link) return null;
        if (!link.active) throw new Error("Link is inactive");
        if (link.expiresAt && new Date() > link.expiresAt) throw new Error("Link expired");

        // Increment view count (async, fire and forget)
        prisma.paymentLink.update({
            where: { id: link.id },
            data: { views: { increment: 1 } }
        }).catch(console.error);

        return link;
    }

    /**
     * List links for a merchant (dashboard)
     */
    async listlinks(merchantId: string) {
        return prisma.paymentLink.findMany({
            where: { merchantId },
            orderBy: { createdAt: 'desc' }
        });
    }

    /**
     * Deactivate a link
     */
    async deactivateLink(id: string, merchantId: string) {
        return prisma.paymentLink.updateMany({
            where: { id, merchantId },
            data: { active: false }
        });
    }
}
