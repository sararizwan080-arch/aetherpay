export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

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

        const [merchants, logs] = await Promise.all([
            prisma.$queryRaw<any[]>`
                SELECT "webhookUrl", "webhookSecret" 
                FROM merchants 
                WHERE id = ${user.merchantId}
                LIMIT 1
            `,
            prisma.webhookLog.findMany({
                where: { merchantId: user.merchantId },
                orderBy: { createdAt: "desc" },
                take: 20
            })
        ]);

        return NextResponse.json({
            settings: merchants[0] || { webhookUrl: null, webhookSecret: null },
            logs
        });

    } catch (error: any) {
        console.error("Fetch webhooks error:", error);
        return NextResponse.json({ error: `Internal server error: ${error.message}` }, { status: 500 });
    }
}

export async function PATCH(request: NextRequest) {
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

        const body = await request.json();
        const { webhookUrl, regenerateSecret } = body;

        if (regenerateSecret) {
            const newSecret = `whsec_${crypto.randomBytes(24).toString("hex")}`;
            await prisma.$executeRaw`
                UPDATE merchants 
                SET "webhookUrl" = ${webhookUrl}, "webhookSecret" = ${newSecret}, "updatedAt" = NOW()
                WHERE id = ${user.merchantId}
            `;
            return NextResponse.json({ webhookUrl, webhookSecret: newSecret });
        } else {
            await prisma.$executeRaw`
                UPDATE merchants 
                SET "webhookUrl" = ${webhookUrl}, "updatedAt" = NOW()
                WHERE id = ${user.merchantId}
            `;
            return NextResponse.json({ webhookUrl });
        }

    } catch (error: any) {
        console.error("Update webhooks error:", error);
        return NextResponse.json({ error: `Internal server error: ${error.message}` }, { status: 500 });
    }
}
