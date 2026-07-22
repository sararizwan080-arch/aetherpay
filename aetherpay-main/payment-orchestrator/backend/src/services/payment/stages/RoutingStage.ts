// @ts-ignore
import { Transaction } from '@repo/database';
import { IPipelineStage, PipelineContext } from '../Pipeline';
import { Container, TYPES } from '../../../infrastructure/Container';
import { logger } from '../../../utils/logger';

export class RoutingStage implements IPipelineStage {
    name = 'SmartRouting';

    async execute(context: PipelineContext): Promise<PipelineContext> {
        const routingService = Container.resolve<any>(TYPES.RoutingService);
        const { paymentInput, transaction } = context;

        logger.info(`[PIPELINE] Determining Routing for TX: ${transaction.id}`);

        const prioritizedCandidates = await routingService.determineRouting({
            merchantId: context.merchantId,
            amount: transaction.amount,
            currency: transaction.currency,
            country: context.paymentInput.metadata?.country,
            cardBrand: context.paymentInput.cardBrand
        });

        context.routingCandidates = prioritizedCandidates.map((c: any) => ({
            connectionId: c.connectionId,
            pspType: c.pspType,
            priority: c.priorityScore,
            estimatedCost: c.estimatedFee
        }));

        if (context.routingCandidates.length === 0) {
            logger.error(`[PIPELINE] No eligible PSPs found for TX: ${transaction.id}`);
            context.stopPipeline = true;
        }

        return context;
    }
}
