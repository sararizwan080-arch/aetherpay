export const dynamic = 'force-dynamic';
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

        // Fetch connections: merchant's own PSPs + visible platform PSPs
        // HIDDEN platform PSPs are excluded from merchant view
        const connections = await prisma.pspConnection.findMany({
            where: {
                OR: [
                    { merchantId },  // Merchant's own PSPs
                    { merchantId: null, visibility: 'VISIBLE' }  // Visible platform PSPs only
                ]
            }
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
