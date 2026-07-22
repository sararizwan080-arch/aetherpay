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

// Auth middleware configuration
const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET || "aetherpay-production-secret-key-32-chars-min";

const authMiddleware = withAuth(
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
        secret,
        callbacks: {
            authorized: ({ token }) => !!token,
        },
    }
);

export default async function middleware(req: NextRequest) {
    try {
        const hostname = req.headers.get('host') || '';
        const cleanHostname = hostname.split(':')[0]; // Remove port if present

        // 1. Global Domain Redirect (aetherpay.co -> www.aetherpay.co)
        if (cleanHostname === 'aetherpay.co') {
            const url = req.nextUrl.clone();
            url.hostname = 'www.aetherpay.co';
            url.protocol = 'https';
            return NextResponse.redirect(url);
        }

        // 2. Auth & Security Headers (only for dashboard and admin routes)
        if (req.nextUrl.pathname.startsWith('/dashboard') || req.nextUrl.pathname.startsWith('/admin')) {
            return (authMiddleware as any)(req);
        }

        // 3. Default for other routes
        return NextResponse.next();
    } catch (err) {
        console.error("[Middleware] Execution error:", err);
        return NextResponse.next();
    }
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - api (API routes)
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         */
        '/((?!api|_next/static|_next/image|favicon.ico).*)',
    ],
};
