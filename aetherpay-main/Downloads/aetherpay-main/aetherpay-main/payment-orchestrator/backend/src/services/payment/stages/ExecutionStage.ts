
import { Transaction } from '@repo/database';
import { IPipelineStage, PipelineContext } from '../Pipeline';
import { Container, TYPES } from '../../../infrastructure/Container';
import { logger } from '../../../utils/logger';

import { PSPExecutor } from '../PSPExecutor';
import { PSPExecutionResult } from '../../payment/types';
import { RoutingCandidate } from '../../routing/types';
import { retryEngine } from '../../risk/retryEngine';

const MAX_RETRIES_SAME_PSP = 3;

export class ExecutionStage implements IPipelineStage {
    name = 'PSPCascadingExecution';
    private pspExecutor: PSPExecutor;

    constructor(pspExecutor: PSPExecutor) {
        this.pspExecutor = pspExecutor;
    }

    async execute(context: PipelineContext): Promise<PipelineContext> {
        const { transaction, merchant, routingCandidates } = context;

        logger.info(`[PIPELINE] Starting Cascading Execution for TX: ${transaction.id}`);

        let finalResult: PSPExecutionResult = {
            success: false,
            status: 'FAILED',
            error: { code: 'INIT', message: 'No PSP tried', retryable: true }
        };
        let successfulCandidate: RoutingCandidate | undefined = undefined;

        let sameRetryCount = 0;
        for (let i = 0; i < routingCandidates.length; i++) {
            const candidate = routingCandidates[i];
            context.routingLog.push(candidate.pspType);

            const connection = merchant.pspAccounts.find((c) => c.id === candidate.connectionId);
            if (!connection || !connection.credentials || typeof connection.credentials !== 'object') {
                logger.warn(`[PIPELINE] Invalid credentials for ${candidate.pspType}`);
                continue;
            }

            // Safe access to metadata with casting
            const meta = (transaction.metadata as unknown as Record<string, string>) || {};
            const cardToken = meta.vaultToken || meta.token;

            if (!cardToken) {
                logger.warn('[PIPELINE] Missing card token during execution');
                finalResult = {
                    success: false,
                    status: 'FAILED',
                    error: { code: 'VALIDATION', message: 'Missing payment instrument', retryable: false }
                };
                break;
            }

            try {
                // HARDENED: Safe amount conversion
                const amountVal = typeof transaction.amount === 'object' && 'toNumber' in transaction.amount
                    ? (transaction.amount as any).toNumber()
                    : Number(transaction.amount);

                if (isNaN(amountVal)) throw new Error(`Invalid transaction amount: ${transaction.amount}`);

                const executionConnection = {
                    id: connection.id,
                    pspType: connection.pspType,
                    credentials: connection.credentials as unknown as Record<string, unknown>
                };

                finalResult = await this.pspExecutor.execute({
                    id: transaction.id,
                    merchantId: transaction.merchantId,
                    amount: amountVal,
                    currency: transaction.currency,
                    orderId: transaction.orderId || null,
                    metadata: {
                        ...meta,
                        token: cardToken,
                        // Pass 3DS data if available from previous stage
                        threeDS: context.threeDSResult as any // 3DS result might be complex object
                    },
                    createdAt: transaction.createdAt
                }, candidate.pspType, executionConnection);

                // PRE-RETRY INQUIRY (Hardened in Phase 2)
                if (finalResult.error?.message === 'Request timeout') {
                    logger.warn(`[PIPELINE] Timeout at ${candidate.pspType}, checking status...`);
                    const inquiryResult = await this.pspExecutor.inquiry(transaction.id, candidate.pspType, executionConnection);

                    if (inquiryResult.success) {
                        logger.info(`[PIPELINE] Inquiry SUCCESS for ${transaction.id}. stopping.`);
                        finalResult = inquiryResult;
                    }
                }
            } catch (err: any) {
                const errorMessage = err.message || 'Unknown error';
                logger.error(`[PIPELINE] Execution failed at ${candidate.pspType}`, { error: errorMessage });
                finalResult = {
                    success: false,
                    status: 'FAILED',
                    error: { code: 'EXECUTION', message: errorMessage, retryable: true }
                };

                // --- INTELLIGENT RETRY LOGIC ---
                const retryContext = {
                    transactionId: transaction.id,
                    currentAttempt: i,
                    declineCode: (err as any).declineCode || 'UNKNOWN',
                    declineMessage: errorMessage,
                    pspConnectionId: candidate.connectionId
                };

                const decision = retryEngine.analyze(retryContext);

                logger.info(`[PIPELINE] Retry Decision for ${candidate.pspType}: ${decision.action}`, decision);

                if (decision.action === 'FAIL') {
                    logger.warn(`[PIPELINE] Hard decline detected (${decision.category}). Stopping execution.`);
                    break;
                }

                if (decision.action === 'RETRY_SAME') {
                    if (decision.attemptsRemaining > 0 && sameRetryCount < MAX_RETRIES_SAME_PSP) {
                        sameRetryCount++;
                        logger.info(`[PIPELINE] Retrying same PSP in ${decision.delay}ms (attempt ${sameRetryCount}/${MAX_RETRIES_SAME_PSP})`);
                        await new Promise(r => setTimeout(r, decision.delay));
                        i--;
                        continue;
                    }
                    logger.warn(`[PIPELINE] Max retries (${MAX_RETRIES_SAME_PSP}) reached for ${candidate.pspType}, cascading to next PSP`);
                }

                // Reset same-PSP retry count when moving to next candidate
                sameRetryCount = 0;

                if (decision.action === 'DELAY') {
                    await new Promise(r => setTimeout(r, decision.delay));
                }

                // Default is RETRY_OTHER (Continue loop)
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
