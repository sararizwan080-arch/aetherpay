import cron from 'node-cron';
import Stripe from 'stripe';
import prisma from '../config/db';
import { logger } from '../utils/logger';
import stripeService from './stripeService';
import { platformService } from './platformService';
// import dLocalService from './dLocalService'; // Will be real later

/**
 * Reconciliation Worker
 * Runs every 5 minutes to check for "Stuck" PENDING transactions.
 * If a transaction is PENDING for > 5 mins, we query the PSP.
 */

export function startReconciliationWorker() {
    logger.info('[Cron] 🕒 Reconciliation Worker Started (Every 5 mins)');

    cron.schedule('*/5 * * * *', async () => {
        logger.info('[Cron] 🕵️ Starting Scheduled Reconciliation...');
        try {
            const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

            // 1. Find Stuck Transactions
            const stuckTransactions = await prisma.transaction.findMany({
                where: {
                    status: 'PENDING',
                    createdAt: { lt: fiveMinutesAgo }
                },
                include: { merchant: true }
            });

            if (stuckTransactions.length === 0) {
                logger.info('[Cron] No stuck transactions found.');
                return;
            }

            logger.warn(`[Cron] Found ${stuckTransactions.length} stuck transactions. Processing...`);

            for (const tx of stuckTransactions) {
                await reconcileTransaction(tx);
            }

        } catch (error: unknown) {
            const err = error instanceof Error ? error : new Error(String(error));
            logger.error(`[Cron] ❌ Reconciliation Failed: ${err.message}`);
        }
    });
}

async function reconcileTransaction(tx: any) {
    logger.info(`[Reconcile] Checking TX_${tx.id} (${tx.pspConnectionId || 'No PSP'})`);

    try {
        // If we don't have a PSP Reference, we might have failed BEFORE calling the PSP.
        // In that case, we should probably mark as FAILED (Ghost Request).
        if (!tx.pspReference) {
            logger.info(`[Reconcile] TX_${tx.id} has no PSP Reference. Marking FAILED.`);
            await prisma.transaction.update({
                where: { id: tx.id },
                data: { status: 'FAILED', metadata: { ...tx.metadata as any, failureReason: 'Stale Pending (No PSP Ref)' } }
            });
            return;
        }

        let status = 'PENDING';

        // Check Stripe
        // We need to assume the PSP based on connection or metadata.
        // For now, we infer from pspReference format or connection type.
        // Ideally, we store `pspProvider` enum on Transaction.

        // Pseudo-logic for detection:
        if (tx.pspReference.startsWith('pi_')) {
            // Stripe - Use static import with env key
            // Stripe - Use Platform Key (or should match connection?)
            const stripeKey = await platformService.getStripeSecretKey();
            if (stripeKey) {
                const stripe = new Stripe(stripeKey, { apiVersion: '2025-01-27.acacia' as Stripe.LatestApiVersion });
                const pi = await stripe.paymentIntents.retrieve(tx.pspReference);
                if (pi.status === 'succeeded') status = 'COMPLETED';
                else if (pi.status === 'canceled') status = 'FAILED';
            }
        }
        // else if (tx.pspReference.startsWith('DL_')) { ... check dLocal ... }

        if (status !== 'PENDING') {
            logger.info(`[Reconcile] TX_${tx.id} status updated to ${status}`);
            await prisma.transaction.update({
                where: { id: tx.id },
                data: { status: status as any, processedAt: new Date() }
            });
        } else {
            logger.info(`[Reconcile] TX_${tx.id} is still PENDING at PSP.`);
        }

    } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        logger.error(`[Reconcile] Error checking TX_${tx.id}: ${err.message}`);
    }
}
