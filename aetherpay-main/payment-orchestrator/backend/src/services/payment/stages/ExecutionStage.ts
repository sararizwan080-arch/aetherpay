// @ts-ignore
import { Transaction } from '@repo/database';
import { IPipelineStage, PipelineContext } from '../Pipeline';
import { Container, TYPES } from '../../../infrastructure/Container';
import { logger } from '../../../utils/logger';

export class ExecutionStage implements IPipelineStage {
    name = 'PSPCascadingExecution';

    async execute(context: PipelineContext): Promise<PipelineContext> {
        const pspExecutor = Container.resolve<any>(TYPES.PSPExecutor);
        const { transaction, merchant, routingCandidates } = context;

        logger.info(`[PIPELINE] Starting Cascading Execution for TX: ${transaction.id}`);

        let finalResult: any = { success: false, status: 'FAILED', error: 'No PSP tried' };
        let successfulCandidate: PipelineContext['successfulCandidate'] | undefined = undefined;

        for (let i = 0; i < routingCandidates.length; i++) {
            const candidate = routingCandidates[i];
            context.routingLog.push(candidate.pspType);

            const connection = merchant.pspAccounts.find((c: any) => c.id === candidate.connectionId);
            const metadata = (transaction.metadata ?? {}) as Record<string, unknown>;
            const cardToken = typeof metadata.vaultToken === 'string'
                ? metadata.vaultToken
                : typeof metadata.token === 'string'
                    ? metadata.token
                    : undefined;

            if (!cardToken) {
                logger.warn('[PIPELINE] Missing card token during execution');
                finalResult = { success: false, status: 'FAILED', error: 'Missing payment instrument' };
                break;
            }

            try {
                finalResult = await pspExecutor.execute({
                    id: transaction.id,
                    merchantId: transaction.merchantId,
                    amount: transaction.amount,
                    currency: transaction.currency,
                    orderId: transaction.orderId || null,
                    metadata: {
                        ...(transaction.metadata as any),
                        token: cardToken,
                        // Pass 3DS data if available from previous stage
                        threeDS: context.threeDSResult
                    },
                    createdAt: transaction.createdAt
                }, candidate.pspType, connection);

                // PRE-RETRY INQUIRY (Hardened in Phase 2)
                if (finalResult.error === 'Request timeout') {
                    logger.warn(`[PIPELINE] Timeout at ${candidate.pspType}, checking status...`);
                    const inquiryResult = await pspExecutor.inquiry(transaction.id, candidate.pspType, connection);

                    if (inquiryResult.success) {
                        logger.info(`[PIPELINE] Inquiry SUCCESS for ${transaction.id}. stopping.`);
                        finalResult = inquiryResult;
                    }
                }
            } catch (err: any) {
                logger.error(`[PIPELINE] Trial ${i} failed at ${candidate.pspType}`, { error: err.message });
                finalResult = { success: false, status: 'FAILED', error: err.message };
            }

            if (finalResult.success) {
                successfulCandidate = candidate;
                break;
            }

            // Backoff
            if (i < routingCandidates.length - 1) {
                await new Promise(r => setTimeout(r, Math.min(1000 * Math.pow(2, i), 5000)));
            }
        }

        context.finalResult = finalResult;
        context.successfulCandidate = successfulCandidate;

        return context;
    }
}
