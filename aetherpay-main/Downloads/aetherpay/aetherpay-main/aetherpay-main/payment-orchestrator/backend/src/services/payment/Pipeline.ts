// @ts-ignore
import { Transaction } from '@repo/database';

export interface PipelineContext {
    merchantId: string;
    transaction: Transaction;
    paymentInput: any;
    merchant: any;
    cardBin?: string;
    routingCandidates: any[];
    routingLog: string[];
    fraudResult?: any;
    threeDSResult?: any;
    finalResult?: any;
    successfulCandidate?: any;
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
