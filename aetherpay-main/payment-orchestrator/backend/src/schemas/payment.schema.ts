import { z } from 'zod';

export const paymentRequestSchema = z.object({
    body: z.object({
        merchantId: z.string().uuid({ message: "Invalid Merchant ID format" }).optional(),
        amount: z.number().positive({ message: "Amount must be positive" }),
        currency: z.string().length(3, { message: "Currency must be 3-letter ISO code" }).toUpperCase(),
        customerEmail: z.string().email().optional(),
        customerIP: z.string().optional(), // IP validation removed to avoid version issues
        paymentMethod: z.enum(['CARD', 'ACH', 'SEPA', 'CRYPTO', 'APPLE_PAY', 'GOOGLE_PAY']),
        orderId: z.string().optional(),
        idempotencyKey: z.string().optional(),
        token: z.string().optional(),
        cardBrand: z.string().optional(),
        metadata: z.record(z.string(), z.unknown()).optional(), // Safer than any
        cardDetails: z.object({
            number: z.string().regex(/^\d{13,19}$/, "Invalid Card Number"),
            exp: z.string().regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "Invalid Expiry Format MM/YY"),
            cvc: z.string().regex(/^\d{3,4}$/, "Invalid CVC"),
            holderName: z.string().optional()
        }).optional()
    }).refine(data => data.token || data.cardDetails, {
        message: "Either token or cardDetails must be provided",
        path: ["token"]
    })
});

export type PaymentRequestInput = z.infer<typeof paymentRequestSchema>['body'];
