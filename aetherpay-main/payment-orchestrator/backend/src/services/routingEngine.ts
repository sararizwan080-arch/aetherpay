/**
 * Routing Engine
 * 
 * Runtime execution of visual routing rules.
 * Evaluates conditions and applies actions for payment routing.
 * 
 * Now includes support for:
 * - Hidden platform PSPs for fallback routing
 * - Payout method preference filtering
 */
import prisma from '../config/db';
import { PrismaClient, Transaction, RoutingRule, PayoutMethod } from '@repo/database';
import { RuleCondition, RuleAction, routingRuleService } from './routingRuleService';
import { platformPspService } from './platformPspService';
import { logger } from '../utils/logger';

// Transaction context for rule evaluation
export interface TransactionContext {
    merchantId: string;
    amount: number;
    currency: string;
    country?: string;
    cardBin?: string;
    cardBrand?: string;       // VISA, MASTERCARD, AMEX
    cardType?: string;        // CREDIT, DEBIT, PREPAID
    customerEmail?: string;
    metadata?: Record<string, string>;
}

// Routing decision result
export interface RoutingDecision {
    matched: boolean;
    ruleId?: string;
    ruleName?: string;
    pspConnectionIds: string[];        // Ordered list of PSPs to try
    actions: RuleAction[];
    blocked: boolean;
    blockReason?: string;
    require3DS: boolean;
    additionalMetadata?: Record<string, string>;
}

class RoutingEngine {
    /**
     * Evaluate all rules and determine routing decision
     * 
     * Falls back to hidden platform PSPs if no merchant rules match,
     * respecting the merchant's payout method preference.
     */
    async evaluate(context: TransactionContext): Promise<RoutingDecision> {
        const startTime = Date.now();

        // Get merchant's payout preference for PSP selection
        const merchant = await prisma.merchant.findUnique({
            where: { id: context.merchantId },
            select: { preferredPayoutMethod: true, country: true, industry: true }
        });

        // Get enabled rules for merchant, ordered by priority
        const rules = await routingRuleService.getEnabledRules(context.merchantId);

        logger.debug('Evaluating routing rules', {
            merchantId: context.merchantId,
            ruleCount: rules.length,
            payoutPreference: merchant?.preferredPayoutMethod
        });

        // Evaluate each rule in priority order
        for (const rule of rules) {
            // Check A/B testing traffic percentage
            if (rule.trafficPercentage < 100) {
                const random = Math.random() * 100;
                if (random > rule.trafficPercentage) {
                    continue; // Skip this rule for this transaction
                }
            }

            const conditions = rule.conditions as unknown as RuleCondition[];
            const actions = rule.actions as unknown as RuleAction[];

            // Check if all conditions match
            if (this.evaluateConditions(conditions, context)) {
                logger.info('Routing rule matched', {
                    ruleId: rule.id,
                    ruleName: rule.name,
                    latencyMs: Date.now() - startTime
                });

                // Record the match (fire and forget)
                routingRuleService.recordMatch(rule.id).catch(() => { });

                // Build decision from actions
                return this.buildDecision(rule, actions);
            }
        }

        // No rules matched - fall back to platform PSPs
        logger.debug('No routing rules matched, using platform PSPs', {
            merchantId: context.merchantId,
            latencyMs: Date.now() - startTime
        });

        // Get platform PSPs filtered by merchant's payout preference
        const platformPsps = await platformPspService.getRoutingCandidates({
            payoutMethod: merchant?.preferredPayoutMethod as PayoutMethod,
            country: merchant?.country ?? context.country,
            industry: merchant?.industry ?? undefined
        });

        // Build default decision with platform PSPs
        const defaultDecision: RoutingDecision = {
            matched: false,
            pspConnectionIds: platformPsps.map((p: any) => p.id),
            actions: [],
            blocked: false,
            require3DS: false,
        };

        if (platformPsps.length === 0) {
            logger.warn('No platform PSPs available for routing', {
                merchantId: context.merchantId,
                payoutMethod: merchant?.preferredPayoutMethod
            });
        } else {
            logger.info('Using platform PSPs for fallback routing', {
                merchantId: context.merchantId,
                pspCount: platformPsps.length,
                payoutMethod: merchant?.preferredPayoutMethod
            });
        }

        return defaultDecision;
    }

    /**
     * Evaluate all conditions (AND logic)
     */
    private evaluateConditions(conditions: RuleCondition[], context: TransactionContext): boolean {
        if (conditions.length === 0) return true; // Empty conditions = always match

        return conditions.every(condition => this.evaluateCondition(condition, context));
    }

    /**
     * Evaluate a single condition
     */
    private evaluateCondition(condition: RuleCondition, context: TransactionContext): boolean {
        const { field, operator, value } = condition;

        // Get the actual value from context
        let actualValue: string | number | undefined;

        switch (field) {
            case 'country':
                actualValue = context.country;
                break;
            case 'currency':
                actualValue = context.currency;
                break;
            case 'amount':
                actualValue = context.amount;
                break;
            case 'cardBin':
                actualValue = context.cardBin;
                break;
            case 'cardBrand':
                actualValue = context.cardBrand;
                break;
            case 'cardType':
                actualValue = context.cardType;
                break;
            case 'customerEmail':
                actualValue = context.customerEmail;
                break;
            case 'metadata':
                // For metadata, value should be "key:expectedValue"
                if (typeof value === 'string' && value.includes(':')) {
                    const [key, expectedValue] = value.split(':');
                    actualValue = context.metadata?.[key];
                    return this.compareValues(operator, actualValue, expectedValue);
                }
                return false;
            default:
                return false;
        }

        return this.compareValues(operator, actualValue, value);
    }

    /**
     * Compare values using operator
     */
    private compareValues(
        operator: string,
        actual: string | number | undefined,
        expected: string | number | string[]
    ): boolean {
        if (actual === undefined) return false;

        switch (operator) {
            case 'eq':
                return String(actual).toLowerCase() === String(expected).toLowerCase();

            case 'neq':
                return String(actual).toLowerCase() !== String(expected).toLowerCase();

            case 'gt':
                return Number(actual) > Number(expected);

            case 'gte':
                return Number(actual) >= Number(expected);

            case 'lt':
                return Number(actual) < Number(expected);

            case 'lte':
                return Number(actual) <= Number(expected);

            case 'in':
                if (Array.isArray(expected)) {
                    return expected.map(v => String(v).toLowerCase())
                        .includes(String(actual).toLowerCase());
                }
                return false;

            case 'contains':
                return String(actual).toLowerCase().includes(String(expected).toLowerCase());

            case 'startsWith':
                return String(actual).toLowerCase().startsWith(String(expected).toLowerCase());

            default:
                return false;
        }
    }

    /**
     * Build routing decision from matched rule actions
     */
    private buildDecision(rule: RoutingRule, actions: RuleAction[]): RoutingDecision {
        const decision: RoutingDecision = {
            matched: true,
            ruleId: rule.id,
            ruleName: rule.name,
            pspConnectionIds: [],
            actions,
            blocked: false,
            require3DS: false,
        };

        for (const action of actions) {
            switch (action.type) {
                case 'route':
                    if (action.pspConnectionId) {
                        decision.pspConnectionIds.push(action.pspConnectionId);
                    }
                    if (action.pspConnectionIds) {
                        decision.pspConnectionIds.push(...action.pspConnectionIds);
                    }
                    break;

                case 'block':
                    decision.blocked = true;
                    decision.blockReason = action.reason ?? 'Blocked by routing rule';
                    break;

                case 'apply3ds':
                    decision.require3DS = true;
                    break;

                case 'addMetadata':
                    if (action.key && action.value) {
                        decision.additionalMetadata = decision.additionalMetadata || {};
                        decision.additionalMetadata[action.key] = action.value;
                    }
                    break;

                case 'retry':
                    // Retry settings are passed in actions for the processor to use
                    break;
            }
        }

        return decision;
    }

    /**
     * Get rule evaluation explanation (for debugging/logging)
     */
    async explain(context: TransactionContext): Promise<{
        rules: Array<{
            id: string;
            name: string;
            priority: number;
            conditionsMatched: boolean;
            trafficIncluded: boolean;
        }>;
        finalDecision: RoutingDecision;
    }> {
        const rules = await routingRuleService.getEnabledRules(context.merchantId);
        const explanations: Array<any> = [];

        for (const rule of rules) {
            const conditions = rule.conditions as unknown as RuleCondition[];
            const conditionsMatched = this.evaluateConditions(conditions, context);
            const trafficIncluded = rule.trafficPercentage >= 100 ||
                Math.random() * 100 <= rule.trafficPercentage;

            explanations.push({
                id: rule.id,
                name: rule.name,
                priority: rule.priority,
                conditionsMatched,
                trafficIncluded,
            });
        }

        const finalDecision = await this.evaluate(context);

        return {
            rules: explanations,
            finalDecision,
        };
    }
}

export const routingEngine = new RoutingEngine();
