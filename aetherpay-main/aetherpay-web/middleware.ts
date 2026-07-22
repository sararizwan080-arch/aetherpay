import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

// Security Headers
const securityHeaders = {
    "X-DNS-Prefetch-Control": "on",
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
    "X-XSS-Protection": "1; mode=block",
    "X-Frame-Options": "SAMEORIGIN",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
};

const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET || "aetherpay-production-secret-key-32-chars-min";

export async function middleware(req: NextRequest) {
    try {
        const hostname = req.headers.get('host') || '';
        const cleanHostname = hostname.split(':')[0];

        // 1. Global Domain Redirect (aetherpay.co -> www.aetherpay.co)
        if (cleanHostname === 'aetherpay.co') {
            const url = req.nextUrl.clone();
            url.hostname = 'www.aetherpay.co';
            url.protocol = 'https';
            return NextResponse.redirect(url);
        }

        const pathname = req.nextUrl.pathname;

        // 2. Auth protection for /dashboard and /admin routes using Edge-compatible getToken
        if (pathname.startsWith('/dashboard') || pathname.startsWith('/admin')) {
            const token = await getToken({ req, secret });
            if (!token) {
                const signInUrl = new URL('/auth/signin', req.url);
                signInUrl.searchParams.set('callbackUrl', pathname);
                return NextResponse.redirect(signInUrl);
            }
        }

        // 3. Add Security Headers & Correlation ID
        const response = NextResponse.next();
        Object.entries(securityHeaders).forEach(([key, value]) => {
            response.headers.set(key, value);
        });

        return response;
    } catch (err) {
        console.error("[Middleware] Fallback caught error:", err);
        return NextResponse.next();
    }
}

export const config = {
    matcher: [
        '/((?!api|_next/static|_next/image|favicon.ico).*)',
    ],
};
