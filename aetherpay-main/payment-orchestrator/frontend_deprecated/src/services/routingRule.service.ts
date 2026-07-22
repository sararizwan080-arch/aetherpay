import { prisma } from "@/lib/prisma";
import { Prisma, RoutingRule } from "@prisma/client";

// Condition operators
export type ConditionOperator = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'contains' | 'startsWith';

// Condition definition
export interface RuleCondition {
    field: 'country' | 'currency' | 'amount' | 'cardBin' | 'cardBrand' | 'cardType' | 'customerEmail' | 'metadata' | 'riskScore';
    operator: ConditionOperator;
    value: string | number | string[];
}

// Action types
export type ActionType = 'route' | 'block' | 'apply3ds' | 'addMetadata' | 'retry';

export interface RuleAction {
    type: ActionType;
    pspConnectionId?: string;      // For 'route' action
    pspConnectionIds?: string[];   // For 'route' with fallback
    reason?: string;               // For 'block' action
    key?: string;                  // For 'addMetadata' action
    value?: string;                // For 'addMetadata' action
    maxAttempts?: number;          // For 'retry' action
}

export interface CreateRuleInput {
    merchantId: string;
    name: string;
    description?: string;
    priority?: number;
    conditions: RuleCondition[];
    actions: RuleAction[];
    enabled?: boolean;
    trafficPercentage?: number;
}

export interface UpdateRuleInput {
    name?: string;
    description?: string;
    priority?: number;
    conditions?: RuleCondition[];
    actions?: RuleAction[];
    enabled?: boolean;
    trafficPercentage?: number;
}

class RoutingRuleService {
    /**
     * Create a new routing rule
     */
    async create(input: CreateRuleInput): Promise<RoutingRule> {
        console.log('Creating routing rule', { merchantId: input.merchantId, name: input.name });

        return await prisma.routingRule.create({
            data: {
                merchantId: input.merchantId,
                name: input.name,
                description: input.description,
                priority: input.priority ?? 0,
                conditions: input.conditions as unknown as Prisma.JsonArray,
                actions: input.actions as unknown as Prisma.JsonArray,
                enabled: input.enabled ?? true,
                trafficPercentage: input.trafficPercentage ?? 100,
            },
        });
    }

    /**
     * Get all rules for a merchant (ordered by priority)
     */
    async getByMerchant(merchantId: string): Promise<RoutingRule[]> {
        return prisma.routingRule.findMany({
            where: { merchantId },
            orderBy: { priority: 'desc' },
        });
    }

    /**
     * Get a single rule by ID
     */
    async getById(id: string): Promise<RoutingRule | null> {
        return prisma.routingRule.findUnique({
            where: { id },
        });
    }

    /**
     * Update a routing rule
     */
    async update(id: string, input: UpdateRuleInput): Promise<RoutingRule> {
        console.log('Updating routing rule', { ruleId: id });

        const updateData: Prisma.RoutingRuleUpdateInput = {};

        if (input.name !== undefined) updateData.name = input.name;
        if (input.description !== undefined) updateData.description = input.description;
        if (input.priority !== undefined) updateData.priority = input.priority;
        if (input.conditions !== undefined) updateData.conditions = input.conditions as unknown as Prisma.JsonArray;
        if (input.actions !== undefined) updateData.actions = input.actions as unknown as Prisma.JsonArray;
        if (input.enabled !== undefined) updateData.enabled = input.enabled;
        if (input.trafficPercentage !== undefined) updateData.trafficPercentage = input.trafficPercentage;

        return await prisma.routingRule.update({
            where: { id },
            data: updateData,
        });
    }

    /**
     * Delete a routing rule
     */
    async delete(id: string): Promise<void> {
        await prisma.routingRule.delete({ where: { id } });
    }

    /**
     * Toggle rule enabled state
     */
    async toggle(id: string): Promise<RoutingRule> {
        const rule = await this.getById(id);
        if (!rule) throw new Error('Rule not found');

        return await this.update(id, { enabled: !rule.enabled });
    }
}

export const routingRuleService = new RoutingRuleService();
