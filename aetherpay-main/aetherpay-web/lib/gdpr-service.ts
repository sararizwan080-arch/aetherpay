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

interface SessionUser {
    id: string;
    merchantId: string;
    email?: string;
    name?: string;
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

            // 3. Transactions (if requested)
            if (request.includeTransactions) {
                const transactions = await prisma.transaction.findMany({
                    where: { merchantId: request.merchantId }, // Scope to merchant for now
                    take: 1000,
                    orderBy: { createdAt: 'desc' }
                });
                data.transactions = transactions;
            }

            // 4. Payment Methods (Masked)
            if (request.includePaymentMethods) {
                // @ts-ignore - Prisma model name mismatch potential
                const paymentMethods = await prisma.paymentMethod.findMany({
                    where: { merchantId: request.merchantId },
                    select: {
                        id: true,
                        type: true,
                        last4: true,
                        brand: true,
                        expiryYear: true,
                        expiryMonth: true,
                        isDefault: true
                    }
                });
                data.paymentMethods = paymentMethods;
            }

            // 5. Audit Logs
            if (request.includeAuditLogs) {
                const logs = await prisma.auditLog.findMany({
                    where: {
                        OR: [
                            { userId: request.userId },
                            { merchantId: request.merchantId }
                        ]
                    },
                    take: 500,
                    orderBy: { createdAt: 'desc' }
                });
                data.auditLogs = logs;
            }

            return {
                requestId,
                status: "READY", // In real system, this would be async/processing
                downloadUrl: `/api/admin/gdpr/download/${requestId}`,
                expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h expiry
                data
            };
        } catch (error) {
            console.error("GDPR Export Failed:", error);
            return {
                requestId,
                status: "FAILED"
            };
        }
    }

    /**
     * Delete user data (Article 17 - Right to Erasure)
     */
    static async deleteUserData(request: DataDeletionRequest): Promise<DataDeletionResult> {
        const requestId = `delete_${Date.now()}_${Math.random().toString(36).substring(7)}`;

        // Retention Policy Logic
        // Financial records must be kept for 7 years (generic compliance rule)
        const retentionDate = new Date();
        retentionDate.setFullYear(retentionDate.getFullYear() - 7);

        try {
            const deletedCounts = {
                users: 0,
                transactions: 0,
                paymentMethods: 0,
                auditLogs: 0
            };

            const retainedRecords = [];

            // 1. Check for retainable transactions
            const retainableTransactions = await prisma.transaction.count({
                where: {
                    merchantId: request.merchantId,
                    createdAt: { gt: retentionDate }
                }
            });

            if (retainableTransactions > 0) {
                retainedRecords.push({
                    reason: "Financial Record Retention (7 years)",
                    count: retainableTransactions
                });
            } else {
                // If scope allows, anonymize older transactions instead of delete
                // await prisma.transaction.updateMany(...)
            }

            // 2. Delete Payment Methods (can usually be deleted immediately if no active subs)
            if (request.scope === "ALL_CUSTOMER_DATA") {
                // @ts-ignore - Prisma model name mismatch potential
                const pmResult = await prisma.paymentMethod.deleteMany({
                    where: { merchantId: request.merchantId }
                });
                deletedCounts.paymentMethods = pmResult.count;
            }

            // 3. User Deletion
            if (request.scope === "USER") {
                // Soft delete or anonymize
                await prisma.user.update({
                    where: { id: request.userId },
                    data: {
                        email: `deleted_${request.userId}@anonymized.info`,
                        name: "Deleted User",
                        // @ts-ignore - Schema mismatch potential
                        phoneNumber: null,
                        isActive: false
                    }
                });
                deletedCounts.users = 1;
            }

            // 4. Log the deletion request itself (Immutable audit trail)
            await prisma.auditLog.create({
                data: {
                    id: requestId,
                    action: "GDPR_DELETION",
                    entityId: request.userId,
                    entityType: "USER",
                    merchantId: request.merchantId,
                    userId: request.userId,
                    metadata: {
                        scope: request.scope,
                        reason: request.reason,
                        retained: retainedRecords.length
                    },
                    ipAddress: "127.0.0.1" // Should capture from request context
                } as any
            });

            return {
                success: true,
                requestId,
                deletedRecords: deletedCounts,
                retainedRecords
            };

        } catch (error) {
            console.error("GDPR Deletion Failed:", error);
            return {
                success: false,
                requestId,
                deletedRecords: {},
                retainedRecords: []
            };
        }
    }

    // ========================================================================
    // Helpers
    // ========================================================================

    static async getUserData(req: NextRequest): Promise<Record<string, unknown>> {
        const session = await getServerSession(authOptions);
        if (!session || !session.user) {
            throw new Error("Unauthorized");
        }

        const user = session.user as unknown as SessionUser;

        return {
            userId: user.id,
            merchantId: user.merchantId,
            email: user.email,
            scope: "MerchantScope"
        };
    }

    static async getExportStatus(requestId: string): Promise<DataExportResult | null> {
        // In a real system, query Redis or DB for job status
        // Mock response
        return {
            requestId,
            status: "READY",
            downloadUrl: `/api/admin/gdpr/download/${requestId}`
        };
    }
}
