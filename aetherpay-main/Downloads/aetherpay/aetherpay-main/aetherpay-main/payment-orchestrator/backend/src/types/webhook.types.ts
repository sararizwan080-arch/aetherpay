/**
 * Webhook Types - Strict Type Definitions for All PSP Webhooks
 * 
 * Type-safe webhook payload handling with discriminated unions
 * and signature verification types.
 * 
 * @version 1.0.0
 */

// ============================================================================
// COMMON TYPES
// ============================================================================

/** Webhook verification result */
export interface WebhookVerificationResult {
    valid: boolean;
    error?: string;
    timestamp?: Date;
    eventId?: string;
}

/** Webhook processing result */
export interface WebhookProcessingResult {
    success: boolean;
    message?: string;
    error?: string;
    webhookLogId?: string;
    shouldRetry: boolean;
}

// ============================================================================
// STRIPE WEBHOOK TYPES
// ============================================================================

export interface StripeWebhookHeaders {
    'stripe-signature': string;
}

export interface StripePaymentIntentSucceeded {
    type: 'payment_intent.succeeded';
    data: {
        object: {
            id: string;
            amount: number;
            currency: string;
            status: 'succeeded';
            metadata: Record<string, string>;
            charges: {
                data: Array<{
                    id: string;
                    amount: number;
                    balance_transaction: string;
                }>;
            };
        };
    };
}

export interface StripePaymentIntentFailed {
    type: 'payment_intent.payment_failed';
    data: {
        object: {
            id: string;
            amount: number;
            currency: string;
            status: 'requires_payment_method';
            last_payment_error: {
                code: string;
                message: string;
                decline_code?: string;
            };
            metadata: Record<string, string>;
        };
    };
}

export interface StripeChargeRefunded {
    type: 'charge.refunded';
    data: {
        object: {
            id: string;
            amount: number;
            amount_refunded: number;
            refunds: {
                data: Array<{
                    id: string;
                    amount: number;
                    status: 'succeeded' | 'pending' | 'failed';
                }>;
            };
        };
    };
}

export interface StripeDisputeCreated {
    type: 'charge.dispute.created';
    data: {
        object: {
            id: string;
            charge: string;
            amount: number;
            currency: string;
            reason: string;
            status: 'warning_needs_response' | 'needs_response' | 'under_review';
        };
    };
}

export type StripeWebhookEvent =
    | StripePaymentIntentSucceeded
    | StripePaymentIntentFailed
    | StripeChargeRefunded
    | StripeDisputeCreated;

// ============================================================================
// PAYPAL WEBHOOK TYPES
// ============================================================================

export interface PayPalWebhookHeaders {
    'paypal-transmission-id': string;
    'paypal-transmission-time': string;
    'paypal-transmission-sig': string;
    'paypal-cert-url': string;
    'paypal-auth-algo': string;
}

export interface PayPalPaymentCaptureCompleted {
    event_type: 'PAYMENT.CAPTURE.COMPLETED';
    resource: {
        id: string;
        status: 'COMPLETED';
        amount: {
            currency_code: string;
            value: string;
        };
        custom_id?: string;
        supplementary_data?: {
            related_ids?: {
                order_id?: string;
            };
        };
    };
}

export interface PayPalPaymentCaptureDenied {
    event_type: 'PAYMENT.CAPTURE.DENIED';
    resource: {
        id: string;
        status: 'DENIED';
        status_details?: {
            reason?: string;
        };
    };
}

export interface PayPalPaymentCaptureRefunded {
    event_type: 'PAYMENT.CAPTURE.REFUNDED';
    resource: {
        id: string;
        status: 'REFUNDED';
        amount: {
            currency_code: string;
            value: string;
        };
    };
}

export type PayPalWebhookEvent =
    | PayPalPaymentCaptureCompleted
    | PayPalPaymentCaptureDenied
    | PayPalPaymentCaptureRefunded;

// ============================================================================
// ADYEN WEBHOOK TYPES
// ============================================================================

export interface AdyenWebhookHeaders {
    'x-adyen-hmac-signature'?: string;
}

export interface AdyenNotificationItem {
    NotificationRequestItem: {
        eventCode: string;
        eventDate: string;
        merchantAccountCode: string;
        merchantReference: string;
        originalReference?: string;
        pspReference: string;
        reason?: string;
        success: 'true' | 'false';
        amount: {
            currency: string;
            value: number;
        };
        additionalData?: Record<string, string>;
    };
}

export interface AdyenWebhookPayload {
    live: 'true' | 'false';
    notificationItems: AdyenNotificationItem[];
}

export type AdyenEventCode =
    | 'AUTHORISATION'
    | 'CANCELLATION'
    | 'REFUND'
    | 'CAPTURE'
    | 'CHARGEBACK'
    | 'CHARGEBACK_REVERSED'
    | 'REFUND_FAILED';

// ============================================================================
// MOLLIE WEBHOOK TYPES
// ============================================================================

export interface MollieWebhookPayload {
    id: string; // Payment ID
}

// Mollie doesn't send the full payload, you need to fetch it
export interface MolliePaymentStatus {
    id: string;
    status: 'open' | 'canceled' | 'pending' | 'authorized' | 'expired' | 'failed' | 'paid';
    amount: {
        value: string;
        currency: string;
    };
    metadata?: Record<string, string>;
}

// ============================================================================
// CHECKOUT.COM WEBHOOK TYPES
// ============================================================================

export interface CheckoutComWebhookHeaders {
    'cko-signature': string;
}

export interface CheckoutComPaymentApproved {
    type: 'payment_approved';
    data: {
        id: string;
        action_id: string;
        amount: number;
        currency: string;
        reference?: string;
        metadata?: Record<string, string>;
    };
}

export interface CheckoutComPaymentDeclined {
    type: 'payment_declined';
    data: {
        id: string;
        action_id: string;
        amount: number;
        currency: string;
        response_code: string;
        response_summary: string;
    };
}

export interface CheckoutComPaymentRefunded {
    type: 'payment_refunded';
    data: {
        id: string;
        action_id: string;
        amount: number;
        currency: string;
    };
}

export type CheckoutComWebhookEvent =
    | CheckoutComPaymentApproved
    | CheckoutComPaymentDeclined
    | CheckoutComPaymentRefunded;

// ============================================================================
// UNIFIED WEBHOOK TYPE
// ============================================================================

export interface NormalizedWebhookEvent {
    psp: 'STRIPE' | 'PAYPAL' | 'ADYEN' | 'MOLLIE' | 'CHECKOUTCOM';
    eventType: 'payment.success' | 'payment.failed' | 'refund.completed' | 'dispute.created';
    transactionId?: string;
    merchantReference?: string;
    pspReference: string;
    amount?: number;
    currency?: string;
    timestamp: Date;
    rawPayload: unknown;
    metadata?: Record<string, string>;
}
