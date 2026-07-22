import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
    try {
        const response = NextResponse.next();
        response.headers.set("X-DNS-Prefetch-Control", "on");
        response.headers.set("X-XSS-Protection", "1; mode=block");
        response.headers.set("X-Frame-Options", "SAMEORIGIN");
        response.headers.set("X-Content-Type-Options", "nosniff");
        return response;
    } catch (e) {
        return NextResponse.next();
    }
}

export const config = {
    matcher: [
        '/dashboard/:path*',
        '/admin/:path*'
    ],
};
