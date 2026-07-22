export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

export async function POST(req: Request) {
    // This route uses "X-AetherPay-Key" which implies a Publishable Key (for frontend JS)
    // The backend `vault/tokenize` endpoint currently expects a Secret Key (`x-api-key`).
    // In a real system, we'd have a separate endpoint for Publishable Keys that CORS allows.
    // For now, if this is used by the client SDK, passing the Secret Key is dangerous.
    // Assuming this is a server-to-server endpoint used by plugins/partners.
    // We'll treat X-AetherPay-Key as an API Key.

    const apiKey = req.headers.get('X-AetherPay-Key');
    if (!apiKey) {
        return NextResponse.json({ error: "Missing AetherPay-Key" }, { status: 401 });
    }

    try {
        const body = await req.json();

        const response = await fetch(`${BACKEND_URL}/api/vault/tokenize`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey
            },
            body: JSON.stringify(body)
        });

        const data = await response.json();
        return NextResponse.json(data, { status: response.status });

    } catch (err: any) {
        console.error("Tokenization Proxy Error:", err);
        return NextResponse.json({ error: "Failed to tokenize" }, { status: 500 });
    }
}

