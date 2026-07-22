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

        const merchantId = (session.user as any).merchantId;

        if (!merchantId) {
            return NextResponse.json({ error: "Merchant not found" }, { status: 404 });
        }

        // 1. Try to get a pre-aggregated snapshot for performance
        const { SnapshotService } = await import("@/lib/snapshot-service");
        const latestSnapshot = await SnapshotService.getLatestSnapshot(merchantId);

        // 2. Fetch non-aggregated stats in parallel
        // Note: After running prisma generate, update this to filter hidden PSPs:
        // { merchantId: null, visibility: 'VISIBLE', isLive: true }
        const [
            activeProviders,
            recentTransactions
        ] = await Promise.all([
            prisma.pspConnection.count({
                where: { merchantId, isLive: true }
            }),
            prisma.transaction.findMany({
                where: { merchantId },
                orderBy: { createdAt: "desc" },
                take: 5,
                include: { pspConnection: true }
            })
        ]);

        let totalVolume = 0;
        let transactionCount = 0;
        let successRate = 0;

        if (latestSnapshot) {
            totalVolume = Number((latestSnapshot as any).volume);
            transactionCount = (latestSnapshot as any).txCount;
            successRate = (latestSnapshot as any).successRate;
        } else {
            // Fallback to raw queries if snapshot is missing
            const transactionCountRaw = await prisma.transaction.count({ where: { merchantId } });
            const totalVolumeRaw = await prisma.transaction.aggregate({
                where: { merchantId },
                _sum: { amount: true }
            });
            const successfulCount = await prisma.transaction.count({
                where: { merchantId, status: "COMPLETED" }
            });

            totalVolume = Number(totalVolumeRaw._sum.amount || 0);
            transactionCount = transactionCountRaw;
            successRate = transactionCount > 0 ? (successfulCount / transactionCount) * 100 : 0;
        }

        // Fetch chart data (Volume trends for last 7 days)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const dailyData = await prisma.transaction.findMany({
            where: {
                merchantId,
                status: "COMPLETED",
                createdAt: { gte: sevenDaysAgo }
            },
            select: {
                amount: true,
                createdAt: true
            }
        });

        // Group by day in JS
        const chartMap = new Map();
        for (let i = 0; i < 7; i++) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
            chartMap.set(label, 0);
        }

        dailyData.forEach((tx: any) => {
            const label = tx.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
            if (chartMap.has(label)) {
                chartMap.set(label, chartMap.get(label) + Number(tx.amount));
            }
        });

        const chartData = Array.from(chartMap.entries())
            .map(([date, volume]) => ({ date, volume }))
            .reverse();

        return NextResponse.json({
            totalVolume,
            transactionCount,
            activeProviders,
            successRate: Math.round(successRate * 10) / 10,
            chartData,
            recentTransactions: recentTransactions.map((t: any) => ({
                id: t.id,
                amount: Number(t.amount),
                currency: t.currency,
                status: t.status,
                customer: t.customerEmail ? t.customerEmail.replace(/(.{2})(.*)(@.*)/, "$1***$3") : "N/A",
                date: t.createdAt,
                // Mask hidden PSP names - show displayName or "AetherPay Network"
                // After prisma generate, visibility field will be available
                provider: (t.pspConnection as any)?.visibility === 'HIDDEN'
                    ? ((t.pspConnection as any)?.displayName || "AetherPay Network")
                    : (t.pspConnection?.name || "Unknown")
            }))
        });
    } catch (error: any) {
        console.error("Dashboard stats error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
