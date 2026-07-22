export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !session.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const user = await prisma.user.findUnique({
            where: { email: session.user.email as string },
            select: { merchant: true },
        });

        if (!user?.merchant) {
            return NextResponse.json({ error: "Merchant not found" }, { status: 404 });
        }

        return NextResponse.json({
            routingPreference: (user.merchant as any).routingPreference || "RATES"
        });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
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
        const { routingPreference } = body;

        if (!routingPreference || !["RATES", "SPEED"].includes(routingPreference)) {
            return NextResponse.json({ error: "Invalid routing preference" }, { status: 400 });
        }

        await prisma.merchant.update({
            where: { id: user.merchantId },
            data: { routingPreference }
        });

        return NextResponse.json({ success: true, routingPreference });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
