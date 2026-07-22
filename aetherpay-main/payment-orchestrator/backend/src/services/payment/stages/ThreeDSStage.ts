// @ts-ignore
import { Transaction } from '@repo/database';
import { IPipelineStage, PipelineContext } from '../Pipeline';
import { threeDSOrchestrator } from '../../threeDSOrchestrator';
import { logger } from '../../../utils/logger';

export class ThreeDSStage implements IPipelineStage {
    name = 'ThreeDSAuthentication';

    async execute(context: PipelineContext): Promise<PipelineContext> {
        const { transaction, paymentInput } = context;

        // 1. Determine if 3DS is required
        const routingWants3DS = context.paymentInput.metadata?.require3DS || false;
        const regionRequiresSCA = threeDSOrchestrator.requiresSCA(paymentInput.metadata?.country || '');

        // A+ Logic: If risk score > threshold, force 3DS even if not legally required
        const highRisk = (context.fraudResult?.score || 0) > 60;

        if (!routingWants3DS && !regionRequiresSCA && !highRisk) {
            logger.info(`[PIPELINE] Skipping 3DS for TX: ${transaction.id}`);
            return context;
        }

        logger.info(`[PIPELINE] Initiating 3DS for TX: ${transaction.id}`, { reason: highRisk ? 'HIGH_RISK' : 'SCA' });

        const result = await threeDSOrchestrator.authenticate({
            merchantId: context.merchantId,
            transactionId: transaction.id,
            amount: Number(transaction.amount),
            currency: transaction.currency,
            cardBin: context.cardBin,
            customerIP: paymentInput.customerIP,
            billingAddress: { country: paymentInput.metadata?.country || 'US' }
        });

        context.threeDSResult = result;

        if (result.action === 'CHALLENGE') {
            logger.info(`[PIPELINE] 3DS Challenge Required for TX: ${transaction.id}`);
            // In a real system, we'd stop the pipeline here and return the challenge URL to the frontend.
            // For now, we flag it.
            context.stopPipeline = true;
        } else if (result.action === 'DECLINE') {
            logger.warn(`[PIPELINE] 3DS Authentication Declined for TX: ${transaction.id}`);
            context.stopPipeline = true;
            context.finalResult = { success: false, status: 'FAILED', error: '3DS_DECLINED' };
        }

        return context;
    }
}
