import crypto from "crypto";

/**
 * AetherPay Key Types
 * PK: Publishable Key (Client-side, safe to expose)
 * SK: Secret Key (Server-side, NEVER expose)
 */
export type KeyType = "PK" | "SK";

export interface GeneratedKey {
    rawKey: string;     // The key shown ONCE to the user
    keyHash: string;    // The SHA-256 hash stored in DB
    prefix: string;     // First few chars for identification (e.g. gpay_sk_live_...)
}

/**
 * Generates a high-entropy API key with the AetherPay prefix system.
 */
export function generateApiKey(type: KeyType, environment: "live" | "test" = "live"): GeneratedKey {
    const randomBytes = crypto.randomBytes(24).toString("hex");
    const prefix = type === "PK"
        ? `gpay_${environment}_pk_`
        : `gpay_${environment}_sk_`;

    const rawKey = `${prefix}${randomBytes}`;

    // We hash the entire string for verification
    const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");

    // We store the prefix separately for UI display (e.g. gpay_sk_live_****)
    return {
        rawKey,
        keyHash,
        prefix: `${prefix}${randomBytes.substring(0, 4)}`
    };
}

/**
 * Verifies a raw key against a stored hash.
 */
export function verifyApiKey(rawKey: string, storedHash: string): boolean {
    const hash = crypto.createHash("sha256").update(rawKey).digest("hex");
    return hash === storedHash;
}
