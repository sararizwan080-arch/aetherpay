export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

export async function POST(request: NextRequest) {
    try {
        const authHeader = request.headers.get("Authorization");
        if (!authHeader) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        // Extract API Key from 'Bearer <key>' or just '<key>'
        // The backend expects 'x-api-key' header usually.
        // If the client sends Bearer, we need to strip it if our backend expects raw key.
        // backend/src/middleware/authMiddleware.ts expects `x-api-key`.

        let apiKey = authHeader;
        if (apiKey.startsWith("Bearer ")) {
            apiKey = apiKey.split(" ")[1];
        }

        const body = await request.json();

        // Proxy to backend
        const response = await fetch(`${BACKEND_URL}/api/vault/tokenize`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey
            },
            body: JSON.stringify(body)
        });

        const data = await response.json();

        if (!response.ok) {
            return NextResponse.json(data, { status: response.status });
        }

        // Map backend response format to legacy v1 format if needed
        // Backend returns: { token, brand, last4, bin, expires_at }
        // Frontend V1 expects: { success, payment_token, card: { ... } }

        return NextResponse.json({
            success: true,
            payment_token: data.token,
            card: {
                brand: data.brand,
                last4: data.last4,
                bin: data.bin,
                expires_at: data.expires_at
            }
        });

    } catch (error: any) {
        console.error("Tokenization Proxy Error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

