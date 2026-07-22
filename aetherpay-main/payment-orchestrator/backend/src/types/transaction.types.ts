/**
 * Transaction State Machine Types
 * 
 * Strict typing for transaction lifecycle with state transitions.
 * 
 * @version 1.0.0
 */

import { Transaction, Prisma } from '@repo/database';

// ============================================================================
// TRANSACTION STATUS
// ============================================================================

/** All possible transaction statuses */
export type TransactionStatus =
    | 'PENDING'
    | 'PROCESSING'
    | 'COMPLETED'
    | 'FAILED'
    | 'REFUNDED'
    | 'PARTIALLY_REFUNDED'
    | 'DISPUTED'
    | 'CANCELLED';

/** Valid state transitions */
export const VALID_TRANSITIONS: Record<TransactionStatus, TransactionStatus[]> = {
    PENDING: ['PROCESSING', 'FAILED', 'CANCELLED'],
    PROCESSING: ['COMPLETED', 'FAILED'],
    COMPLETED: ['REFUNDED', 'PARTIALLY_REFUNDED', 'DISPUTED'],
    FAILED: [], // Terminal state
    REFUNDED: [], // Terminal state
    PARTIALLY_REFUNDED: ['REFUNDED', 'DISPUTED'],
    DISPUTED: ['COMPLETED', 'REFUNDED'], // Can be resolved
    CANCELLED: [], // Terminal state
};

// ============================================================================
// PAYMENT METHOD TYPES
// ============================================================================

export type PaymentMethodType =
    | 'card'
    | 'bank_transfer'
    | 'wallet'
    | 'bnpl'
    | 'crypto';

export type CardBrand =
    | 'visa'
    | 'mastercard'
    | 'amex'
    | 'discover'
    | 'diners'
    | 'jcb'
    | 'unionpay';

export type WalletType =
    | 'apple_pay'
    | 'google_pay'
    | 'paypal'
    | 'alipay'
    | 'wechat_pay';

export type BNPLProvider =
    | 'klarna'
    | 'affirm'
    | 'afterpay'
    | 'clearpay';

// ============================================================================
// TRANSACTION METADATA
// ============================================================================

/** Strongly-typed transaction metadata */
export interface TransactionMetadata {
    // Pricing information
    pricing?: {
        originalAmount: number;
        surcharge: number;
        strategy: 'SURCHARGE' | 'STANDARD';
    };

    // Card information
    card?: {
        last4: string;
        brand: CardBrand;
        expMonth: number;
        expYear: number;
        fingerprint?: string;
        funding?: 'credit' | 'debit' | 'prepaid' | 'unknown';
        issuerCountry?: string;
    };

    // Token information
    token?: string;
    networkToken?: {
        id: string;
        cryptogram?: string;
        eci?: string;
    };

    // 3DS information
    threeds?: {
        version: '1.0' | '2.1' | '2.2';
        status: 'Y' | 'N' | 'A' | 'U' | 'C' | 'R';
        eci?: string;
        cavv?: string;
        dsTransId?: string;
        acsTransId?: string;
        exemptionApplied?: string;
    };

    // Customer information
    customer?: {
        email?: string;
        ip?: string;
        country?: string;
        deviceFingerprint?: string;
    };

    // Routing information
    routing?: {
        log: string[];
        selectedPsp: string;
        fallbacksAttempted: number;
        routingScore?: number;
    };

    // Error information
    error?: {
        code?: string;
        message: string;
        declineCode?: string;
        pspResponse?: string;
    };

    // Fraud screening
    fraud?: {
        score: number;
        riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
        signals: string[];
        action: 'ALLOW' | 'REVIEW' | 'CHALLENGE' | 'BLOCK';
    };

    // Custom merchant data
    custom?: Record<string, unknown>;
}

// ============================================================================
// PAYMENT REQUEST
// ============================================================================

/** Strongly-typed payment request */
export interface PaymentRequest {
    merchantId: string;
    amount: number;
    currency: string;
    paymentMethod: PaymentMethodType;

    // Optional identifiers
    orderId?: string;
    idempotencyKey?: string;

    // Card payment specific
    cardDetails?: {
        number: string;
        expMonth: string;
        expYear: string;
        cvc: string;
        cardholderName?: string;
    };

    // Token payment
    token?: string;
    savedCardId?: string;

    // Customer info
    customerEmail?: string;
    customerIP?: string;
    billingAddress?: Address;
    shippingAddress?: Address;

    // Processing options
    capture?: boolean;
    saveCard?: boolean;

    // Metadata
    metadata?: Record<string, string>;
}

/** Address type */
export interface Address {
    line1: string;
    line2?: string;
    city: string;
    state?: string;
    postalCode: string;
    country: string;
}

// ============================================================================
// PAYMENT RESULT
// ============================================================================

/** Strongly-typed PSP execution result */
export interface PSPExecutionResult {
    success: boolean;
    status: TransactionStatus;
    pspReference?: string;

    // Error details
    error?: {
        code: string;
        message: string;
        declineCode?: string;
        retryable: boolean;
    };

    // 3DS required
    requires3DS?: {
        url: string;
        method: 'GET' | 'POST';
        params?: Record<string, string>;
    };

    // Additional action required
    requiresAction?: {
        type: 'redirect' | 'otp' | 'biometric';
        url?: string;
        data?: Record<string, unknown>;
    };

    // Card details (for saving)
    cardDetails?: {
        last4: string;
        brand: CardBrand;
        expMonth: number;
        expYear: number;
        fingerprint: string;
    };

    // Raw PSP response for debugging
    rawResponse?: unknown;
}

// ============================================================================
// TRANSACTION FOR PSP
// ============================================================================

/** Transaction data passed to PSP execution layer */
export interface TransactionForPSP {
    id: string;
    merchantId: string;
    amount: Prisma.Decimal;
    currency: string;
    orderId: string | null;
    metadata: TransactionMetadata | null;
    createdAt: Date;

    // Payment details
    paymentMethod: PaymentMethodType;
    cardToken?: string;

    // Customer
    customerEmail?: string;
    customerIP?: string;
    billingCountry?: string;
}

// ============================================================================
// STATE MACHINE HELPERS
// ============================================================================

/** Check if a state transition is valid */
export function isValidTransition(
    from: TransactionStatus,
    to: TransactionStatus
): boolean {
    return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

/** Get allowed next states */
export function getAllowedNextStates(
    current: TransactionStatus
): TransactionStatus[] {
    return VALID_TRANSITIONS[current] ?? [];
}

/** Check if status is terminal */
export function isTerminalState(status: TransactionStatus): boolean {
    return VALID_TRANSITIONS[status]?.length === 0;
}
