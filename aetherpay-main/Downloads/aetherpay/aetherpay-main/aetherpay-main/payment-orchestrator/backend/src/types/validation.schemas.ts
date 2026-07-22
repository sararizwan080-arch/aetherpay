/**
 * Zod Validation Schemas
 * 
 * Runtime type validation for all API inputs.
 * Uses Zod for strict schema validation.
 * 
 * @version 1.0.0
 */

import { z } from 'zod';

// ============================================================================
// COMMON SCHEMAS
// ============================================================================

/** UUID v4 format */
export const uuidSchema = z.string().uuid();

/** ISO 4217 currency code */
export const currencySchema = z.string().length(3).toUpperCase();

/** Positive integer amount (in smallest currency unit) */
export const amountSchema = z.number().int().positive();

/** Email address */
export const emailSchema = z.string().email().max(255);

/** IP address (v4 or v6) */
export const ipAddressSchema = z.string().regex(
    /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$|^(?:[A-Fa-f0-9]{1,4}:){7}[A-Fa-f0-9]{1,4}$/,
    'Invalid IP address'
);

/** ISO 3166-1 alpha-2 country code */
export const countryCodeSchema = z.string().length(2).toUpperCase();

// ============================================================================
// ADDRESS SCHEMA
// ============================================================================

export const addressSchema = z.object({
    line1: z.string().min(1).max(255),
    line2: z.string().max(255).optional(),
    city: z.string().min(1).max(100),
    state: z.string().max(100).optional(),
    postalCode: z.string().min(1).max(20),
    country: countryCodeSchema,
});

export type AddressInput = z.infer<typeof addressSchema>;

// ============================================================================
// CARD SCHEMAS
// ============================================================================

/** Raw card number (for tokenization) */
export const cardNumberSchema = z.string()
    .regex(/^\d{13,19}$/, 'Invalid card number format')
    .refine((val) => luhnCheck(val), 'Invalid card number (Luhn check failed)');

/** Card expiry month (01-12) */
export const expMonthSchema = z.string()
    .regex(/^(0[1-9]|1[0-2])$/, 'Invalid expiry month');

/** Card expiry year (2 or 4 digits) */
export const expYearSchema = z.string()
    .regex(/^(\d{2}|\d{4})$/, 'Invalid expiry year')
    .transform((val) => val.length === 2 ? `20${val}` : val);

/** CVV/CVC (3-4 digits) */
export const cvcSchema = z.string()
    .regex(/^\d{3,4}$/, 'Invalid CVC');

/** Card last 4 digits */
export const last4Schema = z.string()
    .regex(/^\d{4}$/, 'Invalid last 4 digits');

/** Card brand */
export const cardBrandSchema = z.enum([
    'visa',
    'mastercard',
    'amex',
    'discover',
    'diners',
    'jcb',
    'unionpay',
]);

/** Full card details for tokenization */
export const cardDetailsSchema = z.object({
    number: cardNumberSchema,
    expMonth: expMonthSchema,
    expYear: expYearSchema,
    cvc: cvcSchema,
    cardholderName: z.string().min(1).max(255).optional(),
});

export type CardDetailsInput = z.infer<typeof cardDetailsSchema>;

// ============================================================================
// PAYMENT REQUEST SCHEMA
// ============================================================================

export const paymentMethodSchema = z.enum([
    'card',
    'bank_transfer',
    'wallet',
    'bnpl',
    'crypto',
]);

export const paymentRequestSchema = z.object({
    merchantId: uuidSchema,
    amount: amountSchema,
    currency: currencySchema,
    paymentMethod: paymentMethodSchema,

    // Identifiers
    orderId: z.string().max(255).optional(),
    idempotencyKey: z.string().max(255).optional(),

    // Card payment (required if paymentMethod is 'card' and no token)
    cardDetails: cardDetailsSchema.optional(),
    token: z.string().max(255).optional(),
    savedCardId: uuidSchema.optional(),

    // Customer info
    customerEmail: emailSchema.optional(),
    customerIP: ipAddressSchema.optional(),
    billingAddress: addressSchema.optional(),
    shippingAddress: addressSchema.optional(),

    // Processing options
    capture: z.boolean().default(true),
    saveCard: z.boolean().default(false),

    // Metadata
    metadata: z.record(z.string(), z.string().max(500)).optional(),
}).refine(
    (data) => {
        // If payment method is card, must have cardDetails, token, or savedCardId
        if (data.paymentMethod === 'card') {
            return data.cardDetails || data.token || data.savedCardId;
        }
        return true;
    },
    { message: 'Card payment requires cardDetails, token, or savedCardId' }
);

export type PaymentRequestInput = z.infer<typeof paymentRequestSchema>;

// ============================================================================
// REFUND REQUEST SCHEMA
// ============================================================================

export const refundRequestSchema = z.object({
    transactionId: uuidSchema,
    amount: amountSchema.optional(), // If not provided, full refund
    reason: z.enum([
        'duplicate',
        'fraudulent',
        'requested_by_customer',
        'product_not_received',
        'product_unacceptable',
        'other',
    ]).optional(),
    metadata: z.record(z.string(), z.string().max(500)).optional(),
});

export type RefundRequestInput = z.infer<typeof refundRequestSchema>;

// ============================================================================
// PAYOUT REQUEST SCHEMA
// ============================================================================

export const payoutMethodSchema = z.enum([
    'BANK_TRANSFER',
    'CARD',
    'WALLET',
]);

export const bankDetailsSchema = z.object({
    accountNumber: z.string().min(1).max(50),
    routingNumber: z.string().min(1).max(50).optional(),
    iban: z.string().min(15).max(34).optional(),
    swiftCode: z.string().min(8).max(11).optional(),
    bankName: z.string().max(255).optional(),
    accountHolderName: z.string().min(1).max(255),
    accountType: z.enum(['checking', 'savings']).optional(),
}).refine(
    (data) => data.accountNumber || data.iban,
    { message: 'Either accountNumber or IBAN is required' }
);

export const payoutRequestSchema = z.object({
    merchantId: uuidSchema,
    amount: amountSchema,
    currency: currencySchema,
    method: payoutMethodSchema,
    recipientId: uuidSchema,
    description: z.string().max(500).optional(),
    bankDetails: bankDetailsSchema.optional(),
    metadata: z.record(z.string(), z.string().max(500)).optional(),
}).refine(
    (data) => {
        if (data.method === 'BANK_TRANSFER' && !data.bankDetails) {
            return false;
        }
        return true;
    },
    { message: 'Bank transfer requires bankDetails' }
);

export type PayoutRequestInput = z.infer<typeof payoutRequestSchema>;

// ============================================================================
// TOKENIZATION REQUEST SCHEMA
// ============================================================================

export const tokenizationRequestSchema = z.object({
    merchantId: uuidSchema,
    cardDetails: cardDetailsSchema,
    customerId: z.string().max(255).optional(),
    createNetworkToken: z.boolean().default(false),
    billingAddress: addressSchema.optional(),
});

export type TokenizationRequestInput = z.infer<typeof tokenizationRequestSchema>;

// ============================================================================
// 3DS REQUEST SCHEMA
// ============================================================================

export const threeDSRequestSchema = z.object({
    merchantId: uuidSchema,
    transactionId: uuidSchema.optional(),
    amount: amountSchema,
    currency: currencySchema,

    // Card info
    cardToken: z.string().optional(),
    cardBrand: cardBrandSchema.optional(),
    cardBin: z.string().length(6).optional(),
    cardLast4: last4Schema.optional(),

    // Customer info
    customerEmail: emailSchema.optional(),
    customerIP: ipAddressSchema.optional(),
    billingCountry: countryCodeSchema.optional(),

    // Transaction context
    isRecurring: z.boolean().default(false),
    previousTransactionId: z.string().optional(),
    merchantInitiated: z.boolean().default(false),

    // Browser info (for device fingerprinting)
    browserInfo: z.object({
        acceptHeader: z.string().optional(),
        userAgent: z.string().optional(),
        language: z.string().optional(),
        colorDepth: z.number().optional(),
        screenHeight: z.number().optional(),
        screenWidth: z.number().optional(),
        timezone: z.number().optional(),
        javaEnabled: z.boolean().optional(),
        javascriptEnabled: z.boolean().optional(),
    }).optional(),
});

export type ThreeDSRequestInput = z.infer<typeof threeDSRequestSchema>;

// ============================================================================
// WEBHOOK CONFIGURATION SCHEMA
// ============================================================================

export const webhookConfigSchema = z.object({
    merchantId: uuidSchema,
    url: z.string().url().max(2048),
    events: z.array(z.enum([
        'payment.success',
        'payment.failed',
        'refund.completed',
        'dispute.created',
        'payout.completed',
        'subscription.created',
        'subscription.cancelled',
    ])).min(1),
    secret: z.string().min(32).max(255).optional(),
    isActive: z.boolean().default(true),
});

export type WebhookConfigInput = z.infer<typeof webhookConfigSchema>;

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Luhn algorithm check for card numbers
 */
function luhnCheck(cardNumber: string): boolean {
    let sum = 0;
    let isEven = false;

    for (let i = cardNumber.length - 1; i >= 0; i--) {
        let digit = parseInt(cardNumber[i], 10);

        if (isEven) {
            digit *= 2;
            if (digit > 9) {
                digit -= 9;
            }
        }

        sum += digit;
        isEven = !isEven;
    }

    return sum % 10 === 0;
}

/**
 * Validate and parse input with error formatting
 */
export function validateInput<T>(
    schema: z.ZodSchema<T>,
    data: unknown
): { success: true; data: T } | { success: false; errors: string[] } {
    const result = schema.safeParse(data);

    if (result.success) {
        return { success: true, data: result.data };
    }

    const errors = result.error.issues.map((err) =>
        `${err.path.join('.')}: ${err.message}`
    );

    return { success: false, errors };
}
