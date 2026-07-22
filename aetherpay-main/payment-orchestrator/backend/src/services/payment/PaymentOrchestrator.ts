import crypto from 'crypto';
import { Prisma } from '@repo/database';
// @ts-ignore
import { Transaction } from '@repo/database';
import { PaymentRequestInput } from '../../schemas/payment.schema';
import prisma from '../../config/db';
import { logger } from '../../utils/logger';
import { NotFoundError } from '../../utils/AppError';

// Pipeline Imports
import { OrchestrationPipeline, PipelineContext } from './Pipeline';
import { RiskStage } from './stages/RiskStage';
import { RoutingStage } from './stages/RoutingStage';
import { DecisionStage } from './stages/DecisionStage';
import { ThreeDSStage } from './stages/ThreeDSStage';
import { ExecutionStage } from './stages/ExecutionStage';
import { FinalizationStage } from './stages/FinalizationStage';

export class PaymentOrchestrator {
    /**
     * Main entry point: Process a payment request via modular Pipeline
     * A+ ENTERPRISE ARCHITECTURE
     */
    async process(paymentData: PaymentRequestInput & { merchantId: string, cardLast4?: string, cardBrand?: string, customerIP?: string }): Promise<Transaction> {

        // --- Step 1: Pre-Processing & Idempotency ---
        const merchant = await prisma.merchant.findUnique({
            where: { id: paymentData.merchantId },
            include: { pspAccounts: true }
        });
        if (!merchant) throw new NotFoundError("Merchant not found");

        // HARDENED IDEMPOTENCY: Deterministic hash if key is missing
        const idempotencyKey = paymentData.idempotencyKey ||
            crypto.createHash('sha256')
                .update(`${paymentData.merchantId}:${paymentData.orderId || Date.now()}:${paymentData.amount}:${paymentData.currency}`)
                .digest('hex');

        // Check if transaction already exists for this idempotency key
        const existingTx = await prisma.transaction.findUnique({ where: { idempotencyKey } });
        if (existingTx) {
            logger.info(`[ORCHESTRATOR] Idempotency match for key: ${idempotencyKey}. Returning existing TX.`);
            return existingTx;
        }

        // Create Initial Transaction Record (Draft)
        const transaction = await prisma.transaction.create({
            data: {
                merchantId: paymentData.merchantId,
                amount: paymentData.amount, // Simplified, stages can adjust if needed
                currency: paymentData.currency,
                status: 'PENDING',
                idempotencyKey,
                customerEmail: paymentData.customerEmail,
                customerIP: paymentData.customerIP,
                paymentMethod: paymentData.paymentMethod,
                cardLast4: paymentData.cardLast4,
                cardBrand: paymentData.cardBrand,
                orderId: paymentData.orderId,
                metadata: {
                    ...paymentData.metadata,
                    token: paymentData.token
                }
            }
        });

        // --- Step 2: Pipeline Execution ---
        const pipeline = new OrchestrationPipeline();

        pipeline
            .addStage(new RiskStage())
            .addStage(new RoutingStage())
            .addStage(new DecisionStage())
            .addStage(new ThreeDSStage())
            .addStage(new ExecutionStage())
            .addStage(new FinalizationStage());

        const initialContext: PipelineContext = {
            merchantId: paymentData.merchantId,
            transaction,
            paymentInput: paymentData as any, // Cast to avoid metadata Record<string, unknown> vs Record<string, string> mismatch
            merchant: merchant as any, // Pipeline expects a specific shape, casting for now to avoid deep mapping
            cardBin: paymentData.cardDetails?.number?.substring(0, 6) || (paymentData.metadata as any)?.bin,
            routingCandidates: [],
            routingLog: []
        };

        try {
            const finalContext = await pipeline.execute(initialContext);

            // Re-fetch the transaction as it was updated in the Finalization stage
            const resultTx = await prisma.transaction.findUnique({ where: { id: transaction.id } });
            if (!resultTx) throw new Error("Transaction disappeared after pipeline execution");

            return resultTx;
        } catch (error: unknown) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            logger.error('[ORCHESTRATOR] Pipeline Execution Failed', { error: errorMessage, txId: transaction.id });
            return await this.failTransaction(transaction.id, errorMessage, { criticalError: errorMessage });
        }
    }

    private async failTransaction(id: string, reason: string, metadataUpdate: Record<string, unknown>) {
        return prisma.transaction.update({
            where: { id },
            data: {
                status: 'FAILED',
                metadata: { ...metadataUpdate, finalError: reason }
            }
        });
    }
}

export const paymentOrchestrator = new PaymentOrchestrator();
