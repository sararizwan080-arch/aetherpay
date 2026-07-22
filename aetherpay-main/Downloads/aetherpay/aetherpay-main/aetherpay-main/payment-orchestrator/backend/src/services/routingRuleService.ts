/**
 * Routing Rule Service
 * 
 * CRUD operations for managing visual routing rules.
 * Part of the no-code routing editor feature.
 */
import prisma from '../config/db';
import { RoutingRule, Prisma } from '@repo/database';
import { logger } from '../utils/logger';
import { redisService } from './redisService';

const CACHE_TTL = 300; // 5 minutes

// Condition operators
export type ConditionOperator = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'contains' | 'startsWith';

// Condition definition
export interface RuleCondition {
    field: 'country' | 'currency' | 'amount' | 'cardBin' | 'cardBrand' | 'cardType' | 'customerEmail' | 'metadata';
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
        logger.info('Creating routing rule', { merchantId: input.merchantId, name: input.name });

        const rule = await prisma.routingRule.create({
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

        // Invalidate cache
        await redisService.del(`routing:rules:${input.merchantId}`);

        logger.info('Routing rule created', { ruleId: rule.id });
        return rule;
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
     * Get enabled rules for a merchant (for runtime execution)
     */
    async getEnabledRules(merchantId: string): Promise<RoutingRule[]> {
        const cacheKey = `routing:rules:${merchantId}`;
        const cached = await redisService.get<RoutingRule[]>(cacheKey);

        if (cached) return cached;

        const rules = await prisma.routingRule.findMany({
            where: {
                merchantId,
                enabled: true,
            },
            orderBy: { priority: 'desc' },
        });

        await redisService.set(cacheKey, rules, CACHE_TTL);
        return rules;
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
        logger.info('Updating routing rule', { ruleId: id });

        const updateData: Prisma.RoutingRuleUpdateInput = {};

        if (input.name !== undefined) updateData.name = input.name;
        if (input.description !== undefined) updateData.description = input.description;
        if (input.priority !== undefined) updateData.priority = input.priority;
        if (input.conditions !== undefined) updateData.conditions = input.conditions as unknown as Prisma.JsonArray;
        if (input.actions !== undefined) updateData.actions = input.actions as unknown as Prisma.JsonArray;
        if (input.enabled !== undefined) updateData.enabled = input.enabled;
        if (input.trafficPercentage !== undefined) updateData.trafficPercentage = input.trafficPercentage;

        const rule = await prisma.routingRule.update({
            where: { id },
            data: updateData,
        });

        await redisService.del(`routing:rules:${rule.merchantId}`);
        return rule;
    }

    /**
     * Delete a routing rule
     */
    async delete(id: string): Promise<void> {
        logger.info('Deleting routing rule', { ruleId: id });
        const rule = await this.getById(id);
        if (rule) {
            await prisma.routingRule.delete({ where: { id } });
            await redisService.del(`routing:rules:${rule.merchantId}`);
        }
    }

    /**
     * Toggle rule enabled state
     */
    async toggle(id: string): Promise<RoutingRule> {
        const rule = await this.getById(id);
        if (!rule) throw new Error('Rule not found');

        const updated = await this.update(id, { enabled: !rule.enabled });
        // update() handles cache invalidation
        return updated;
    }

    /**
     * Duplicate a rule
     */
    async duplicate(id: string): Promise<RoutingRule> {
        const original = await this.getById(id);
        if (!original) throw new Error('Rule not found');

        return this.create({
            merchantId: original.merchantId,
            name: `${original.name} (Copy)`,
            description: original.description ?? undefined,
            priority: original.priority,
            conditions: original.conditions as unknown as RuleCondition[],
            actions: original.actions as unknown as RuleAction[],
            enabled: false, // Duplicates start disabled
            trafficPercentage: original.trafficPercentage,
        });
    }

    /**
     * Record a rule match (for analytics)
     */
    async recordMatch(id: string): Promise<void> {
        await prisma.routingRule.update({
            where: { id },
            data: {
                matchCount: { increment: 1 },
                lastMatchAt: new Date(),
            },
        });
    }

    /**
     * Reorder rules (update priorities)
     */
    async reorder(merchantId: string, ruleIds: string[]): Promise<void> {
        logger.info('Reordering rules', { merchantId, count: ruleIds.length });

        const updates = ruleIds.map((id, index) =>
            prisma.routingRule.update({
                where: { id },
                data: { priority: ruleIds.length - index }, // Higher priority = first in array
            })
        );

        await prisma.$transaction(updates);
        await redisService.del(`routing:rules:${merchantId}`);
    }
}

export const routingRuleService = new RoutingRuleService();
