import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SuccessScorer } from "@/lib/success-scorer";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const merchantId = (session.user as any).merchantId;
        if (!merchantId) {
            return NextResponse.json({ error: "Merchant ID not found" }, { status: 400 });
        }

        // 1. Fetch all connections
        const connections = await prisma.pSPConnection.findMany({
            where: { merchantId }
        });

        // 2. Calculate health for each (Using a generic USD context for display)
        const healthMap = await SuccessScorer.getHealthScores(connections, {
            merchantId,
            currency: 'USD'
        });

        return NextResponse.json(healthMap);

    } catch (error: any) {
        console.error("Health API Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
