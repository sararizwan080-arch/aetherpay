import crypto from "crypto";

export class SecurityPerimeter {
    private static rateLimits: Map<string, { count: number, resetAt: number }> = new Map();

    /**
     * Enforces a multi-layered rate limit (Per-IP, Per-Key).
     */
    static checkRateLimit(id: string, limit: number = 100, windowMs: number = 60000): boolean {
        const now = Date.now();
        const state = this.rateLimits.get(id) || { count: 0, resetAt: now + windowMs };

        if (now > state.resetAt) {
            state.count = 1;
            state.resetAt = now + windowMs;
        } else {
            state.count++;
        }

        this.rateLimits.set(id, state);
        return state.count <= limit;
    }

    /**
     * Generates an HMAC-SHA256 signature for outbound webhooks.
     */
    static signPayload(payload: any, secret: string): string {
        const body = typeof payload === 'string' ? payload : JSON.stringify(payload);
        return crypto
            .createHmac("sha256", secret)
            .update(body)
            .digest("hex");
    }

    /**
     * Verifies an inbound webhook signature.
     */
    static verifySignature(payload: any, signature: string, secret: string): boolean {
        const expected = this.signPayload(payload, secret);
        return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
    }
}
