/**
 * AetherPay BIN Intelligence
 * Identifies card brands and issuer characteristics from the first few digits.
 */

export type CardBrand = "VISA" | "MASTERCARD" | "AMEX" | "DISCOVER" | "DINERS" | "JCB" | "UNKNOWN";

export interface BinInfo {
    brand: CardBrand;
    isPrepaid?: boolean;
    isDebit?: boolean;
    issuer?: string;
    country?: string;
}

/**
 * Identify card brand based on the first few digits (BIN/IIN)
 */
export function identifyCardBrand(cardNumber: string): CardBrand {
    const cleanNumber = cardNumber.replace(/\D/g, "");

    if (/^4/.test(cleanNumber)) return "VISA";
    if (/^5[1-5]/.test(cleanNumber) || /^222[1-9]|22[3-9]|2[3-6]|27[0-1]|2720/.test(cleanNumber)) return "MASTERCARD";
    if (/^3[47]/.test(cleanNumber)) return "AMEX";
    if (/^6(?:011|5)/.test(cleanNumber)) return "DISCOVER";
    if (/^3(?:0[0-5]|[68])/.test(cleanNumber)) return "DINERS";
    if (/^(?:2131|1800|35)/.test(cleanNumber)) return "JCB";

    return "UNKNOWN";
}

/**
 * Placeholder for Advanced BIN Lookup
 * In a production moonshot, this would call a local high-performance BIN database
 * or a specialized service like MaxMind/Netcetera.
 */
export async function getAdvancedBinInfo(bin: string): Promise<BinInfo> {
    const brand = identifyCardBrand(bin);

    // Mocking advanced characteristics for now
    // In Stage 3, we would have a local SQLite/Redis BIN DB
    return {
        brand,
        country: "EU", // Defaulting for demo
        isDebit: bin.startsWith("4"), // Simplistic mock
        issuer: "Mock Issuer Bank"
    };
}
