export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !session.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const merchantId = (session.user as any).merchantId;
        if (!merchantId) {
            return NextResponse.json({ error: "Merchant ID not found in session" }, { status: 400 });
        }

        const [blocklist, rules] = await Promise.all([
            (prisma as any).blocklist.findMany({
                where: { merchantId },
                orderBy: { createdAt: "desc" }
            }),
            (prisma as any).fraudRule.findMany({
                where: { merchantId },
                orderBy: { createdAt: "desc" }
            })
        ]);

        return NextResponse.json({ blocklist, rules });
    } catch (error: any) {
        console.error("Fraud API GET Error:", error.message);
        return NextResponse.json({ error: error.message }, { status: 500 });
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
            return NextResponse.json({ error: "Merchant ID missing" }, { status: 400 });
        }

        const body = await request.json();
        const { type, value, reason } = body;

        if (!type || !value) {
            return NextResponse.json({ error: "Type and value are required" }, { status: 400 });
        }

        const entry = await (prisma as any).blocklist.create({
            data: {
                merchantId,
                type: type.toUpperCase(),
                value,
                reason: reason || "No reason provided"
            }
        });

        return NextResponse.json(entry, { status: 201 });
    } catch (error: any) {
        console.error("Fraud API POST Error:", error.message);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !session.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");

        if (!id) {
            return NextResponse.json({ error: "ID required" }, { status: 400 });
        }

        await (prisma as any).blocklist.delete({
            where: { id }
        });

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error("Fraud API DELETE Error:", error.message);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
