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

        const rules = await prisma.routingRule.findMany({
            where: { merchantId: merchantId },
            orderBy: { priority: "desc" },
        });

        return NextResponse.json(rules);
    } catch (error: any) {
        console.error("Fetch rules error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !session.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const merchantId = (session.user as any).merchantId;

        if (!merchantId) {
            return NextResponse.json({ error: "Merchant not found" }, { status: 404 });
        }

        const body = await request.json();
        const { name, conditions, targetPspId, action, priority } = body;

        const ruleAction = action === "ROUTE_TO_PSP" || !action
            ? [{ type: 'route', pspConnectionId: targetPspId }]
            : [{ type: action }];

        const rule = await prisma.routingRule.create({
            data: {
                merchantId: merchantId,
                name,
                conditions: conditions || {},
                actions: ruleAction,
                priority: priority || 0,
            },
        });

        return NextResponse.json(rule, { status: 201 });
    } catch (error: any) {
        console.error("Create rule error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
