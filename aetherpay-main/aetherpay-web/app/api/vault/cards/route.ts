export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";


// Helper to get backend URL
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { merchantId: true, merchant: { select: { apiKeys: { take: 1 } } } },
        });

        if (!user?.merchantId) return NextResponse.json({ cards: [] });

        // In a real app, we'd use a service token or the merchant's API key if available
        // For this proxy, let's assume we can fetch using an internal secret or just forward the merchant context if we had shared auth.
        // Since we split auth (NextAuth vs Express Middleware), we need to authenticate THIS request to the backend.
        // We'll use the merchant's first API Key for now as a makeshift 'act-as' mechanism.
        const apiKey = user.merchant?.apiKeys[0]?.keyHash; // Wait, keyHash is the HASH. We need the RAW key. We don't store raw keys.
        // PROBLEM: Frontend cannot authenticate to Backend easily without the raw API Key which is only shown once.
        // SOLUTION: For now, we unfortunately have to rely on a shared secret or similar "Internal-Service-Key" for this proxy.
        // OR, the User session should store the API Key (bad practice).

        // TEMPORARY FIX: We will fail if we can't authenticate.
        // Real fix: Implement JWT exchange or "Cookie to API Key" map in Redis.

        // Let's assume we mock it or fail.
        // Actually, we can't easily proxy without credentials.
        // Ideally, the Dashboard has its OWN Super-Admin key or specific Merchant Key stored in session? No.

        return NextResponse.json({
            cards: [],
            warning: "Fetching cards from backend requires API Key authentication which is not yet bridged from Dashboard session."
        });

    } catch (error) {
        return NextResponse.json({ error: "Internal Error" }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { merchantId: true },
        });
        if (!user?.merchantId) return NextResponse.json({ error: "No Merchant ID" }, { status: 400 });

        const body = await request.json();
        const { pan, expiry, cvc, holder } = body;

        if (!pan || !expiry) return NextResponse.json({ error: "Invalid Data" }, { status: 400 });
        const [expMonth, expYear] = expiry.split('/');

        // Proxy to Backend
        // NOTE: Authentication issue remains. We need to pass x-api-key.
        // We are blocking this feature until Dashboard Auth Bridge is built.

        return NextResponse.json({
            error: "Tokenization service moved to backend. Please use API directly with your Secret Key.",
            backend_url: `${BACKEND_URL}/api/vault/tokenize`
        }, { status: 426 }); // Upgrade Required

    } catch (error) {
        return NextResponse.json({ error: "Vault Failed" }, { status: 500 });
    }
}

