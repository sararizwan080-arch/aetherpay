import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";

/**
 * Validation schemas for API endpoints
 */

// Payment request validation
export const PaymentRequestSchema = z.object({
    amount: z.number().positive().max(999999999),
    currency: z.string().length(3).regex(/^[A-Z]{3}$/),
    paymentMethod: z.enum(["CARD", "SEPA", "APM", "APPLE_PAY", "GOOGLE_PAY"]).optional(),
    customerEmail: z.string().email().optional(),
    orderId: z.string().max(64).optional(),
    idempotencyKey: z.string().uuid().optional(),
    cardData: z.object({
        number: z.string().regex(/^\d{13,19}$/).optional(),
        expiryMonth: z.string().regex(/^(0[1-9]|1[0-2])$/).optional(),
        expiryYear: z.string().regex(/^\d{2,4}$/).optional(),
        cvc: z.string().regex(/^\d{3,4}$/).optional(),
        cardholderName: z.string().max(100).optional(),
    }).optional(),
    metadata: z.record(z.string(), z.string()).optional(),
});

// Payment Link creation
export const PaymentLinkSchema = z.object({
    title: z.string().min(1).max(200),
    amount: z.number().positive().max(999999999),
    currency: z.string().length(3).regex(/^[A-Z]{3}$/).default("EUR"),
    expiresAt: z.string().datetime().optional(),
    reusable: z.boolean().default(true),
});

// Psp Connection creation
export const PspConnectionSchema = z.object({
    pspType: z.enum([
        "STRIPE", "ADYEN", "CHECKOUT", "BRAINTREE", "WORLDPAY",
        "EMERCHANTPAY", "DLOCAL", "NMI", "SHIFT4", "FINTECTURE"
    ]),
    name: z.string().min(1).max(100),
    credentials: z.record(z.string(), z.string()),
    isLive: z.boolean().default(false),
    priority: z.number().int().min(0).max(100).default(0),
});

// Routing Rule creation
export const RoutingRuleSchema = z.object({
    name: z.string().min(1).max(100),
    priority: z.number().int().min(0).max(1000),
    conditions: z.array(z.object({
        field: z.string(),
        operator: z.enum(["eq", "neq", "gt", "gte", "lt", "lte", "in", "contains"]),
        value: z.union([z.string(), z.number(), z.array(z.string())]),
    })),
    actions: z.array(z.object({
        type: z.enum(["route_to_psp", "add_surcharge", "block", "flag_for_review"]),
        params: z.record(z.string(), z.unknown()),
    })),
    enabled: z.boolean().default(true),
});

// Webhook configuration
export const WebhookConfigSchema = z.object({
    url: z.string().url(),
    events: z.array(z.string()),
    description: z.string().max(500).optional(),
    enabled: z.boolean().default(true),
});

// Refund request
export const RefundSchema = z.object({
    amount: z.number().positive().optional(),
    reason: z.string().max(500).optional(),
});

// Blocklist entry
export const BlocklistEntrySchema = z.object({
    type: z.enum(["EMAIL", "IP", "BIN", "COUNTRY", "CARD_HASH"]),
    value: z.string().min(1).max(256),
    reason: z.string().max(500).optional(),
    expiresAt: z.string().datetime().optional(),
});

/**
 * Validation middleware factory
 */
export function withValidation<T extends z.ZodSchema>(
    schema: T,
    handler: (request: NextRequest, data: z.infer<T>) => Promise<NextResponse>
) {
    return async (request: NextRequest): Promise<NextResponse> => {
        try {
            const body = await request.json();
            const result = schema.safeParse(body);

            if (!result.success) {
                const errors = result.error.issues.map(issue => ({
                    field: issue.path.join("."),
                    message: issue.message,
                    code: issue.code,
                }));

                return NextResponse.json(
                    {
                        error: "Validation failed",
                        code: "validation_error",
                        details: errors,
                    },
                    { status: 400 }
                );
            }

            return handler(request, result.data);
        } catch (error) {
            if (error instanceof SyntaxError) {
                return NextResponse.json(
                    {
                        error: "Invalid JSON",
                        code: "invalid_json",
                    },
                    { status: 400 }
                );
            }
            throw error;
        }
    };
}

/**
 * Validate query parameters
 */
export function validateQueryParams<T extends z.ZodSchema>(
    request: NextRequest,
    schema: T
): { success: true; data: z.infer<T> } | { success: false; error: NextResponse } {
    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const result = schema.safeParse(searchParams);

    if (!result.success) {
        const errors = result.error.issues.map(issue => ({
            field: issue.path.join("."),
            message: issue.message,
        }));

        return {
            success: false,
            error: NextResponse.json(
                {
                    error: "Invalid query parameters",
                    code: "invalid_params",
                    details: errors,
                },
                { status: 400 }
            ),
        };
    }

    return { success: true, data: result.data };
}

/**
 * Common query parameter schemas
 */
export const PaginationSchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(20),
    offset: z.coerce.number().int().min(0).default(0),
});

export const DateRangeSchema = z.object({
    from: z.string().datetime().optional(),
    to: z.string().datetime().optional(),
});

export const TransactionFilterSchema = PaginationSchema.merge(DateRangeSchema).extend({
    status: z.enum(["PENDING", "COMPLETED", "FAILED", "REFUNDED"]).optional(),
    pspId: z.string().uuid().optional(),
    minAmount: z.coerce.number().optional(),
    maxAmount: z.coerce.number().optional(),
});
