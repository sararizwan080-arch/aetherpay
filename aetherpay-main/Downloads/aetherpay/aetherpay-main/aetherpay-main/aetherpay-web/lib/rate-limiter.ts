import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

interface RateLimitEntry {
    count: number;
    resetTime: number;
}

// In-memory rate limiter (in production, use Redis)
const rateLimits = new Map<string, RateLimitEntry>();

const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 100; // 100 requests per minute

export function rateLimit(identifier: string): { allowed: boolean; remaining: number; resetIn: number } {
    const now = Date.now();
    const entry = rateLimits.get(identifier);

    if (!entry || now > entry.resetTime) {
        // New window
        rateLimits.set(identifier, {
            count: 1,
            resetTime: now + RATE_LIMIT_WINDOW,
        });
        return { allowed: true, remaining: MAX_REQUESTS_PER_WINDOW - 1, resetIn: RATE_LIMIT_WINDOW };
    }

    if (entry.count >= MAX_REQUESTS_PER_WINDOW) {
        return { allowed: false, remaining: 0, resetIn: entry.resetTime - now };
    }

    entry.count++;
    return { allowed: true, remaining: MAX_REQUESTS_PER_WINDOW - entry.count, resetIn: entry.resetTime - now };
}

export function getRateLimitHeaders(remaining: number, resetIn: number): Headers {
    const headers = new Headers();
    headers.set("X-RateLimit-Limit", String(MAX_REQUESTS_PER_WINDOW));
    headers.set("X-RateLimit-Remaining", String(remaining));
    headers.set("X-RateLimit-Reset", String(Math.ceil(resetIn / 1000)));
    return headers;
}

export async function withRateLimit(
    request: NextRequest,
    handler: () => Promise<NextResponse>
): Promise<NextResponse> {
    // Get identifier from API key or session
    const apiKey = request.headers.get("X-AETHER-API-KEY");
    const session = await getServerSession(authOptions);

    const identifier = apiKey || session?.user?.email || request.headers.get("x-forwarded-for") || "anonymous";
    const { allowed, remaining, resetIn } = rateLimit(identifier);

    if (!allowed) {
        return new NextResponse(
            JSON.stringify({
                error: "Rate limit exceeded",
                code: "rate_limit_exceeded",
                retryAfter: Math.ceil(resetIn / 1000),
            }),
            {
                status: 429,
                headers: {
                    "Content-Type": "application/json",
                    "Retry-After": String(Math.ceil(resetIn / 1000)),
                    ...Object.fromEntries(getRateLimitHeaders(remaining, resetIn)),
                },
            }
        );
    }

    const response = await handler();

    // Add rate limit headers to successful response
    const headers = getRateLimitHeaders(remaining, resetIn);
    headers.forEach((value, key) => response.headers.set(key, value));

    return response;
}

// Rate limit tiers for different API key types
export const RATE_LIMIT_TIERS = {
    FREE: { requestsPerMinute: 60, burstLimit: 10 },
    STARTER: { requestsPerMinute: 300, burstLimit: 50 },
    GROWTH: { requestsPerMinute: 1000, burstLimit: 100 },
    ENTERPRISE: { requestsPerMinute: 10000, burstLimit: 1000 },
} as const;

export type RateLimitTier = keyof typeof RATE_LIMIT_TIERS;
