export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { KYCService } from "@/lib/kyc-service";

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !session.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const merchantId = (session.user as any).merchantId;

        const verification = await (prisma as any).kYCVerification.findUnique({
            where: { merchantId },
            include: { documents: true }
        });

        return NextResponse.json(verification || { status: "NOT_STARTED", level: 1 });
    } catch (error: any) {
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
        const body = await request.json();
        const { type, fileUrl, metadata } = body;

        const document = await KYCService.addDocument(merchantId, {
            type,
            fileUrl,
            metadata
        });

        return NextResponse.json(document, { status: 201 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
