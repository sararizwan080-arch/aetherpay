/**
 * Zod Schemas for Application
 * 
 * Centralized definition of all input schemas.
 * 
 * @module schemas/app.schema
 */

import { z } from 'zod';

// login schema
export const LoginSchema = z.object({
    body: z.object({
        email: z.string().email(),
        password: z.string().min(6)
    })
});

// payment request schema (Basic)
export const PaymentRequestSchema = z.object({
    body: z.object({
        amount: z.number().positive(),
        currency: z.string().length(3),
        merchantId: z.string().uuid(),
        paymentMethod: z.enum(['CARD', 'PAYPAL', 'BANK']),
        customerEmail: z.string().email().optional(),
        metadata: z.record(z.string(), z.any()).optional()
    })
});

// Admin Query Validation
export const AdminQuerySchema = z.object({
    query: z.object({
        take: z.string().optional().transform(val => val ? parseInt(val, 10) : 50),
        skip: z.string().optional().transform(val => val ? parseInt(val, 10) : 0),
        from: z.string().optional().refine(val => !val || !isNaN(Date.parse(val)), { message: "Invalid date" }),
        to: z.string().optional().refine(val => !val || !isNaN(Date.parse(val)), { message: "Invalid date" })
    })
});
