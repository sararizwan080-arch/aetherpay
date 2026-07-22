import { prisma } from "./prisma";

export class KYCService {
    /**
     * Initializes a KYC verification process for a merchant.
     */
    static async initVerification(merchantId: string) {
        return await (prisma as any).kYCVerification.upsert({
            where: { merchantId },
            update: { status: "PENDING" },
            create: {
                merchantId,
                status: "PENDING",
                level: 1
            }
        });
    }

    /**
     * Uploads and attaches a document to a merchant's KYC profile.
     */
    static async addDocument(merchantId: string, data: {
        type: string;
        fileUrl: string;
        metadata?: any;
    }) {
        let verification = await (prisma as any).kYCVerification.findUnique({
            where: { merchantId }
        });

        if (!verification) {
            verification = await this.initVerification(merchantId);
        }

        return await (prisma as any).kYCDocument.create({
            data: {
                verificationId: verification.id,
                type: data.type,
                fileUrl: data.fileUrl,
                metadata: data.metadata,
                status: "PENDING"
            }
        });
    }

    /**
     * Syncs status with a downstream PSP (e.g. Stripe or Adyen).
     */
    static async syncProviderStatus(merchantId: string, provider: string, status: string) {
        const verification = await (prisma as any).kYCVerification.findUnique({
            where: { merchantId }
        });

        if (!verification) return;

        const currentStatuses = (verification.providerStatuses as any) || {};
        currentStatuses[provider] = status;

        return await (prisma as any).kYCVerification.update({
            where: { merchantId },
            data: {
                providerStatuses: currentStatuses,
                updatedAt: new Date()
            }
        });
    }

    /**
     * Finalizes verification if all criteria are met.
     */
    static async finalize(merchantId: string, approved: boolean) {
        return await (prisma as any).kYCVerification.update({
            where: { merchantId },
            data: {
                status: approved ? "APPROVED" : "REJECTED",
                verifiedAt: approved ? new Date() : null
            }
        });
    }
}
