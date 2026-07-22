export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !session.user) {
            console.log("Billing API: Unauthorized");
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const user = await prisma.user.findUnique({
            where: { email: session.user.email as string },
            select: { merchantId: true },
        });

        if (!user?.merchantId) {
            console.log("Billing API: Merchant not found for user", session.user.email);
            return NextResponse.json({ error: "Merchant not found" }, { status: 404 });
        }

        const merchantId = user.merchantId;

        const merchant = await prisma.merchant.findUnique({
            where: { id: merchantId },
            select: { plan: true, createdAt: true }
        });

        const stats = await prisma.transaction.aggregate({
            where: {
                merchantId,
                status: 'COMPLETED'
            },
            _count: true,
            _sum: {
                amount: true,
                serviceFee: true
            }
        });

        return NextResponse.json({
            plan: merchant?.plan || "STARTER",
            memberSince: merchant?.createdAt,
            totalProcessed: Number(stats._sum.amount || 0),
            totalFees: Number(stats._sum.serviceFee || 0),
            transactionCount: stats._count || 0,
            pricing: {
                STARTER: "1% + €0.20",
                PRO: "0.5% + €0.15",
                ENTERPRISE: "0.2% + €0.10"
            }
        });

    } catch (error: any) {
        console.error("Fetch billing error details:", error);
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
        const { plan } = body;

        if (!["STARTER", "PRO", "ENTERPRISE"].includes(plan)) {
            return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
        }

        console.log(`Upgrading merchant ${user.merchantId} to ${plan} via raw SQL`);

        const updatedMerchant = await prisma.merchant.update({
            where: { id: user.merchantId },
            data: { plan }
        });

        return NextResponse.json({ plan: updatedMerchant.plan });

    } catch (error: any) {
        console.error("Update plan error details:", error);
        return NextResponse.json({ error: `Internal server error: ${error.message}` }, { status: 500 });
    }
}
