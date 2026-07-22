import { Transaction, Merchant, PspConnection } from '@repo/database';
import { PaymentRequestInput } from '../../schemas/payment.schema';
import { FraudCheckResult } from '../risk/fraudService';
import { ThreeDSResult } from '../risk/threeDSOrchestrator';
import { RoutingCandidate } from '../routing/types';

import { PSPExecutionResult } from '../../types';

export interface PipelineContext {
    merchantId: string;
    transaction: Transaction;
    paymentInput: PaymentRequestInput & { merchantId: string };
    merchant: Merchant & {
        pspAccounts: PspConnection[];
    };
    cardBin?: string;
    routingCandidates: RoutingCandidate[];
    routingLog: string[];
    fraudResult?: FraudCheckResult;
    threeDSResult?: ThreeDSResult;
    finalResult?: PSPExecutionResult;
    successfulCandidate?: RoutingCandidate;
    stopPipeline?: boolean;
}

export interface IPipelineStage {
    name: string;
    execute(context: PipelineContext): Promise<PipelineContext>;
}

export class OrchestrationPipeline {
    private stages: IPipelineStage[] = [];

    addStage(stage: IPipelineStage): this {
        this.stages.push(stage);
        return this;
    }

    async execute(initialContext: PipelineContext): Promise<PipelineContext> {
        let context = initialContext;
        for (const stage of this.stages) {
            context = await stage.execute(context);
            if (context.stopPipeline) {
                break;
            }
        }
        return context;
    }
}
