export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateApiKey } from "@/lib/api-keys";
import { SecurityPerimeter } from "@/lib/security-perimeter";
import { ComplianceVault } from "@/lib/compliance-vault";

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !session.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const user = await prisma.user.findUnique({
            where: { email: session.user.email as string },
            select: { merchantId: true },
        });

        if (!user?.merchantId) {
            return NextResponse.json({ error: "Merchant not found" }, { status: 404 });
        }

        const keys = await prisma.$queryRaw<any[]>`
            SELECT id, name, prefix, environment, "lastUsedAt", "createdAt", "expiresAt"
            FROM api_keys
            WHERE "merchantId" = ${user.merchantId}
            ORDER BY "createdAt" DESC
        `;

        return NextResponse.json(keys);
    } catch (error: any) {
        console.error("Fetch API keys error:", error);
        return NextResponse.json({ error: `Internal server error: ${error.message}` }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !session.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const user = await prisma.user.findUnique({
            where: { email: session.user.email as string },
            select: { merchantId: true },
        });

        if (!user?.merchantId) {
            return NextResponse.json({ error: "Merchant not found" }, { status: 404 });
        }

        const userIP = request.headers.get("x-forwarded-for") || "unknown";
        if (!SecurityPerimeter.checkRateLimit(`keys-post-${userIP}`, 5, 60000)) {
            return NextResponse.json({ error: "Rate limit exceeded. Try again in a minute." }, { status: 429 });
        }

        const body = await request.json();
        const { name, type, environment } = body;

        if (!name || !type) {
            return NextResponse.json({ error: "Name and type (PK/SK) are required" }, { status: 400 });
        }

        const { rawKey, keyHash, prefix } = generateApiKey(type, environment || "live");

        await ComplianceVault.logAudit({
            merchantId: user.merchantId,
            userId: session.user.email as string,
            action: "KEY_PROVISIONED",
            resource: prefix,
            details: { name, type, environment }
        });

        await prisma.$executeRaw`
            INSERT INTO api_keys (id, "keyHash", prefix, name, environment, "merchantId", "createdAt", "updatedAt")
            VALUES (gen_random_uuid(), ${keyHash}, ${prefix}, ${name}, ${environment || "live"}, ${user.merchantId}, NOW(), NOW())
        `;

        // Return the raw key ONLY ONCE
        return NextResponse.json({
            name,
            prefix,
            rawKey,
            message: "Keep this key safe! You will not be able to see it again."
        }, { status: 201 });

    } catch (error: any) {
        console.error("Create API key error:", error);
        return NextResponse.json({ error: `Internal server error: ${error.message}` }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !session.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");

        if (!id) {
            return NextResponse.json({ error: "Key ID required" }, { status: 400 });
        }

        await ComplianceVault.logAudit({
            merchantId: "SYSTEM", // Merchant context should be retrieved if possible
            userId: session.user.email as string,
            action: "KEY_REVOKED",
            resource: id,
            details: {}
        });

        await prisma.$executeRaw`
            DELETE FROM api_keys 
            WHERE id = ${id}
        `;

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error("Revoke API key error:", error);
        return NextResponse.json({ error: `Internal server error: ${error.message}` }, { status: 500 });
    }
}
