// @ts-ignore
import { Transaction } from '@repo/database';
import { IPipelineStage, PipelineContext } from '../Pipeline';
import { Container, TYPES } from '../../../infrastructure/Container';
import { PluginMesh } from '../../pluginService';
import { logger } from '../../../utils/logger';

export class RiskStage implements IPipelineStage {
    name = 'RiskAssessment';

    async execute(context: PipelineContext): Promise<PipelineContext> {
        const fraudService = Container.resolve<any>(TYPES.FraudService);
        const { paymentInput, transaction } = context;

        logger.info(`[PIPELINE] Running Risk Assessment for TX: ${transaction.id}`);

        // 1. Internal Fraud Service
        const fraudResult = await fraudService.check({
            merchantId: context.merchantId,
            transactionId: transaction.id,
            amount: paymentInput.amount,
            currency: paymentInput.currency,
            customerEmail: paymentInput.customerEmail,
            customerIp: paymentInput.customerIP,
            cardBin: context.cardBin
        });

        context.fraudResult = fraudResult;

        if (fraudResult.action === 'BLOCK') {
            logger.warn(`[PIPELINE] Fraud Block for TX: ${transaction.id}`);
            context.stopPipeline = true;
            return context;
        }

        // 2. Plugin Risk Checks
        const pluginResults = await PluginMesh.runTypedPipeline("RISK", {
            merchantId: context.merchantId,
            amount: paymentInput.amount,
            currency: paymentInput.currency
        });

        const pluginBlock = pluginResults.find(r => r.result.status === "BLOCK");
        if (pluginBlock) {
            logger.warn(`[PIPELINE] Plugin Block for TX: ${transaction.id} by ${pluginBlock.id}`);
            context.stopPipeline = true;
            context.fraudResult = { ...fraudResult, action: 'BLOCK', signals: [{ description: `Plugin Block: ${pluginBlock.id}` }] };
        }

        return context;
    }
}
