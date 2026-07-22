import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { AIEngine } from "@/lib/ai-engine";

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const { query } = await req.json();
        const merchantId = (session.user as any).id;

        const response = await AIEngine.processQuery(merchantId, query);
        return NextResponse.json(response);
    } catch (err) {
        console.error("AI API Error:", err);
        return NextResponse.json({ error: "Intelligence Engine Timeout" }, { status: 500 });
    }
}
