import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

/**
 * Multi-tenant isolation middleware
 * Ensures all database queries are scoped to the authenticated merchant
 */

export interface TenantContext {
    merchantId: string;
    userId: string;
    role: string;
    permissions: string[];
}

/**
 * Hash API key for lookup
 */
function hashApiKey(key: string): string {
    return crypto.createHash("sha256").update(key).digest("hex");
}

/**
 * Get tenant context from request
 */
export async function getTenantContext(request: NextRequest): Promise<TenantContext | null> {
    // Try API key authentication first
    const apiKey = request.headers.get("X-AETHER-API-KEY");

    if (apiKey && apiKey.startsWith("sk_")) {
        const keyHash = hashApiKey(apiKey);

        const key = await prisma.apiKey.findFirst({
            where: {
                keyHash,
            },
            include: { merchant: true },
        });

        if (key) {
            // Check key expiration
            if (key.expiresAt && key.expiresAt < new Date()) {
                return null;
            }

            // Update last used timestamp
            await prisma.apiKey.update({
                where: { id: key.id },
                data: { lastUsedAt: new Date() },
            });

            return {
                merchantId: key.merchantId,
                userId: "api-key",
                role: "api",
                permissions: ["read", "write"],
            };
        }
    }

    // Fall back to session authentication
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
        return null;
    }

    const user = await prisma.user.findUnique({
        where: { email: session.user.email },
        select: {
            id: true,
            merchantId: true,
            role: true,
        },
    });

    if (!user?.merchantId) {
        return null;
    }

    // Get role permissions
    const rolePermissions = getRolePermissions(user.role);

    return {
        merchantId: user.merchantId,
        userId: user.id,
        role: user.role,
        permissions: rolePermissions,
    };
}

/**
 * Role-based permission mapping
 */
function getRolePermissions(role: string): string[] {
    const ROLE_PERMISSIONS: Record<string, string[]> = {
        ADMIN: [
            "read", "write", "delete",
            "manage:users", "manage:api-keys", "manage:webhooks",
            "manage:psp-connections", "manage:routing-rules",
            "view:transactions", "manage:transactions",
            "view:analytics", "export:data",
        ],
        DEVELOPER: [
            "read", "write",
            "manage:api-keys", "manage:webhooks",
            "view:transactions",
            "view:analytics",
        ],
        FINANCE: [
            "read",
            "view:transactions", "export:transactions",
            "view:analytics", "export:data",
            "manage:payouts",
        ],
        SUPPORT: [
            "read",
            "view:transactions",
            "manage:refunds",
        ],
        VIEWER: [
            "read",
            "view:transactions",
            "view:analytics",
        ],
    };

    return ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.VIEWER;
}

/**
 * Check if user has required permission
 */
export function hasPermission(context: TenantContext, permission: string): boolean {
    return context.permissions.includes(permission) || context.permissions.includes("*");
}

/**
 * Require tenant authentication middleware wrapper
 */
export function withTenantAuth(
    handler: (request: NextRequest, context: TenantContext) => Promise<NextResponse>
) {
    return async (request: NextRequest): Promise<NextResponse> => {
        const tenantContext = await getTenantContext(request);

        if (!tenantContext) {
            return NextResponse.json(
                { error: "Unauthorized", code: "unauthorized" },
                { status: 401 }
            );
        }

        return handler(request, tenantContext);
    };
}

/**
 * Require specific permission middleware wrapper
 */
export function withPermission(
    permission: string,
    handler: (request: NextRequest, context: TenantContext) => Promise<NextResponse>
) {
    return async (request: NextRequest): Promise<NextResponse> => {
        const tenantContext = await getTenantContext(request);

        if (!tenantContext) {
            return NextResponse.json(
                { error: "Unauthorized", code: "unauthorized" },
                { status: 401 }
            );
        }

        if (!hasPermission(tenantContext, permission)) {
            return NextResponse.json(
                { error: "Forbidden", code: "insufficient_permissions" },
                { status: 403 }
            );
        }

        return handler(request, tenantContext);
    };
}

/**
 * Prisma middleware for automatic tenant isolation
 * Add this to prisma client initialization
 */
export function createTenantPrismaMiddleware(merchantId: string) {
    return {
        query: {
            $allModels: {
                async findMany({ args, query }: { args: Record<string, unknown>; query: (args: unknown) => Promise<unknown> }) {
                    const argsWithMerchant = args as { where?: Record<string, unknown> };
                    argsWithMerchant.where = { ...argsWithMerchant.where, merchantId };
                    return query(argsWithMerchant);
                },
                async findFirst({ args, query }: { args: Record<string, unknown>; query: (args: unknown) => Promise<unknown> }) {
                    const argsWithMerchant = args as { where?: Record<string, unknown> };
                    argsWithMerchant.where = { ...argsWithMerchant.where, merchantId };
                    return query(argsWithMerchant);
                },
                async findUnique({ args, query }: { args: Record<string, unknown>; query: (args: unknown) => Promise<unknown> }) {
                    // For unique queries, we verify after fetch
                    const result = await query(args) as Record<string, unknown> | null;
                    if (result && result.merchantId !== merchantId) {
                        return null;
                    }
                    return result;
                },
                async create({ args, query }: { args: Record<string, unknown>; query: (args: unknown) => Promise<unknown> }) {
                    const argsWithMerchant = args as { data?: Record<string, unknown> };
                    argsWithMerchant.data = { ...argsWithMerchant.data, merchantId };
                    return query(argsWithMerchant);
                },
                async update({ args, query }: { args: Record<string, unknown>; query: (args: unknown) => Promise<unknown> }) {
                    const argsWithMerchant = args as { where?: Record<string, unknown> };
                    argsWithMerchant.where = { ...argsWithMerchant.where, merchantId };
                    return query(argsWithMerchant);
                },
                async delete({ args, query }: { args: Record<string, unknown>; query: (args: unknown) => Promise<unknown> }) {
                    const argsWithMerchant = args as { where?: Record<string, unknown> };
                    argsWithMerchant.where = { ...argsWithMerchant.where, merchantId };
                    return query(argsWithMerchant);
                },
            },
        },
    };
}

/**
 * Audit log for sensitive operations
 */
export async function auditLog(
    context: TenantContext,
    action: string,
    resource: string,
    resourceId: string,
    metadata?: Record<string, unknown>
): Promise<void> {
    try {
        await prisma.auditLog.create({
            data: {
                merchantId: context.merchantId,
                userId: context.userId,
                action,
                resource,
                resourceId,
                changes: metadata ? (metadata as any) : {},
            },
        });
    } catch (error) {
        console.error("Failed to create audit log:", error);
    }
}
