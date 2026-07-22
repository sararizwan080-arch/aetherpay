/**
 * No-Code Dashboard API Service
 * 
 * Provides APIs for:
 * - Visual routing rule builder
 * - A/B test configuration
 * - Custom report builder
 * 
 * @module services/dashboardApiService
 */
import prisma from '../config/db';
import { PrismaClient, Prisma } from '@repo/database';
import { logger } from '../utils/logger';
import { BadRequestError, NotFoundError } from '../utils/ApplicationError';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface RoutingRuleConfig {
    id?: string;
    name: string;
    priority: number;
    isActive: boolean;
    conditions: RuleCondition[];
    actions: RuleAction[];
}

export interface RuleCondition {
    field: 'amount' | 'currency' | 'country' | 'cardBrand' | 'bin' | 'customerType';
    operator: 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'in' | 'not_in';
    value: string | number | string[];
}

export interface RuleAction {
    type: 'route_to' | 'cascade' | 'block' | 'add_3ds' | 'set_markup';
    pspId?: string;
    cascade?: string[];
    markupPercent?: number;
}

export interface ABTestConfig {
    id?: string;
    name: string;
    isActive: boolean;
    variants: ABVariant[];
    startDate: Date;
    endDate?: Date;
    targetMetric: 'conversion' | 'approval_rate' | 'cost';
}

export interface ABVariant {
    name: string;
    weight: number; // 0-100
    pspId?: string;
    configuration?: Record<string, unknown>;
}

export interface ReportConfig {
    id?: string;
    name: string;
    type: 'transactions' | 'revenue' | 'psp_performance' | 'custom';
    filters: ReportFilter[];
    groupBy?: string[];
    metrics: string[];
    schedule?: 'daily' | 'weekly' | 'monthly';
}

export interface ReportFilter {
    field: string;
    operator: string;
    value: unknown;
}

// ============================================================================
// DASHBOARD API SERVICE
// ============================================================================

export const dashboardApiService = {
    // ========================================================================
    // ROUTING RULES
    // ========================================================================

    async createRoutingRule(merchantId: string, rule: RoutingRuleConfig): Promise<RoutingRuleConfig> {
        logger.info('[Dashboard] Creating routing rule', { merchantId, name: rule.name });

        const created = await prisma.routingRule.create({
            data: {
                merchantId,
                name: rule.name,
                priority: rule.priority,
                enabled: rule.isActive,
                conditions: rule.conditions as any,
                actions: rule.actions as any
            }
        });

        return {
            id: created.id,
            name: created.name,
            priority: created.priority,
            isActive: created.enabled,
            conditions: created.conditions as any,
            actions: created.actions as any
        };
    },

    async updateRoutingRule(merchantId: string, ruleId: string, updates: Partial<RoutingRuleConfig>): Promise<RoutingRuleConfig> {
        const rule = await prisma.routingRule.findFirst({
            where: { id: ruleId, merchantId }
        });

        if (!rule) throw new NotFoundError('Rule not found');

        const updated = await prisma.routingRule.update({
            where: { id: ruleId },
            data: {
                name: updates.name ?? rule.name,
                priority: updates.priority ?? rule.priority,
                enabled: updates.isActive ?? rule.enabled,
                conditions: updates.conditions ? (updates.conditions as any) : rule.conditions,
                actions: updates.actions ? (updates.actions as any) : rule.actions
            }
        });

        return {
            id: updated.id,
            name: updated.name,
            priority: updated.priority,
            isActive: updated.enabled,
            conditions: updated.conditions as any,
            actions: updated.actions as any
        };
    },

    async listRoutingRules(merchantId: string): Promise<RoutingRuleConfig[]> {
        const rules = await prisma.routingRule.findMany({
            where: { merchantId, enabled: true },
            orderBy: { priority: 'asc' }
        });

        return rules.map((r: any) => ({
            id: r.id,
            name: r.name,
            priority: r.priority,
            isActive: r.enabled,
            conditions: r.conditions as any,
            actions: r.actions as any
        }));
    },

    async deleteRoutingRule(merchantId: string, ruleId: string): Promise<boolean> {
        const rule = await prisma.routingRule.findFirst({
            where: { id: ruleId, merchantId }
        });

        if (!rule) throw new NotFoundError('Rule not found');

        await prisma.routingRule.update({
            where: { id: ruleId },
            data: { enabled: false }
        });

        return true;
    },

    // ========================================================================
    // A/B TESTING
    // ========================================================================

    async createABTest(merchantId: string, test: ABTestConfig): Promise<ABTestConfig> {
        logger.info('[Dashboard] Creating A/B test', { merchantId, name: test.name });

        // Validate weights sum to 100
        const totalWeight = test.variants.reduce((sum, v) => sum + v.weight, 0);
        if (totalWeight !== 100) {
            throw new BadRequestError('Variant weights must sum to 100');
        }

        const created = await prisma.aBTest.create({
            data: {
                merchantId,
                name: test.name,
                isActive: test.isActive,
                variants: test.variants as any,
                startDate: test.startDate,
                endDate: test.endDate,
                targetMetric: test.targetMetric
            }
        });

        return {
            id: created.id,
            name: created.name,
            isActive: created.isActive,
            variants: created.variants as any,
            startDate: created.startDate,
            endDate: created.endDate || undefined,
            targetMetric: created.targetMetric as 'conversion' | 'approval_rate' | 'cost'
        };
    },

    async getABTestResults(merchantId: string, testId: string) {
        const test = await prisma.aBTest.findFirst({
            where: { id: testId, merchantId }
        });

        if (!test) throw new NotFoundError('A/B test not found');

        const variants = test.variants as any as ABVariant[];
        const results: Record<string, { transactions: number; success: number; revenue: number }> = {};

        for (const variant of variants) {
            const stats = await prisma.transaction.aggregate({
                where: {
                    merchantId,
                    createdAt: { gte: test.startDate, lte: test.endDate || new Date() },
                    metadata: { path: ['abTestVariant'], equals: variant.name }
                },
                _count: true,
                _sum: { amount: true }
            });

            const successCount = await prisma.transaction.count({
                where: {
                    merchantId,
                    status: 'COMPLETED',
                    createdAt: { gte: test.startDate, lte: test.endDate || new Date() },
                    metadata: { path: ['abTestVariant'], equals: variant.name }
                }
            });

            results[variant.name] = {
                transactions: stats._count,
                success: successCount,
                revenue: Number(stats._sum.amount || 0)
            };
        }

        return {
            testId,
            testName: test.name,
            startDate: test.startDate,
            endDate: test.endDate,
            targetMetric: test.targetMetric,
            variants: variants.map(v => ({
                ...v,
                results: results[v.name],
                conversionRate: results[v.name].transactions > 0
                    ? ((results[v.name].success / results[v.name].transactions) * 100).toFixed(2) + '%'
                    : 'N/A'
            }))
        };
    },

    async stopABTest(merchantId: string, testId: string): Promise<boolean> {
        const test = await prisma.aBTest.findFirst({
            where: { id: testId, merchantId }
        });

        if (!test) throw new NotFoundError('A/B test not found');

        await prisma.aBTest.update({
            where: { id: testId },
            data: { isActive: false, endDate: new Date() }
        });

        return true;
    },

    // ========================================================================
    // CUSTOM REPORTS
    // ========================================================================

    async createReport(merchantId: string, report: ReportConfig): Promise<ReportConfig> {
        const created = await prisma.customReport.create({
            data: {
                merchantId,
                name: report.name,
                type: report.type,
                filters: report.filters as any,
                groupBy: report.groupBy ?? Prisma.JsonNull,
                metrics: report.metrics as any,
                schedule: report.schedule
            }
        });

        return {
            id: created.id,
            name: created.name,
            type: created.type as ReportConfig['type'],
            filters: JSON.parse(created.filters as string),
            groupBy: created.groupBy ? JSON.parse(created.groupBy as string) : undefined,
            metrics: JSON.parse(created.metrics as string),
            schedule: created.schedule as ReportConfig['schedule']
        };
    },

    async runReport(merchantId: string, reportId: string) {
        const report = await prisma.customReport.findFirst({
            where: { id: reportId, merchantId }
        });

        if (!report) throw new NotFoundError('Report not found');

        const filters = JSON.parse(report.filters as string);
        const groupBy = report.groupBy ? JSON.parse(report.groupBy as string) : [];
        const metrics = JSON.parse(report.metrics as string);

        // Build dynamic query (simplified)
        const where: Record<string, unknown> = { merchantId };
        for (const filter of filters) {
            where[filter.field] = filter.value;
        }

        if (groupBy.length > 0) {
            const grouped = await prisma.transaction.groupBy({
                by: groupBy,
                where,
                _count: true,
                _sum: metrics.includes('amount') ? { amount: true } : undefined
            });
            return { type: 'grouped', data: grouped };
        }

        const data = await prisma.transaction.findMany({
            where,
            take: 1000,
            orderBy: { createdAt: 'desc' }
        });

        return { type: 'list', data, count: data.length };
    },

    async listReports(merchantId: string): Promise<ReportConfig[]> {
        const reports = await prisma.customReport.findMany({
            where: { merchantId },
            orderBy: { createdAt: 'desc' }
        });

        return reports.map((r: any) => ({
            id: r.id,
            name: r.name,
            type: r.type as ReportConfig['type'],
            filters: JSON.parse(r.filters as string),
            groupBy: r.groupBy ? JSON.parse(r.groupBy as string) : undefined,
            metrics: JSON.parse(r.metrics as string),
            schedule: r.schedule as ReportConfig['schedule']
        }));
    }
};

export default dashboardApiService;
