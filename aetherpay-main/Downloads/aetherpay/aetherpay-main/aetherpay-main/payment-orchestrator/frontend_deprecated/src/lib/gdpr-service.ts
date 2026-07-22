import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * GDPR Compliance Service
 * 
 * Handles data export, deletion, and consent management
 * as required by GDPR Article 15-22.
 */

// ============================================================================
// Types
// ============================================================================

export interface DataExportRequest {
    userId: string;
    merchantId: string;
    requestedAt: Date;
    exportType: "FULL" | "PARTIAL";
    includeTransactions?: boolean;
    includePaymentMethods?: boolean;
    includeAuditLogs?: boolean;
}

export interface DataExportResult {
    requestId: string;
    status: "PROCESSING" | "READY" | "EXPIRED" | "FAILED";
    downloadUrl?: string;
    expiresAt?: Date;
    data?: Record<string, unknown>;
}

export interface DataDeletionRequest {
    userId: string;
    merchantId: string;
    customerId?: string;
    scope: "USER" | "CUSTOMER" | "ALL_CUSTOMER_DATA";
    reason: string;
}

export interface DataDeletionResult {
    success: boolean;
    requestId: string;
    deletedRecords: {
        users?: number;
        transactions?: number;
        paymentMethods?: number;
        auditLogs?: number;
    };
    retainedRecords: {
        reason: string;
        count: number;
    }[];
}

// ============================================================================
// GDPR Compliance Service
// ============================================================================

export class GDPRService {
    /**
     * Export all user data (Article 20 - Right to Data Portability)
     */
    static async exportUserData(request: DataExportRequest): Promise<DataExportResult> {
        const requestId = `export_${Date.now()}_${Math.random().toString(36).substring(7)}`;

        try {
            const data: Record<string, unknown> = {};

            // 1. User Profile Data
            const user = await prisma.user.findFirst({
                where: { id: request.userId },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    role: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
            data.profile = user;

            // 2. Merchant Data
            const merchant = await prisma.merchant.findFirst({
                where: { id: request.merchantId },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    status: true,
                    plan: true,
                    country: true,
                    industry: true,
                    createdAt: true,
                },
            });
            data.merchant = merchant;

            // 3. Transaction History (if requested)
            if (request.includeTransactions) {
                const transactions = await prisma.transaction.findMany({
                    where: { merchantId: request.merchantId },
                    select: {
                        id: true,
                        amount: true,
                        currency: true,
                        status: true,
                        customerEmail: true,
                        paymentMethod: true,
                        cardLast4: true,
                        cardBrand: true,
                        createdAt: true,
                    },
                    take: 10000, // Limit for performance
                    orderBy: { createdAt: "desc" },
                });
                data.transactions = transactions;
            }

            // 4. Payment Methods (if requested)
            if (request.includePaymentMethods) {
                const paymentTokens = await prisma.paymentToken.findMany({
                    where: { merchantId: request.merchantId },
                    select: {
                        id: true,
                        cardLast4: true,
                        cardBrand: true,
                        bin: true,
                        status: true,
                        createdAt: true,
                        // Note: encrypted data is NOT exported
                    },
                });
                data.paymentMethods = paymentTokens;
            }

            // 5. Audit Logs (if requested)
            if (request.includeAuditLogs) {
                const auditLogs = await prisma.auditLog.findMany({
                    where: { merchantId: request.merchantId },
                    select: {
                        id: true,
                        action: true,
                        resource: true,
                        createdAt: true,
                    },
                    take: 1000,
                    orderBy: { createdAt: "desc" },
                });
                data.auditLogs = auditLogs;
            }

            // Add metadata
            data.exportMetadata = {
                requestId,
                exportedAt: new Date().toISOString(),
                exportType: request.exportType,
                gdprReference: "GDPR Article 20 - Right to Data Portability",
            };

            return {
                requestId,
                status: "READY",
                data,
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
            };

        } catch (error) {
            console.error("GDPR Export Error:", error);
            return {
                requestId,
                status: "FAILED",
            };
        }
    }

    /**
     * Delete user data (Article 17 - Right to Erasure)
     */
    static async deleteUserData(request: DataDeletionRequest): Promise<DataDeletionResult> {
        const requestId = `delete_${Date.now()}_${Math.random().toString(36).substring(7)}`;
        const deletedRecords: DataDeletionResult["deletedRecords"] = {};
        const retainedRecords: DataDeletionResult["retainedRecords"] = [];

        try {
            // 1. Delete or anonymize user profile
            if (request.scope === "USER" || request.scope === "ALL_CUSTOMER_DATA") {
                const result = await prisma.user.updateMany({
                    where: { id: request.userId },
                    data: {
                        name: "[DELETED]",
                        email: `deleted_${request.userId}@aether.deleted`,
                        image: null,
                    },
                });
                deletedRecords.users = result.count;
            }

            // 2. Anonymize transactions (retain for legal/financial reasons)
            if (request.customerId || request.scope === "ALL_CUSTOMER_DATA") {
                const result = await prisma.transaction.updateMany({
                    where: {
                        merchantId: request.merchantId,
                        customerEmail: request.customerId ? { contains: request.customerId } : undefined,
                    },
                    data: {
                        customerEmail: "[ANONYMIZED]",
                        customerIP: null,
                        metadata: {},
                    },
                });
                deletedRecords.transactions = result.count;

                // Note: We retain transaction records for financial compliance
                retainedRecords.push({
                    reason: "Financial records retained for 7 years per EU regulations",
                    count: result.count,
                });
            }

            // 3. Delete payment tokens
            if (request.scope === "ALL_CUSTOMER_DATA") {
                const result = await prisma.paymentToken.deleteMany({
                    where: { merchantId: request.merchantId },
                });
                deletedRecords.paymentMethods = result.count;
            }

            // 4. Log the deletion request (for audit)
            await prisma.auditLog.create({
                data: {
                    merchantId: request.merchantId,
                    userId: request.userId,
                    action: "GDPR_DELETION",
                    resource: "UserData",
                    resourceId: request.userId,
                    changes: {
                        scope: request.scope,
                        reason: request.reason,
                        requestId,
                    },
                },
            });

            return {
                success: true,
                requestId,
                deletedRecords,
                retainedRecords,
            };

        } catch (error) {
            console.error("GDPR Deletion Error:", error);
            return {
                success: false,
                requestId,
                deletedRecords,
                retainedRecords: [
                    { reason: `Error: ${(error as Error).message}`, count: 0 },
                ],
            };
        }
    }

    /**
     * Get consent preferences
     */
    static async getConsent(userId: string): Promise<{
        marketing: boolean;
        analytics: boolean;
        thirdParty: boolean;
        lastUpdated: Date | null;
    }> {
        // In production, this would fetch from a consent table
        return {
            marketing: false,
            analytics: true,
            thirdParty: false,
            lastUpdated: null,
        };
    }

    /**
     * Update consent preferences
     */
    static async updateConsent(
        userId: string,
        preferences: {
            marketing?: boolean;
            analytics?: boolean;
            thirdParty?: boolean;
        }
    ): Promise<{ success: boolean }> {
        // In production, store consent with timestamp and IP
        console.log(`Updating consent for ${userId}:`, preferences);
        return { success: true };
    }

    /**
     * Check if data can be deleted (legal hold check)
     */
    static async canDeleteData(merchantId: string): Promise<{
        canDelete: boolean;
        reason?: string;
        holdUntil?: Date;
    }> {
        // Check for active disputes or legal holds
        const activeDisputes = await prisma.dispute.count({
            where: {
                merchantId,
                status: { in: ["OPEN", "EVIDENCE_SUBMITTED"] },
            },
        });

        if (activeDisputes > 0) {
            return {
                canDelete: false,
                reason: `${activeDisputes} active dispute(s) require data retention`,
            };
        }

        return { canDelete: true };
    }
}

// ============================================================================
// API Route Handlers
// ============================================================================

export async function handleDataExport(req: NextRequest): Promise<NextResponse> {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    const result = await GDPRService.exportUserData({
        userId: (session.user as any).id,
        merchantId: (session.user as any).merchantId,
        requestedAt: new Date(),
        exportType: body.exportType || "FULL",
        includeTransactions: body.includeTransactions ?? true,
        includePaymentMethods: body.includePaymentMethods ?? true,
        includeAuditLogs: body.includeAuditLogs ?? true,
    });

    return NextResponse.json(result);
}

export async function handleDataDeletion(req: NextRequest): Promise<NextResponse> {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    // Check if deletion is allowed
    const canDelete = await GDPRService.canDeleteData(
        (session.user as any).merchantId
    );

    if (!canDelete.canDelete) {
        return NextResponse.json({
            error: "Data deletion blocked",
            reason: canDelete.reason,
        }, { status: 403 });
    }

    const result = await GDPRService.deleteUserData({
        userId: (session.user as any).id,
        merchantId: (session.user as any).merchantId,
        customerId: body.customerId,
        scope: body.scope || "USER",
        reason: body.reason || "User requested deletion",
    });

    return NextResponse.json(result);
}
