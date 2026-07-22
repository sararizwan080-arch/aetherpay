import { NextRequest, NextResponse } from "next/server";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// Create a new Query client
const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL || 'https://mock-url.upstash.io',
    token: process.env.UPSTASH_REDIS_REST_TOKEN || 'mock-token',
});

// Create a new Ratelimit instance
const ratelimit = new Ratelimit({
    redis: redis,
    limiter: Ratelimit.slidingWindow(100, "15 m"), // 100 requests per 15 minutes
    analytics: true,
    prefix: "@upstash/ratelimit",
});

export async function rateLimit(request: NextRequest) {
    // If no Redis creds, fail open (allow request) but log warning
    // In a real production setup, you might want to block or use a local fallback,
    // but failing open prevents downtime if config is missing.
    if (!process.env.UPSTASH_REDIS_REST_URL) {
        if (process.env.NODE_ENV === 'production') {
            console.warn("⚠️ Rate Limiting disabled: Missing UPSTASH_REDIS_REST_URL");
        }
        return { success: true, remaining: 100 };
    }

    const ip = request.headers.get("x-forwarded-for")?.split(',')[0] || "127.0.0.1";

    const { success, limit, reset, remaining } = await ratelimit.limit(ip);

    if (!success) {
        return {
            success: false,
            response: NextResponse.json({
                error: "Too many requests. Please try again later.",
            }, {
                status: 429,
                headers: {
                    "X-RateLimit-Limit": limit.toString(),
                    "X-RateLimit-Remaining": remaining.toString(),
                    "X-RateLimit-Reset": reset.toString(),
                }
            })
        };
    }

    return { success: true, remaining };
}
