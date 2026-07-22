export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from 'crypto';
import { rateLimit } from "@/lib/rate-limit";
import axios from "axios";

export async function POST(request: NextRequest) {
    try {
        // 0. Rate Limiting
        const limiter = await rateLimit(request);
        if (!limiter.success) return limiter.response;

        // 1. Authenticate Request
        let merchantId = null;
        const authHeader = request.headers.get("Authorization");

        if (authHeader?.startsWith("Bearer ")) {
            const rawKey = authHeader.substring(7);

            // Hash the incoming key for lookup
            const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");

            // Look up the key in the database
            const keyRecord = await prisma.apiKey.findFirst({
                where: { keyHash },
                select: { id: true, merchantId: true, environment: true }
            });

            if (keyRecord) {
                merchantId = keyRecord.merchantId;
                const keyEnv = keyRecord.environment || "live";
                // (request as any).keyEnv = keyEnv; // Commented out to reduce TS noise if unused, or keep cast if needed.

                // Async update last used
                prisma.apiKey.update({
                    where: { id: keyRecord.id },
                    data: { lastUsedAt: new Date() }
                }).catch((err: unknown) => console.error("Failed to update lastUsedAt:", err));
            }
        }

        const body = await request.json();
        const { amount, currency, customerEmail, paymentMethod, paymentToken, metadata } = body;
        const amt = parseFloat(amount || "0");

        // Fallback for demo: allow merchantId in body IF NO AUTH HEADER (Dashboard demo)
        if (!merchantId) merchantId = body.merchantId;

        if (!merchantId || !amount) {
            return NextResponse.json({ error: "Unauthorized: Invalid API Key or missing Merchant ID" }, { status: 401 });
        }

        // 2. Proxy to Backend Engine (Single Source of Truth)
        try {
            const backendUrl = process.env.BACKEND_API_URL || "http://localhost:3001";

            const response = await axios.post(`${backendUrl}/api/payments`, {
                amount: amt,
                currency: currency || "EUR",
                customerEmail,
                paymentMethod,
                paymentToken,
                cardData: body.cardData,
                metadata: metadata,
                idempotencyKey: body.idempotencyKey,
                merchantId: merchantId
            }, {
                headers: {
                    'Authorization': authHeader || `Bearer internal_dashboard_key`,
                    'X-Idempotency-Key': body.idempotencyKey || ''
                }
            });

            return NextResponse.json(response.data);

        } catch (err: any) {
            const errorData = err.response?.data || {};
            const status = err.response?.status || 500;

            console.error("Backend Proxy Failed:", errorData);

            return NextResponse.json({
                success: false,
                error: errorData.error || "Transaction processing failed",
                message: errorData.message || err.message,
                code: errorData.code || "backend_error"
            }, { status });
        }

    } catch (error: any) {
        console.error("API Route Error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
