import { prisma } from "./prisma";
import { Transaction } from "@repo/database";

export class DisputeService {
    /**
     * Creates a new unified dispute for a transaction.
     * Automatically initiates evidence collection.
     */
    static async createDispute(data: {
        merchantId: string;
        transactionId: string;
        pspReference: string;
        reason: string;
        amount: number;
        currency: string;
        evidenceDueDate?: Date;
    }) {
        const { merchantId, transactionId, pspReference, reason, amount, currency, evidenceDueDate } = data;

        // 1. Fetch the original transaction for evidence context
        const transaction = await prisma.transaction.findUnique({
            where: { id: transactionId },
            include: { merchant: true }
        });

        if (!transaction) throw new Error("Transaction not found for dispute.");

        // 2. Create the Dispute record
        const dispute = await (prisma as any).dispute.create({
            data: {
                merchantId,
                transactionId,
                pspReference,
                reason,
                amount,
                currency,
                status: "NEEDS_RESPONSE",
                evidenceDueDate
            }
        });

        // 3. Automated Evidence Harvesting (Indestructible Mesh Feature)
        await this.harvestEvidence(dispute.id, transaction);

        return dispute;
    }

    /**
     * Harvests high-fidelity evidence directly from the AetherPay orchestration logs.
     */
    private static async harvestEvidence(disputeId: string, transaction: any) {
        const metadata = transaction.metadata as any || {};

        // Automated harvesting logic
        await (prisma as any).disputeEvidence.create({
            data: {
                disputeId,
                customerName: transaction.customerEmail?.split('@')[0] || "Unknown", // Best effort
                customerEmail: transaction.customerEmail,
                customerPurchaseIP: transaction.customerIP || "N/A",
                productDescription: metadata.product_name || `Transaction ${transaction.id}`,

                // Orchestration Logs (Sovereign Proof)
                routingLog: {
                    psp: transaction.pspConnectionId,
                    attempts: metadata.attempts || [],
                    cascaded: (metadata.attempts?.length || 0) > 1
                },
                tokenizationLog: {
                    cardBrand: transaction.cardBrand,
                    cardLast4: transaction.cardLast4,
                    pci_compliance: "PCI-DSS v4.0 Tier 1"
                }
            }
        });
    }

    /**
     * Updates the status of a dispute.
     */
    static async updateStatus(disputeId: string, status: "UNDER_REVIEW" | "WON" | "LOST" | "WARNING_CLOSED") {
        return await (prisma as any).dispute.update({
            where: { id: disputeId },
            data: { status }
        });
    }
}
