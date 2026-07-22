// @ts-ignore
import { Transaction } from '@repo/database';
import { PaymentRequestInput } from '../../schemas/payment.schema';
import { FraudCheckResult } from '../fraudService';
import { ThreeDSResult } from '../threeDSOrchestrator';

export interface PipelineContext {
    merchantId: string;
    transaction: Transaction;
    paymentInput: PaymentRequestInput & { merchantId: string; cardDetails?: { number?: string }; metadata?: Record<string, string> };
    merchant: {
        id: string;
        name: string;
        pspAccounts: Array<{
            id: string;
            pspType: string;
            credentials: Record<string, unknown>;
            isActive: boolean;
        }>;
    };
    cardBin?: string;
    routingCandidates: Array<{
        pspId: string;
        pspType: string;
        connectionId: string;
        score: number;
        reason: string;
    }>;
    routingLog: string[];
    fraudResult?: FraudCheckResult;
    threeDSResult?: ThreeDSResult;
    finalResult?: {
        success: boolean;
        reference?: string;
        status: string;
        error?: string;
    };
    successfulCandidate?: {
        pspId: string;
        pspType: string;
        connectionId: string;
    };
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
