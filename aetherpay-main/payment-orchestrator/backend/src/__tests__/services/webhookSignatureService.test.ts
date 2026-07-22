/**
 * Webhook Signature Service Tests
 * 
 * Comprehensive tests for signature verification across all PSPs.
 */

import crypto from 'crypto';
import {
    verifyStripeSignature,
    verifyAdyenSignature,
    verifyCheckoutComSignature,
    verifyHmacSha256,
    isReplayAttack,
    markWebhookProcessed,
} from '../../services/webhookSignatureService';

describe('WebhookSignatureService', () => {
    // ========================================================================
    // STRIPE SIGNATURE TESTS
    // ========================================================================

    describe('verifyStripeSignature', () => {
        const webhookSecret = 'whsec_test_secret_key';

        const createStripeSignature = (payload: string, secret: string, timestamp?: number) => {
            const ts = timestamp || Math.floor(Date.now() / 1000);
            const signedPayload = `${ts}.${payload}`;
            const signature = crypto
                .createHmac('sha256', secret)
                .update(signedPayload, 'utf8')
                .digest('hex');
            return `t=${ts},v1=${signature}`;
        };

        it('should verify valid Stripe signature', () => {
            const payload = JSON.stringify({ type: 'payment_intent.succeeded', id: 'pi_123' });
            const signatureHeader = createStripeSignature(payload, webhookSecret);

            const result = verifyStripeSignature(payload, signatureHeader, webhookSecret);

            expect(result.valid).toBe(true);
            expect(result.timestamp).toBeDefined();
        });

        it('should reject invalid signature', () => {
            const payload = JSON.stringify({ type: 'payment_intent.succeeded' });
            const signatureHeader = createStripeSignature(payload, 'wrong_secret');

            const result = verifyStripeSignature(payload, signatureHeader, webhookSecret);

            expect(result.valid).toBe(false);
            expect(result.error).toContain('verification failed');
        });

        it('should reject expired timestamp', () => {
            const payload = JSON.stringify({ type: 'payment_intent.succeeded' });
            const oldTimestamp = Math.floor(Date.now() / 1000) - 600; // 10 minutes ago
            const signatureHeader = createStripeSignature(payload, webhookSecret, oldTimestamp);

            const result = verifyStripeSignature(payload, signatureHeader, webhookSecret);

            expect(result.valid).toBe(false);
            expect(result.error).toContain('timestamp too old');
        });

        it('should reject missing v1 signature', () => {
            const payload = JSON.stringify({ type: 'payment_intent.succeeded' });
            const signatureHeader = 't=12345,v0=somesig';

            const result = verifyStripeSignature(payload, signatureHeader, webhookSecret);

            expect(result.valid).toBe(false);
            expect(result.error).toContain('Missing v1 signature');
        });

        it('should handle Buffer payload', () => {
            const payloadStr = JSON.stringify({ type: 'payment_intent.succeeded' });
            const payload = Buffer.from(payloadStr);
            const signatureHeader = createStripeSignature(payloadStr, webhookSecret);

            const result = verifyStripeSignature(payload, signatureHeader, webhookSecret);

            expect(result.valid).toBe(true);
        });
    });

    // ========================================================================
    // ADYEN SIGNATURE TESTS
    // ========================================================================

    describe('verifyAdyenSignature', () => {
        const hmacKey = Buffer.alloc(32).fill(0).toString('hex'); // 64 hex chars

        const createAdyenSignature = (notification: Record<string, unknown>, key: string) => {
            const dataToSign = [
                notification.pspReference || '',
                notification.originalReference || '',
                notification.merchantAccountCode || '',
                notification.merchantReference || '',
                (notification.amount as { value?: number })?.value || '',
                (notification.amount as { currency?: string })?.currency || '',
                notification.eventCode || '',
                notification.success || '',
            ].join(':');

            return crypto
                .createHmac('sha256', Buffer.from(key, 'hex'))
                .update(dataToSign, 'utf8')
                .digest('base64');
        };

        it('should verify valid Adyen notification', () => {
            const notification = {
                pspReference: 'PSP123',
                merchantAccountCode: 'TestMerchant',
                merchantReference: 'order-123',
                amount: { value: 1000, currency: 'EUR' },
                eventCode: 'AUTHORISATION',
                success: 'true',
            };

            const signature = createAdyenSignature(notification, hmacKey);
            const payload = {
                notificationItems: [{
                    NotificationRequestItem: {
                        ...notification,
                        additionalData: { hmacSignature: signature },
                    },
                }],
            };

            const result = verifyAdyenSignature(payload, signature, hmacKey);

            expect(result.valid).toBe(true);
        });

        it('should reject invalid Adyen signature', () => {
            const notification = {
                pspReference: 'PSP123',
                merchantAccountCode: 'TestMerchant',
                merchantReference: 'order-123',
                amount: { value: 1000, currency: 'EUR' },
                eventCode: 'AUTHORISATION',
                success: 'true',
            };

            const payload = {
                notificationItems: [{
                    NotificationRequestItem: notification,
                }],
            };

            const result = verifyAdyenSignature(payload, 'invalid_signature', hmacKey);

            expect(result.valid).toBe(false);
        });

        it('should reject empty notification items', () => {
            const payload = { notificationItems: [] };

            const result = verifyAdyenSignature(payload, '', hmacKey);

            expect(result.valid).toBe(false);
            expect(result.error).toContain('No notification items');
        });
    });

    // ========================================================================
    // CHECKOUT.COM SIGNATURE TESTS
    // ========================================================================

    describe('verifyCheckoutComSignature', () => {
        const signingKey = 'cko_signing_key_12345';

        it('should verify valid Checkout.com signature', () => {
            const payload = JSON.stringify({ type: 'payment_approved', id: 'pay_123' });
            const signature = crypto
                .createHmac('sha256', signingKey)
                .update(payload)
                .digest('hex');

            const result = verifyCheckoutComSignature(payload, signature, signingKey);

            expect(result.valid).toBe(true);
        });

        it('should reject invalid signature', () => {
            const payload = JSON.stringify({ type: 'payment_approved' });
            const signature = 'invalid_signature';

            const result = verifyCheckoutComSignature(payload, signature, signingKey);

            expect(result.valid).toBe(false);
        });

        it('should handle case-insensitive signature comparison', () => {
            const payload = JSON.stringify({ type: 'payment_approved' });
            const signature = crypto
                .createHmac('sha256', signingKey)
                .update(payload)
                .digest('hex')
                .toUpperCase(); // Uppercase signature

            const result = verifyCheckoutComSignature(payload, signature, signingKey);

            expect(result.valid).toBe(true);
        });
    });

    // ========================================================================
    // GENERIC HMAC TESTS
    // ========================================================================

    describe('verifyHmacSha256', () => {
        const secret = 'test_hmac_secret';

        it('should verify valid HMAC-SHA256 hex signature', () => {
            const payload = '{"test": "data"}';
            const signature = crypto
                .createHmac('sha256', secret)
                .update(payload)
                .digest('hex');

            const result = verifyHmacSha256(payload, signature, secret, 'hex');

            expect(result.valid).toBe(true);
        });

        it('should verify valid HMAC-SHA256 base64 signature', () => {
            const payload = '{"test": "data"}';
            const signature = crypto
                .createHmac('sha256', secret)
                .update(payload)
                .digest('base64');

            const result = verifyHmacSha256(payload, signature, secret, 'base64');

            expect(result.valid).toBe(true);
        });

        it('should reject signature length mismatch', () => {
            const payload = '{"test": "data"}';
            const signature = 'short';

            const result = verifyHmacSha256(payload, signature, secret, 'hex');

            expect(result.valid).toBe(false);
        });
    });

    // ========================================================================
    // REPLAY ATTACK PREVENTION TESTS
    // ========================================================================

    describe('Replay Attack Prevention', () => {
        it('should detect replay attack for duplicate webhook', () => {
            const webhookId = 'unique_webhook_' + Date.now();

            // First time - not a replay
            expect(isReplayAttack(webhookId)).toBe(false);

            // Mark as processed
            markWebhookProcessed(webhookId);

            // Second time - replay attack
            expect(isReplayAttack(webhookId)).toBe(true);
        });

        it('should allow different webhook IDs', () => {
            const webhookId1 = 'webhook_1_' + Date.now();
            const webhookId2 = 'webhook_2_' + Date.now();

            markWebhookProcessed(webhookId1);

            expect(isReplayAttack(webhookId1)).toBe(true);
            expect(isReplayAttack(webhookId2)).toBe(false);
        });
    });
});
