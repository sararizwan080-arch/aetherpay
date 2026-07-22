// @ts-ignore
import { Transaction } from '@repo/database';
import { IPipelineStage, PipelineContext } from '../Pipeline';
import { Container, TYPES } from '../../../infrastructure/Container';
import { logger } from '../../../utils/logger';
import prisma from '../../../config/db';
import { EVENTS } from '../../../infrastructure/EventBus';

export class FinalizationStage implements IPipelineStage {
    name = 'Finalization';

    async execute(context: PipelineContext): Promise<PipelineContext> {
        const { transaction, finalResult, successfulCandidate, routingLog, cardBin } = context;
        const metricsCollector = Container.resolve<any>(TYPES.MetricsCollector);
        const thompsonSampler = Container.resolve<any>(TYPES.ThompsonSampler);
        const eventBus = Container.resolve<any>(TYPES.EventBus);

        logger.info(`[PIPELINE] Finalizing TX: ${transaction.id}, Status: ${finalResult?.status}`);

        // 1. ATOMIC COMMIT: Update Status + Create Outbox Event
        try {
            await prisma.$transaction(async (tx: any) => {
                const updated = await tx.transaction.update({
                    where: { id: transaction.id },
                    data: {
                        status: finalResult?.status || 'FAILED',
                        pspReference: finalResult?.reference,
                        pspConnectionId: successfulCandidate?.connectionId,
                        processedAt: new Date(),
                        metadata: {
                            ...(transaction.metadata as any),
                            routingLog,
                            finalError: finalResult?.error,
                            fraudScore: context.fraudResult?.score,
                            threeDS: context.threeDSResult?.authenticationStatus
                        }
                    }
                });

                if (finalResult?.success && successfulCandidate) {
                    await tx.outboxEvent.create({
                        data: {
                            aggregateId: transaction.id,
                            type: EVENTS.PAYMENT.COMPLETED,
                            payload: { transaction: updated, result: finalResult, log: routingLog },
                            status: 'PENDING'
                        }
                    });
                }
            });
        } catch (error: any) {
            logger.error('[PIPELINE] Finalization Transaction Failed', { error: error.message });
            throw error;
        }

        // 2. METRICS & ML
        if (successfulCandidate) {
            const latency = Date.now() - transaction.createdAt.getTime();
            metricsCollector.recordTransaction(successfulCandidate.connectionId, finalResult?.success || false, latency, finalResult?.error, cardBin).catch(console.error);

            // Thompson Update
            thompsonSampler.updateModel(
                successfulCandidate.connectionId,
                finalResult?.success || false,
                latency,
                0 // Cost heuristic could be added here
            ).catch((err: any) => logger.warn('ML Model Update Failed', { error: err.message }));
        }

        return context;
    }
}
