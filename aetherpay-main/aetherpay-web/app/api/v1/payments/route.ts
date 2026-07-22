export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";

import { rateLimit } from "@/lib/rate-limit";
import { AetherPayErrorCode } from "@/lib/error-engine";
import axios from "axios";

export async function POST(request: NextRequest) {
    try {
        // 1. Rate Limiting
        const limiter = await rateLimit(request);
        if (!limiter.success) {
            return NextResponse.json({
                success: false,
                error: { code: AetherPayErrorCode.GP_SYS_RATE_LIMITED, message: "Rate limit exceeded." }
            }, { status: 429 });
        }

        // 2. Authentication (Passed through to backend)
        const authHeader = request.headers.get("Authorization");
        if (!authHeader?.startsWith("Bearer ")) {
            return NextResponse.json({
                success: false,
                error: { code: AetherPayErrorCode.GP_AUTH_UNAUTHORIZED, message: "Missing or invalid Authorization header." }
            }, { status: 401 });
        }


        // 3. Validation & Body Parsing
        const body = await request.json();
        const { amount, currency, customerEmail, cardData, metadata, paymentMethod = "CARD", paymentToken } = body;

        if (!amount || isNaN(amount) || amount <= 0) {
            return NextResponse.json({
                success: false,
                error: { code: AetherPayErrorCode.GP_VAL_INVALID_AMOUNT, message: "Invalid amount." }
            }, { status: 400 });
        }

        // 4. Detokenize if needed (Logic moved to backend TransactionService)


        const idempotencyKey = request.headers.get("Idempotency-Key");

        // 5. Proxy Orchestration to Backend Engine
        try {
            const backendUrl = process.env.BACKEND_API_URL || "http://localhost:3001";

            const response = await axios.post(`${backendUrl}/api/payments`, {
                amount: parseFloat(amount),
                currency: currency || "EUR",
                customerEmail,
                cardData: cardData,
                metadata,
                paymentMethod,
                idempotencyKey: idempotencyKey || undefined,
                paymentToken: paymentToken || body.payment_token
            }, {
                headers: {
                    'Authorization': authHeader || '',
                    'X-Idempotency-Key': idempotencyKey || ''
                }
            });

            return NextResponse.json(response.data);

        } catch (err: any) {
            const errorData = err.response?.data || {};
            const status = err.response?.status || 500;

            console.error("v1 Backend Proxy Failed:", errorData);

            return NextResponse.json({
                success: false,
                error: {
                    code: errorData.code || AetherPayErrorCode.GP_SYS_INTERNAL_ERROR,
                    message: errorData.error || "Transaction processing failed"
                }
            }, { status });
        }

    } catch (error: any) {
        console.error("v1 API Critical Error:", error);
        return NextResponse.json({
            success: false,
            error: { code: AetherPayErrorCode.GP_SYS_INTERNAL_ERROR, message: "Internal server error." }
        }, { status: 500 });
    }
}

