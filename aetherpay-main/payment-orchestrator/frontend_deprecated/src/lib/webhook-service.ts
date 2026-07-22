import { prisma } from "@/lib/prisma";
import crypto from "crypto";

interface WebhookPayload {
    event: string;
    data: Record<string, unknown>;
    timestamp: string;
    webhookId: string;
}

interface WebhookDeliveryResult {
    success: boolean;
    statusCode?: number;
    error?: string;
    attemptNumber: number;
    nextRetryAt?: Date;
}

// Exponential backoff delays: 1min, 5min, 30min, 2hr, 24hr
const RETRY_DELAYS = [60, 300, 1800, 7200, 86400]; // in seconds
const MAX_RETRIES = 5;

export class WebhookService {
    /**
     * Generate HMAC signature for webhook payload
     */
    static generateSignature(payload: string, secret: string): string {
        return crypto
            .createHmac("sha256", secret)
            .update(payload)
            .digest("hex");
    }

    /**
     * Verify webhook signature
     */
    static verifySignature(payload: string, signature: string, secret: string): boolean {
        const expectedSignature = this.generateSignature(payload, secret);
        return crypto.timingSafeEqual(
            Buffer.from(signature),
            Buffer.from(expectedSignature)
        );
    }

    /**
     * Send webhook with retry logic
     */
    static async sendWebhook(
        webhookId: string,
        url: string,
        payload: WebhookPayload,
        secret: string,
        attemptNumber: number = 1
    ): Promise<WebhookDeliveryResult> {
        const payloadString = JSON.stringify(payload);
        const signature = this.generateSignature(payloadString, secret);
        const timestamp = Math.floor(Date.now() / 1000);

        try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 30000); // 30s timeout

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-AETHER-Signature": `v1=${signature}`,
                    "X-AETHER-Timestamp": String(timestamp),
                    "X-AETHER-Webhook-ID": payload.webhookId,
                    "X-AETHER-Delivery-Attempt": String(attemptNumber),
                    "User-Agent": "AETHER-Webhooks/1.0",
                },
                body: payloadString,
                signal: controller.signal,
            });

            clearTimeout(timeout);

            // Log the delivery attempt
            await this.logDelivery(webhookId, payload.webhookId, attemptNumber, response.status, null, null, payload.event, payloadString);

            if (response.ok) {
                return { success: true, statusCode: response.status, attemptNumber };
            }

            // Schedule retry for non-2xx responses
            if (attemptNumber < MAX_RETRIES) {
                const nextRetryAt = this.scheduleRetry(webhookId, url, payload, secret, attemptNumber);
                return {
                    success: false,
                    statusCode: response.status,
                    attemptNumber,
                    nextRetryAt,
                };
            }

            return { success: false, statusCode: response.status, attemptNumber };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Unknown error";

            await this.logDelivery(webhookId, payload.webhookId, attemptNumber, 0, null, errorMessage, payload.event, payloadString);

            if (attemptNumber < MAX_RETRIES) {
                const nextRetryAt = this.scheduleRetry(webhookId, url, payload, secret, attemptNumber);
                return {
                    success: false,
                    error: errorMessage,
                    attemptNumber,
                    nextRetryAt,
                };
            }

            return { success: false, error: errorMessage, attemptNumber };
        }
    }

    /**
     * Schedule a retry with exponential backoff
     */
    private static scheduleRetry(
        webhookId: string,
        url: string,
        payload: WebhookPayload,
        secret: string,
        currentAttempt: number
    ): Date {
        const delaySeconds = RETRY_DELAYS[currentAttempt - 1] || RETRY_DELAYS[RETRY_DELAYS.length - 1];
        const nextRetryAt = new Date(Date.now() + delaySeconds * 1000);

        // In production, this would be pushed to a job queue (Bull, BullMQ, etc.)
        // For now, we use setTimeout (not recommended for production)
        setTimeout(async () => {
            await this.sendWebhook(webhookId, url, payload, secret, currentAttempt + 1);
        }, delaySeconds * 1000);

        return nextRetryAt;
    }

    /**
     * Log webhook delivery attempt
     */
    private static async logDelivery(
        webhookConfigId: string,
        deliveryId: string,
        attemptNumber: number,
        statusCode: number,
        responseBody: string | null,
        error: string | null,
        event: string,
        payload: string
    ): Promise<void> {
        try {
            // Fetch merchantId from webhookConfigId
            const webhookConfig = await prisma.webhookConfig.findUnique({
                where: { id: webhookConfigId },
                select: { merchantId: true }
            });

            if (!webhookConfig) return;

            await prisma.webhookLog.create({
                data: {
                    merchantId: webhookConfig.merchantId,
                    event,
                    payload: JSON.parse(payload), // Schema expects Json
                    idempotencyKey: deliveryId,
                    responseCode: statusCode,
                    responseBody: responseBody,
                    attempt: attemptNumber,
                    success: statusCode >= 200 && statusCode < 300,
                },
            });
        } catch (e) {
            console.error("Failed to log webhook delivery:", e);
        }
    }

    /**
     * Dispatch event to all matching webhooks
     */
    static async dispatchEvent(
        merchantId: string,
        event: string,
        data: Record<string, unknown>
    ): Promise<void> {
        // Find all active webhooks for this merchant that subscribe to this event
        const webhooks = await prisma.webhookConfig.findMany({
            where: {
                merchantId,
                enabled: true,
                OR: [
                    { events: { has: event } },
                    { events: { has: "*" } }, // Wildcard subscription
                ],
            },
        });

        for (const webhook of webhooks) {
            const payload: WebhookPayload = {
                event,
                data,
                timestamp: new Date().toISOString(),
                webhookId: crypto.randomUUID(),
            };

            // Fire and forget - don't block on webhook delivery
            this.sendWebhook(webhook.id, webhook.url, payload, webhook.secret).catch((err) => {
                console.error(`Webhook delivery failed for ${webhook.id}:`, err);
            });
        }
    }
}

// Event types
export const WEBHOOK_EVENTS = {
    // Payment events
    PAYMENT_CREATED: "payment.created",
    PAYMENT_SUCCEEDED: "payment.succeeded",
    PAYMENT_FAILED: "payment.failed",
    PAYMENT_REFUNDED: "payment.refunded",
    PAYMENT_DISPUTED: "payment.disputed",

    // Subscription events
    SUBSCRIPTION_CREATED: "subscription.created",
    SUBSCRIPTION_RENEWED: "subscription.renewed",
    SUBSCRIPTION_CANCELLED: "subscription.cancelled",

    // Payout events
    PAYOUT_CREATED: "payout.created",
    PAYOUT_COMPLETED: "payout.completed",
    PAYOUT_FAILED: "payout.failed",

    // Risk events
    FRAUD_ALERT: "fraud.alert",
    FRAUD_BLOCKED: "fraud.blocked",

    // 3DS events
    THREEDS_CHALLENGE_REQUIRED: "3ds.challenge_required",
    THREEDS_AUTHENTICATED: "3ds.authenticated",
} as const;

export type WebhookEventType = typeof WEBHOOK_EVENTS[keyof typeof WEBHOOK_EVENTS];
