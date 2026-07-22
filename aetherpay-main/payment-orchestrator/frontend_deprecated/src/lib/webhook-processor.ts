import { prisma } from './prisma';
import crypto from 'crypto';

export interface WebhookData {
    pspType: string;
    eventType: string;
    pspReference: string;
    status: string;
    metadata?: any;
}

export async function updateTransactionFromWebhook(webhookData: WebhookData) {
    try {
        // Find transaction by PSP reference
        const transaction = await prisma.transaction.findFirst({
            where: { pspReference: webhookData.pspReference }
        });

        if (!transaction) {
            console.warn(`Webhook received for unknown transaction: ${webhookData.pspReference}`);
            return { success: false, reason: 'transaction_not_found' };
        }

        // Map event types to actions
        const eventType = webhookData.eventType.toUpperCase();

        if (eventType.includes('AUTHOR') || eventType.includes('SUCCEEDED') || eventType.includes('APPROVED')) {
            // Payment confirmation
            await prisma.transaction.update({
                where: { id: transaction.id },
                data: {
                    status: 'COMPLETED',
                    processedAt: new Date(),
                    metadata: webhookData.metadata || {}
                }
            });
            console.log(`Transaction ${transaction.id} marked as COMPLETED via webhook`);
            return { success: true, action: 'completed' };
        }

        if (eventType.includes('REFUND')) {
            // Refund notification
            await prisma.refund.create({
                data: {
                    id: crypto.randomUUID(),
                    transactionId: transaction.id,
                    amount: webhookData.metadata?.amount || transaction.amount,
                    reason: 'Webhook refund',
                    status: 'COMPLETED',
                    pspReference: webhookData.pspReference,
                    createdAt: new Date()
                }
            });
            console.log(`Refund created for transaction ${transaction.id}`);
            return { success: true, action: 'refunded' };
        }

        if (eventType.includes('CHARGEBACK') || eventType.includes('DISPUTE')) {
            // Chargeback notification
            await prisma.transaction.update({
                where: { id: transaction.id },
                data: {
                    status: 'DISPUTED',
                    metadata: {
                        ...transaction.metadata as any,
                        chargeback: webhookData.metadata
                    }
                }
            });
            console.log(`Transaction ${transaction.id} marked as DISPUTED`);
            return { success: true, action: 'disputed' };
        }

        if (eventType.includes('FAILED') || eventType.includes('REFUSED')) {
            // Payment failure
            await prisma.transaction.update({
                where: { id: transaction.id },
                data: {
                    status: 'FAILED',
                    processedAt: new Date()
                }
            });
            console.log(`Transaction ${transaction.id} marked as FAILED`);
            return { success: true, action: 'failed' };
        }

        console.log(`Unhandled webhook event type: ${eventType}`);
        return { success: false, reason: 'unhandled_event_type' };

    } catch (error: any) {
        console.error('Webhook processing error:', error);
        return { success: false, reason: error.message };
    }
}

export async function logWebhookEvent(data: {
    pspType: string;
    eventType: string;
    pspReference?: string;
    payload: any;
    processed: boolean;
}) {
    try {
        const id = crypto.randomUUID();
        // Use raw SQL to avoid Prisma Client type issues with new schema
        await prisma.$executeRawUnsafe(`
            INSERT INTO "webhook_events" ("id", "pspType", "eventType", "pspReference", "payload", "processed", "createdAt")
            VALUES ($1, $2, $3, $4, $5::jsonb, $6, NOW())
        `, id, data.pspType, data.eventType, data.pspReference || null, JSON.stringify(data.payload), data.processed);
    } catch (error: any) {
        console.error('Failed to log webhook:', error);
    }
}
