export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { cache } from "@/lib/cache-service";

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const merchantId = (session.user as any).merchantId;
        const cacheKey = `merchant_branding:${merchantId}`;

        const branding = await cache.getOrSet(cacheKey, async () => {
            return await prisma.merchant.findUnique({
                where: { id: merchantId },
                select: {
                    brandName: true,
                    logoUrl: true,
                    primaryColor: true,
                    accentColor: true,
                    customDomain: true
                }
            });
        }, 3600); // 1 hour cache

        if (!branding) {
            return NextResponse.json({ error: "Merchant not found" }, { status: 404 });
        }

        return NextResponse.json(branding);

    } catch (error: any) {
        console.error("Branding GET Error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const merchantId = (session.user as any).merchantId;
        const body = await request.json();
        const { brandName, logoUrl, primaryColor, accentColor } = body;

        await prisma.merchant.update({
            where: { id: merchantId },
            data: {
                brandName,
                logoUrl,
                primaryColor,
                accentColor,
                updatedAt: new Date()
            }
        });

        // Invalidate Cache
        cache.delete(`merchant_branding:${merchantId}`);

        return NextResponse.json({ success: true });

    } catch (error: any) {
        console.error("Branding POST Error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
