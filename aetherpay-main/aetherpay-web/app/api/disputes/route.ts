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

        const disputes = await (prisma as any).dispute.findMany({
            where: { merchantId },
            include: {
                transaction: {
                    select: {
                        customerEmail: true,
                        cardBrand: true,
                        cardLast4: true
                    }
                },
                evidence: true
            },
            orderBy: { createdAt: "desc" }
        });

        return NextResponse.json(disputes);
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

        const body = await request.json();
        const { id, status } = body;

        const updatedDispute = await (prisma as any).dispute.update({
            where: { id },
            data: { status }
        });

        return NextResponse.json(updatedDispute);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
