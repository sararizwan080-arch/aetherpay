import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

const AI_KNOWLEDGE = [
    {
        keywords: ["token", "tokenization", "network token"],
        response: "AetherPay uses Granular Network Tokenization. You can switch between PAN and Network Tokens using the slider in the Global Configurations tab. Network Tokens usually provide 2-5% higher authorization rates."
    },
    {
        keywords: ["routing", "smart routing", "rules"],
        response: "Our Smart Routing engine allows you to define rules based on amount, currency, or country. Higher priority rules execute first. You can also set experiments to split traffic between different PSPs."
    },
    {
        keywords: ["reconciliation", "fee", "conflict"],
        response: "The Fee Inspector compares your contract rates with the actual fees charged by PSPs. If a discrepancy is found, it will be highlighted in red in the Reconciliation dashboard."
    },
    {
        keywords: ["api", "keys", "webhook"],
        response: "You can manage your API keys and Webhook endpoints in the 'Developers' tab. We support HMAC-SHA256 signatures for all outgoing webhooks to ensure security."
    },
    {
        keywords: ["help", "support", "who are you"],
        response: "I am the AetherPay AI Assistant. I'm trained on our documentation and codebase to help you optimize your payment orchestration. How can I help you today?"
    }
];

export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !session.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { message } = await request.json();
        const query = message.toLowerCase();

        // Simple keyword matching for the mock AI
        let answer = "I'm not sure about that specific topic yet, but I can help you with Tokenization, Smart Routing, Reconciliation, or API integrations. Our documentation is also available in the Developers tab.";

        for (const item of AI_KNOWLEDGE) {
            if (item.keywords.some(k => query.includes(k))) {
                answer = item.response;
                break;
            }
        }

        // Simulate AI thinking time
        await new Promise(resolve => setTimeout(resolve, 800));

        return NextResponse.json({
            answer,
            timestamp: new Date().toISOString()
        });
    } catch (error: any) {
        return NextResponse.json({ error: "AI Service interrupted" }, { status: 500 });
    }
}
