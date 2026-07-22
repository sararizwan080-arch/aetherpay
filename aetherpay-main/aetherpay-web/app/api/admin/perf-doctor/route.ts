import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { SuccessScorer } from "@/lib/success-scorer";

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !session.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Strict role check for admin privileges
        if ((session.user as any).role !== 'admin') {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const candidates = [
            { id: "stripe_1", name: "Stripe" },
            { id: "adyen_1", name: "Adyen" }
        ];

        const context = {
            merchantId: "bench_merchant",
            currency: "USD",
            cardBrand: "VISA"
        };

        // Measure Cold (First call)
        const startCold = performance.now();
        await SuccessScorer.getHealthScores(candidates, context);
        const endCold = performance.now();
        const coldLatency = endCold - startCold;

        // Measure Hot (100 calls)
        const startHot = performance.now();
        for (let i = 0; i < 100; i++) {
            await SuccessScorer.getHealthScores(candidates, context);
        }
        const endHot = performance.now();
        const hotLatencyAvg = (endHot - startHot) / 100;

        const gain = ((coldLatency - hotLatencyAvg) / coldLatency) * 100;

        return NextResponse.json({
            status: "OPTIMIZED",
            metrics: {
                cold_latency_ms: coldLatency.toFixed(2),
                hot_latency_avg_ms: hotLatencyAvg.toFixed(2),
                performance_gain: `${gain.toFixed(2)}%`
            },
            recommendation: hotLatencyAvg < 1 ? "Ready for High-Frequency Trading" : "Stable"
        });

    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
