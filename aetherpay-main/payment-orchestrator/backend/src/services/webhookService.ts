import prisma from '../config/db'; // Use singleton
import { createHash } from 'crypto';
import { logger } from '../utils/logger';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/** Webhook result for all handlers */
interface WebhookResult {
    success: boolean;
    message?: string;
    error?: string;
    webhookId?: string;
}

/** Payment success webhook data */
interface PaymentSuccessData {
    transactionId: string;
    pspReference: string;
}

/** Payment failed webhook data */
interface PaymentFailedData {
    transactionId: string;
    error: string;
}

/** Refund completed webhook data */
interface RefundCompletedData {
    refundId: string;
    pspReference: string;
}

/** Union type for all webhook data payloads */
type WebhookData = PaymentSuccessData | PaymentFailedData | RefundCompletedData | Record<string, unknown>;

/** Incoming webhook payload */
interface WebhookPayload {
    event: string;
    data: WebhookData;
    merchantId: string;
    timestamp: Date;
}

/**
 * Generate idempotency key for webhook
 */
function generateWebhookIdempotencyKey(payload: WebhookPayload): string {
    const data = `${payload.merchantId}:${payload.event}:${JSON.stringify(payload.data)}:${payload.timestamp.getTime()}`;
    return createHash('sha256').update(data).digest('hex');
}

/**
 * Process webhook with idempotency check
 * Prevents duplicate processing of webhooks (ghost refunds, etc.)
 */
export async function processWebhook(payload: WebhookPayload): Promise<WebhookResult> {
    const webhookIdempotencyKey = generateWebhookIdempotencyKey(payload);

    // Check if webhook already processed
    const existing = await (prisma.webhookLog as any).findFirst({
        where: { idempotencyKey: webhookIdempotencyKey },
    });

    if (existing) {
        logger.info(`Duplicate webhook detected: ${webhookIdempotencyKey}`);
        return {
            success: true,
            message: 'Webhook already processed',
            webhookId: existing.id,
        };
    }

    // Process webhook
    try {
        let result;

        switch (payload.event) {
            case 'payment.success':
                result = await handlePaymentSuccess(payload.data as PaymentSuccessData);
                break;
            case 'payment.failed':
                result = await handlePaymentFailed(payload.data as PaymentFailedData);
                break;
            case 'refund.completed':
                result = await handleRefundCompleted(payload.data as RefundCompletedData);
                break;
            default:
                logger.warn(`Unknown webhook event: ${payload.event}`);
                result = { success: false, error: 'Unknown event type' };
        }

        // Log webhook
        try {
            await (prisma.webhookLog as any).create({
                data: {
                    merchantId: payload.merchantId,
                    event: payload.event,
                    payload: payload.data,
                    idempotencyKey: webhookIdempotencyKey,
                    responseCode: result.success ? 200 : 500,
                    responseBody: JSON.stringify(result),
                    success: result.success,
                    attempt: 1
                },
            });
        } catch (logError: any) {
            if (logError.code === 'P2002') {
                logger.info(`Webhook log already exists for key: ${webhookIdempotencyKey}`);
            } else {
                throw logError;
            }
        }

        return result;
    } catch (error) {
        // Log failed webhook
        // Log failed webhook
        try {
            await (prisma.webhookLog as any).create({
                data: {
                    merchantId: payload.merchantId,
                    event: payload.event,
                    payload: payload.data,
                    idempotencyKey: webhookIdempotencyKey,
                    responseCode: 500,
                    responseBody: error instanceof Error ? error.message : String(error),
                    success: false,
                    attempt: 1
                },
            });
        } catch (logError: any) {
            // Ignore unique constraint violations (already logged)
            if (logError.code !== 'P2002') {
                logger.error('Failed to log webhook failure', { error: logError });
            }
        }

        throw error;
    }
}

/**
 * Handle payment success webhook
 */
async function handlePaymentSuccess(data: PaymentSuccessData): Promise<WebhookResult> {
    const { transactionId, pspReference } = data;

    await prisma.transaction.update({
        where: { id: transactionId },
        data: {
            status: 'COMPLETED',
            pspReference,
            processedAt: new Date(),
        },
    });

    return { success: true, message: 'Payment marked as successful' };
}

/**
 * Handle payment failed webhook
 */
async function handlePaymentFailed(data: PaymentFailedData): Promise<WebhookResult> {
    const { transactionId, error } = data;

    await prisma.transaction.update({
        where: { id: transactionId },
        data: {
            status: 'FAILED',
            processedAt: new Date(),
            metadata: { error },
        },
    });

    return { success: true, message: 'Payment marked as failed' };
}

/**
 * Handle refund completed webhook
 */
async function handleRefundCompleted(data: RefundCompletedData): Promise<WebhookResult> {
    const { refundId, pspReference } = data;

    await prisma.refund.update({
        where: { id: refundId },
        data: {
            status: 'COMPLETED',
            pspReference,
        },
    });

    return { success: true, message: 'Refund marked as completed' };
}

/**
 * Retry failed webhooks
 */
export async function retryFailedWebhooks(maxAttempts: number = 3) {
    const failedWebhooks = await prisma.webhookLog.findMany({
        where: {
            success: false,
            attempt: { lt: maxAttempts },
        },
        take: 100,
    });

    for (const webhook of failedWebhooks) {
        let success = false;
        try {
            const result = await processWebhook({
                event: webhook.event,
                data: webhook.payload as unknown as WebhookData,
                merchantId: webhook.merchantId,
                timestamp: webhook.createdAt,
            });
            success = result.success;
        } catch (error) {
            logger.error(`Failed to retry webhook ${webhook.id}`, { error });
        } finally {
            // ALWAYS update attempt count and success status
            await prisma.webhookLog.update({
                where: { id: webhook.id },
                data: {
                    attempt: webhook.attempt + 1,
                    success: success
                },
            });
        }
    }
}

export default {
    processWebhook,
    retryFailedWebhooks,
};
