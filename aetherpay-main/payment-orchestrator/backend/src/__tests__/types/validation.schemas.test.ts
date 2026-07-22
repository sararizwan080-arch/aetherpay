/**
 * Validation Schemas Tests
 * 
 * Comprehensive tests for Zod input validation.
 */

import {
    paymentRequestSchema,
    refundRequestSchema,
    cardDetailsSchema,
    addressSchema,
    tokenizationRequestSchema,
    threeDSRequestSchema,
    validateInput,
} from '../../types/validation.schemas';

describe('ValidationSchemas', () => {
    // ========================================================================
    // CARD VALIDATION TESTS
    // ========================================================================

    describe('cardDetailsSchema', () => {
        it('should accept valid card details', () => {
            const validCard = {
                number: '4242424242424242',
                expMonth: '12',
                expYear: '2028',
                cvc: '123',
                cardholderName: 'John Doe',
            };

            const result = cardDetailsSchema.safeParse(validCard);
            expect(result.success).toBe(true);
        });

        it('should reject invalid card number (Luhn check)', () => {
            const invalidCard = {
                number: '4242424242424241', // Fails Luhn
                expMonth: '12',
                expYear: '2028',
                cvc: '123',
            };

            const result = cardDetailsSchema.safeParse(invalidCard);
            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0].message).toContain('Luhn');
            }
        });

        it('should reject invalid expiry month', () => {
            const invalidCard = {
                number: '4242424242424242',
                expMonth: '13', // Invalid month
                expYear: '2028',
                cvc: '123',
            };

            const result = cardDetailsSchema.safeParse(invalidCard);
            expect(result.success).toBe(false);
        });

        it('should accept 2-digit year and transform to 4-digit', () => {
            const card = {
                number: '4242424242424242',
                expMonth: '12',
                expYear: '28',
                cvc: '123',
            };

            const result = cardDetailsSchema.safeParse(card);
            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.expYear).toBe('2028');
            }
        });

        it('should accept 3 or 4 digit CVC', () => {
            const card3 = {
                number: '4242424242424242',
                expMonth: '12',
                expYear: '2028',
                cvc: '123',
            };

            const card4 = {
                number: '378282246310005', // Amex (15 digits)
                expMonth: '12',
                expYear: '2028',
                cvc: '1234',
            };

            expect(cardDetailsSchema.safeParse(card3).success).toBe(true);
            expect(cardDetailsSchema.safeParse(card4).success).toBe(true);
        });
    });

    // ========================================================================
    // ADDRESS VALIDATION TESTS
    // ========================================================================

    describe('addressSchema', () => {
        it('should accept valid address', () => {
            const validAddress = {
                line1: '123 Main St',
                city: 'New York',
                postalCode: '10001',
                country: 'US',
            };

            const result = addressSchema.safeParse(validAddress);
            expect(result.success).toBe(true);
        });

        it('should reject invalid country code', () => {
            const invalidAddress = {
                line1: '123 Main St',
                city: 'New York',
                postalCode: '10001',
                country: 'USA', // Should be 2-letter code
            };

            const result = addressSchema.safeParse(invalidAddress);
            expect(result.success).toBe(false);
        });

        it('should uppercase country code', () => {
            const address = {
                line1: '123 Main St',
                city: 'New York',
                postalCode: '10001',
                country: 'us',
            };

            const result = addressSchema.safeParse(address);
            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.country).toBe('US');
            }
        });
    });

    // ========================================================================
    // PAYMENT REQUEST VALIDATION TESTS
    // ========================================================================

    describe('paymentRequestSchema', () => {
        it('should accept valid card payment request', () => {
            const validRequest = {
                merchantId: '550e8400-e29b-41d4-a716-446655440000',
                amount: 10000,
                currency: 'USD',
                paymentMethod: 'card',
                cardDetails: {
                    number: '4242424242424242',
                    expMonth: '12',
                    expYear: '2028',
                    cvc: '123',
                },
            };

            const result = paymentRequestSchema.safeParse(validRequest);
            expect(result.success).toBe(true);
        });

        it('should reject card payment without card details or token', () => {
            const invalidRequest = {
                merchantId: '550e8400-e29b-41d4-a716-446655440000',
                amount: 10000,
                currency: 'USD',
                paymentMethod: 'card',
                // No cardDetails, token, or savedCardId
            };

            const result = paymentRequestSchema.safeParse(invalidRequest);
            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0].message).toContain('card');
            }
        });

        it('should accept token-based payment', () => {
            const validRequest = {
                merchantId: '550e8400-e29b-41d4-a716-446655440000',
                amount: 10000,
                currency: 'USD',
                paymentMethod: 'card',
                token: 'tok_visa_123',
            };

            const result = paymentRequestSchema.safeParse(validRequest);
            expect(result.success).toBe(true);
        });

        it('should reject negative amounts', () => {
            const invalidRequest = {
                merchantId: '550e8400-e29b-41d4-a716-446655440000',
                amount: -100,
                currency: 'USD',
                paymentMethod: 'card',
                token: 'tok_visa_123',
            };

            const result = paymentRequestSchema.safeParse(invalidRequest);
            expect(result.success).toBe(false);
        });

        it('should reject invalid currency codes', () => {
            const invalidRequest = {
                merchantId: '550e8400-e29b-41d4-a716-446655440000',
                amount: 10000,
                currency: 'USDD', // 4 characters
                paymentMethod: 'card',
                token: 'tok_visa_123',
            };

            const result = paymentRequestSchema.safeParse(invalidRequest);
            expect(result.success).toBe(false);
        });

        it('should uppercase currency code', () => {
            const request = {
                merchantId: '550e8400-e29b-41d4-a716-446655440000',
                amount: 10000,
                currency: 'usd',
                paymentMethod: 'card',
                token: 'tok_visa_123',
            };

            const result = paymentRequestSchema.safeParse(request);
            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.currency).toBe('USD');
            }
        });
    });

    // ========================================================================
    // REFUND REQUEST VALIDATION TESTS
    // ========================================================================

    describe('refundRequestSchema', () => {
        it('should accept valid refund request', () => {
            const validRefund = {
                transactionId: '550e8400-e29b-41d4-a716-446655440000',
                amount: 5000,
                reason: 'requested_by_customer',
            };

            const result = refundRequestSchema.safeParse(validRefund);
            expect(result.success).toBe(true);
        });

        it('should accept full refund without amount', () => {
            const fullRefund = {
                transactionId: '550e8400-e29b-41d4-a716-446655440000',
            };

            const result = refundRequestSchema.safeParse(fullRefund);
            expect(result.success).toBe(true);
        });

        it('should reject invalid refund reason', () => {
            const invalidRefund = {
                transactionId: '550e8400-e29b-41d4-a716-446655440000',
                reason: 'invalid_reason',
            };

            const result = refundRequestSchema.safeParse(invalidRefund);
            expect(result.success).toBe(false);
        });
    });

    // ========================================================================
    // TOKENIZATION REQUEST TESTS
    // ========================================================================

    describe('tokenizationRequestSchema', () => {
        it('should accept valid tokenization request', () => {
            const validRequest = {
                merchantId: '550e8400-e29b-41d4-a716-446655440000',
                cardDetails: {
                    number: '4242424242424242',
                    expMonth: '12',
                    expYear: '2028',
                    cvc: '123',
                },
            };

            const result = tokenizationRequestSchema.safeParse(validRequest);
            expect(result.success).toBe(true);
        });

        it('should default createNetworkToken to false', () => {
            const request = {
                merchantId: '550e8400-e29b-41d4-a716-446655440000',
                cardDetails: {
                    number: '4242424242424242',
                    expMonth: '12',
                    expYear: '2028',
                    cvc: '123',
                },
            };

            const result = tokenizationRequestSchema.safeParse(request);
            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.createNetworkToken).toBe(false);
            }
        });
    });

    // ========================================================================
    // 3DS REQUEST TESTS
    // ========================================================================

    describe('threeDSRequestSchema', () => {
        it('should accept valid 3DS request', () => {
            const validRequest = {
                merchantId: '550e8400-e29b-41d4-a716-446655440000',
                amount: 10000,
                currency: 'EUR',
            };

            const result = threeDSRequestSchema.safeParse(validRequest);
            expect(result.success).toBe(true);
        });

        it('should accept full browser info', () => {
            const request = {
                merchantId: '550e8400-e29b-41d4-a716-446655440000',
                amount: 10000,
                currency: 'EUR',
                browserInfo: {
                    acceptHeader: 'text/html',
                    userAgent: 'Mozilla/5.0',
                    language: 'en-US',
                    colorDepth: 24,
                    screenHeight: 1080,
                    screenWidth: 1920,
                    timezone: -300,
                    javaEnabled: false,
                    javascriptEnabled: true,
                },
            };

            const result = threeDSRequestSchema.safeParse(request);
            expect(result.success).toBe(true);
        });

        it('should default boolean fields', () => {
            const request = {
                merchantId: '550e8400-e29b-41d4-a716-446655440000',
                amount: 10000,
                currency: 'EUR',
            };

            const result = threeDSRequestSchema.safeParse(request);
            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.isRecurring).toBe(false);
                expect(result.data.merchantInitiated).toBe(false);
            }
        });
    });

    // ========================================================================
    // VALIDATE INPUT HELPER TESTS
    // ========================================================================

    describe('validateInput', () => {
        it('should return success with parsed data', () => {
            const data = {
                merchantId: '550e8400-e29b-41d4-a716-446655440000',
                amount: 10000,
                currency: 'USD',
                paymentMethod: 'card',
                token: 'tok_123',
            };

            const result = validateInput(paymentRequestSchema, data);

            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.amount).toBe(10000);
            }
        });

        it('should return formatted errors on failure', () => {
            const data = {
                merchantId: 'not-a-uuid',
                amount: -100,
                currency: 'USDD',
            };

            const result = validateInput(paymentRequestSchema, data);

            expect(result.success).toBe(false);
            if (!result.success) {
                expect((result as any).errors.length).toBeGreaterThan(0);
                expect((result as any).errors[0]).toContain(':'); // Format: "path: message"
            }
        });
    });
});
