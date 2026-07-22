import { NextRequest, NextResponse } from "next/server";

// Simple in-memory storage for demonstration. 
// In production, use Redis.
const rateLimitMap = new Map<string, { count: number; lastReset: number }>();

const LIMIT = 100; // requests
const WINDOW = 15 * 60 * 1000; // 15 minutes

export async function rateLimit(request: NextRequest) {
    const ip = request.headers.get("x-forwarded-for")?.split(',')[0] || "127.0.0.1";
    const now = Date.now();

    const record = rateLimitMap.get(ip) || { count: 0, lastReset: now };

    if (now - record.lastReset > WINDOW) {
        record.count = 1;
        record.lastReset = now;
    } else {
        record.count++;
    }

    rateLimitMap.set(ip, record);

    if (record.count > LIMIT) {
        return {
            success: false,
            response: NextResponse.json({
                error: "Too many requests. Please try again later."
            }, {
                status: 429,
                headers: {
                    "X-RateLimit-Limit": LIMIT.toString(),
                    "X-RateLimit-Remaining": "0",
                    "X-RateLimit-Reset": (record.lastReset + WINDOW).toString()
                }
            })
        };
    }

    return {
        success: true,
        remaining: LIMIT - record.count
    };
}
