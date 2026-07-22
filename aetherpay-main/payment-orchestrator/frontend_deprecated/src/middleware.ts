import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Security Headers
const securityHeaders = {
    "X-DNS-Prefetch-Control": "on",
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
    "X-XSS-Protection": "1; mode=block",
    "X-Frame-Options": "SAMEORIGIN",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "origin-when-cross-origin",
    "Content-Security-Policy": "default-src 'self' 'unsafe-inline' 'unsafe-eval' https:; img-src 'self' https: data: blob:;",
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
