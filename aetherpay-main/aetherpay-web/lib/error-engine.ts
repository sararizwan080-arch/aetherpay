/**
 * AetherPay Unified Error Engine
 * Normalizes vendor-specific error codes into standardized AetherPay codes.
 */

export enum AetherPayErrorCode {
    // Authentication & Authorization
    GP_AUTH_UNAUTHORIZED = "GP_AUTH_UNAUTHORIZED",
    GP_AUTH_FORBIDDEN = "GP_AUTH_FORBIDDEN",

    // Payment Failures
    GP_DECLINED_GENERIC = "GP_DECLINED_GENERIC",
    GP_DECLINED_INSUFFICIENT_FUNDS = "GP_DECLINED_INSUFFICIENT_FUNDS",
    GP_DECLINED_EXPIRED_CARD = "GP_DECLINED_EXPIRED_CARD",
    GP_DECLINED_INVALID_CVC = "GP_DECLINED_INVALID_CVC",
    GP_DECLINED_FRAUD_SUSPECTED = "GP_DECLINED_FRAUD_SUSPECTED",

    // Validation Errors
    GP_VAL_INVALID_AMOUNT = "GP_VAL_INVALID_AMOUNT",
    GP_VAL_INVALID_CURRENCY = "GP_VAL_INVALID_CURRENCY",
    GP_VAL_INVALID_PAYMENT_METHOD = "GP_VAL_INVALID_PAYMENT_METHOD",
    GP_VAL_INVALID_CARD = "GP_VAL_INVALID_CARD",
    GP_VAL_TOKEN_ERROR = "GP_VAL_TOKEN_ERROR",

    // System Errors
    GP_SYS_INTERNAL_ERROR = "GP_SYS_INTERNAL_ERROR",
    GP_SYS_GATEWAY_TIMEOUT = "GP_SYS_GATEWAY_TIMEOUT",
    GP_SYS_RATE_LIMITED = "GP_SYS_RATE_LIMITED",
    GP_CFG_MISSING_PSP = "GP_CFG_MISSING_PSP", // No active PSP found

    // Routing & Compliance
    GP_TX_BLOCKED = "GP_TX_BLOCKED" // Blocked by routing rules
}

export interface AetherPayErrorResponse {
    success: false;
    error: {
        code: AetherPayErrorCode;
        message: string;
        vendor_message?: string;
        request_id?: string;
        shouldRetry: boolean;
    }
}

/**
 * Standardizes incoming errors into the Unified AetherPay Format
 */
export function normalizeError(vendor: string, error: any): AetherPayErrorResponse {
    let code = AetherPayErrorCode.GP_DECLINED_GENERIC;
    let message = "Your transaction was declined.";
    const vendor_message = error.message || String(error);

    // Basic Mapping Logic
    if (vendor === "STRIPE") {
        if (error.code === "insufficient_funds") {
            code = AetherPayErrorCode.GP_DECLINED_INSUFFICIENT_FUNDS;
            message = "The card has insufficient funds.";
        } else if (error.code === "expired_card") {
            code = AetherPayErrorCode.GP_DECLINED_EXPIRED_CARD;
            message = "The card has expired.";
        } else if (error.code === "gateway_timeout") {
            code = AetherPayErrorCode.GP_SYS_GATEWAY_TIMEOUT;
            message = "Connectivity issue with the gateway.";
        }
    }

    // Determine if we should attempt a fallback cascade
    const nonRetriables = [
        AetherPayErrorCode.GP_DECLINED_INSUFFICIENT_FUNDS,
        AetherPayErrorCode.GP_DECLINED_EXPIRED_CARD,
        AetherPayErrorCode.GP_DECLINED_INVALID_CVC,
        AetherPayErrorCode.GP_TX_BLOCKED,
        AetherPayErrorCode.GP_VAL_INVALID_AMOUNT
    ];

    const shouldRetry = !nonRetriables.includes(code);

    return {
        success: false,
        error: {
            code,
            message,
            vendor_message,
            shouldRetry
        }
    };
}
