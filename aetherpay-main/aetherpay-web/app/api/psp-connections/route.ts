export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { merchant: { select: { apiKeys: { take: 1 } } } }
        });

        const apiKey = user?.merchant?.apiKeys[0]?.keyHash; // Mock auth again

        return NextResponse.json({
            warning: "Connection management moved to Backend. Please verify credentials via Dashboard.",
            connections: []
        });

    } catch (error: any) {
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        // In a real scenario, we'd act-as the merchant using an internal admin token
        // For now, we block this insecure frontend path.

        return NextResponse.json({
            error: "Security Upgrade: Credential storage must be performed via the Backend API directly using your Secret Key.",
            backend_endpoint: "POST /api/connections"
        }, { status: 426 });

    } catch (error: any) {
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest) {
    return NextResponse.json({ error: "Use Backend API" }, { status: 426 });
}

