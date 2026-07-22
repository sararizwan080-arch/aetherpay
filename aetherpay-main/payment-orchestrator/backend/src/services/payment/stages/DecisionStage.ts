// @ts-ignore
import { Transaction } from '@repo/database';
import { IPipelineStage, PipelineContext } from '../Pipeline';
import { logger } from '../../../utils/logger';

export class DecisionStage implements IPipelineStage {
    name = 'BusinessDecisionEngine';

    async execute(context: PipelineContext): Promise<PipelineContext> {
        const { fraudResult, transaction, paymentInput } = context;
        const fraudScore = fraudResult?.score ?? 0;
        const transactionAmount = Number(transaction.amount) || 0;

        logger.info(`[PIPELINE] Running Business Decision Engine for TX: ${transaction.id}`);

        // A+ FEATURE: ENTERPRISE WORKFLOW RULES
        // 1. High Velocity / Risk Guard
        if (fraudScore > 80 && transactionAmount > 1000) {
            logger.warn(`[PIPELINE] High Risk + High Value Guard triggered for TX: ${transaction.id}`);
            context.stopPipeline = true;
            context.finalResult = { success: false, status: 'FAILED', error: 'WORKFLOW_BLOCK: HIGH_RISK_HIGH_VALUE' };
            return context;
        }

        // 2. Regional Restrictions
        if (paymentInput.metadata?.country === 'KP' || paymentInput.metadata?.country === 'IR') {
            logger.warn(`[PIPELINE] Sanctioned Region Block for TX: ${transaction.id} (${paymentInput.metadata?.country})`);
            context.stopPipeline = true;
            context.finalResult = { success: false, status: 'FAILED', error: 'SANCTIONS_BLOCK' };
            return context;
        }

        // 3. AMEX Surcharge or Block Policy (Example)
        if (transaction.cardBrand === 'AMEX' && transaction.currency !== 'USD' && transactionAmount < 5) {
            logger.warn(`[PIPELINE] Policy: Low-value International AMEX blocked for TX: ${transaction.id}`);
            context.stopPipeline = true;
            context.finalResult = { success: false, status: 'FAILED', error: 'POLICY_BLOCK: LOW_VALUE_INTL_AMEX' };
            return context;
        }

        return context;
    }
}
