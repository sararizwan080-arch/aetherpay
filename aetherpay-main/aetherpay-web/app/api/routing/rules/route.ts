export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { routingRuleService } from "@/services/routingRule.service";

// GET /api/routing/rules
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
            // Fallback for demo users without a merchant ID? 
            // Better to return empty or error.
            return NextResponse.json({ rules: [] });
        }

        const rules = await routingRuleService.getByMerchant(user.merchantId);
        return NextResponse.json(rules);
    } catch (error: any) {
        console.error("Fetch rules error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

// POST /api/routing/rules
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

        const body = await request.json();
        const { name, description, priority, conditions, actions } = body;

        const rule = await routingRuleService.create({
            merchantId: user.merchantId,
            name,
            description,
            priority,
            conditions,
            actions
        });

        return NextResponse.json(rule, { status: 201 });
    } catch (error: any) {
        console.error("Create rule error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
