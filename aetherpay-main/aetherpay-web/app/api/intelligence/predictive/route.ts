export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { PredictiveEngine } from "@/lib/predictive-engine";

export async function GET(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const merchantId = (session.user as any).id;
        const forecasts = await PredictiveEngine.getForecasts(merchantId);
        return NextResponse.json({ forecasts });
    } catch (err) {
        console.error("Intelligence API Error:", err);
        return NextResponse.json({ error: "Predictive Layer Timeout" }, { status: 500 });
    }
}
