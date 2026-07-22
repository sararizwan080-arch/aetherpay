import { logger } from '../../utils/logger';
import { RoutingContext } from '../routing/routingService';
import { Workflow, WorkflowStep } from '@repo/database';

// Helper types for JSON fields
interface StepConfig {
    rule?: {
        field: string;
        operator: string;
        value: any;
    };
    target?: string;
}

interface StepBranches {
    true?: string;
    false?: string;
    [key: string]: string | undefined;
}

/**
 * Workflow Engine
 * Executes dynamic routing logic defined in the database.
 */
export class WorkflowEngine {

    /**
     * Execute a workflow for a given context
     */
    async execute(workflow: Workflow & { steps: WorkflowStep[] }, context: RoutingContext): Promise<string | null> {
        // Find start step (convention: stepId 'start' or first created?)
        // Better: Workflow model should have 'startStepId' or we assume first in array if not sorted.
        // For now, let's look for a step with stepId 'start' or take the first one.

        let currentStep: WorkflowStep | undefined = workflow.steps.find(s => s.stepId === 'start') || workflow.steps[0];
        const stepsMap = new Map(workflow.steps.map(s => [s.stepId, s]));

        logger.info(`[WorkflowEngine] Starting execution of ${workflow.name} for request`, { merchantId: context.merchantId });

        if (!currentStep) {
            logger.warn(`[WorkflowEngine] No steps found in workflow ${workflow.id}`);
            return null;
        }

        const MAX_STEPS = 50; // Prevention against infinite loops
        let stepCount = 0;

        while (currentStep && stepCount < MAX_STEPS) {
            stepCount++;
            logger.debug(`[WorkflowEngine] Executing step ${currentStep.stepId} (${currentStep.type})`);

            const config = currentStep.config as StepConfig | null;
            const branches = currentStep.branches as StepBranches | null;

            switch (currentStep.type) {
                case 'CONDITION': // Was 'rule'
                    if (config?.rule && this.evaluateRule(config.rule, context)) {
                        currentStep = branches?.true ? stepsMap.get(branches.true) : undefined;
                    } else {
                        currentStep = branches?.false ? stepsMap.get(branches.false) : undefined;
                    }
                    break;

                case 'ACTION': // Was 'route'
                    if (config?.target) {
                        logger.info(`[WorkflowEngine] Routing to ${config.target}`);
                        return config.target; // Return PSP ID
                    }
                    // If no target, move to next (pass-through action?)
                    currentStep = currentStep.nextStepId ? stepsMap.get(currentStep.nextStepId) : undefined;
                    break;

                case 'SPLIT':
                    // A/B Testing or Random split logic would go here
                    // For now, just follow 'nextStepId'
                    currentStep = currentStep.nextStepId ? stepsMap.get(currentStep.nextStepId) : undefined;
                    break;

                default:
                    logger.warn(`[WorkflowEngine] Unknown step type: ${currentStep.type}`);
                    currentStep = undefined;
            }
        }

        if (stepCount >= MAX_STEPS) {
            logger.error(`[WorkflowEngine] Workflow execution exceeded max steps (Loop detection)`);
        }

        return null; // No route found
    }

    private evaluateRule(rule: { field: string, operator: string, value: any }, context: any): boolean {
        const value = context[rule.field];
        switch (rule.operator) {
            case 'gt': return value > rule.value;
            case 'lt': return value < rule.value;
            case 'eq': return value === rule.value;
            case 'neq': return value !== rule.value;
            case 'contains': return Array.isArray(value) ? value.includes(rule.value) : String(value).includes(rule.value);
            default: return false;
        }
    }
}
