import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Security Headers
// 🛡️ Hardened security headers for production
const securityHeaders = {
    "X-DNS-Prefetch-Control": "on",
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
    "X-XSS-Protection": "1; mode=block",
    "X-Frame-Options": "SAMEORIGIN",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    // CSP: Removed 'unsafe-eval' which defeats XSS protection
    // 'unsafe-inline' is kept temporarily for Next.js inline styles - should be replaced with nonce in production
    "Content-Security-Policy": [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline'", // TODO: Replace with nonce for production
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' https: data: blob:",
        "font-src 'self' https: data:",
        "connect-src 'self' https:",
        "frame-ancestors 'self'",
        "base-uri 'self'",
        "form-action 'self'"
    ].join("; "),
};

export default withAuth(
    function middleware(req: NextRequest) {
        // 1. Add Correlation ID
        const requestHeaders = new Headers(req.headers);
        const correlationId = crypto.randomUUID();
        requestHeaders.set("X-Correlation-ID", correlationId);

        // 2. Clone the response
        const response = NextResponse.next({
            request: {
                headers: requestHeaders,
            },
        });

        // 3. Add Security Headers
        Object.entries(securityHeaders).forEach(([key, value]) => {
            response.headers.set(key, value);
        });

        // 4. Add Tracing Headers
        response.headers.set("X-Correlation-ID", correlationId);

        return response;
    },
    {
        callbacks: {
            authorized: ({ token }) => !!token,
        },
    }
);

export const config = {
    matcher: ["/dashboard/:path*"],
};
