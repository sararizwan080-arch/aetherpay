/**
 * Routing Rules API Routes
 * 
 * CRUD endpoints for managing visual routing rules.
 */
import { Router, Request, Response } from 'express';
import { routingRuleService } from '../services/routingRuleService';
import { routingEngine } from '../services/routingEngine';
import { logger } from '../utils/logger';
import AuditService from '../services/auditService';

// Helper to safely get string from query param
const getQueryParam = (param: any): string => {
    if (typeof param === 'string') return param;
    if (Array.isArray(param)) return param[0] as string;
    return '';
};

const router = Router();

/**
 * GET /api/routing/rules
 * Get all routing rules for a merchant
 */
router.get('/rules', async (req: Request, res: Response) => {
    try {
        const merchantId = req.authenticatedMerchantId;
        if (!merchantId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const rules = await routingRuleService.getByMerchant(merchantId);
        res.json({ rules });
    } catch (error: any) {
        logger.error('Failed to get routing rules', { error: error.message });
        res.status(500).json({ error: 'Failed to get routing rules' });
    }
});

/**
 * GET /api/routing/rules/:id
 * Get a single routing rule
 */
router.get('/rules/:id', async (req: Request, res: Response) => {
    try {
        const ruleId = req.params.id as string;
        const rule = await routingRuleService.getById(ruleId);
        if (!rule) {
            return res.status(404).json({ error: 'Rule not found' });
        }
        res.json({ rule });
    } catch (error: any) {
        logger.error('Failed to get routing rule', { error: error.message });
        res.status(500).json({ error: 'Failed to get routing rule' });
    }
});

/**
 * POST /api/routing/rules
 * Create a new routing rule
 */
router.post('/rules', async (req: Request, res: Response) => {
    try {
        const merchantId = req.authenticatedMerchantId;
        if (!merchantId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { name, description, priority, conditions, actions, enabled, trafficPercentage } = req.body;

        if (!name || !conditions || !actions) {
            return res.status(400).json({ error: 'Missing required fields: name, conditions, actions' });
        }

        const rule = await routingRuleService.create({
            merchantId,
            name,
            description,
            priority,
            conditions,
            actions,
            enabled,
            trafficPercentage,
        });

        // Audit Log
        AuditService.logAction({
            merchantId,
            action: 'ROUTING_RULE_CREATE',
            resource: 'RoutingRule',
            resourceId: rule.id,
            changes: { name, enabled, trafficPercentage }
        }).catch(err => logger.error('[Audit] Failed to log rule creation', err));

        res.status(201).json({ rule });
    } catch (error: any) {
        logger.error('Failed to create routing rule', { error: error.message });
        res.status(500).json({ error: 'Failed to create routing rule' });
    }
});

/**
 * PUT /api/routing/rules/:id
 * Update a routing rule
 */
router.put('/rules/:id', async (req: Request, res: Response) => {
    try {
        const { name, description, priority, conditions, actions, enabled, trafficPercentage } = req.body;

        const ruleId = req.params.id as string;
        const rule = await routingRuleService.update(ruleId, {
            name,
            description,
            priority,
            conditions,
            actions,
            enabled,
            trafficPercentage,
        });

        // Audit Log
        AuditService.logAction({
            merchantId: req.authenticatedMerchantId,
            action: 'ROUTING_RULE_UPDATE',
            resource: 'RoutingRule',
            resourceId: ruleId,
            changes: { name, enabled, trafficPercentage }
        }).catch(err => logger.error('[Audit] Failed to log rule update', err));

        res.json({ rule });
    } catch (error: any) {
        logger.error('Failed to update routing rule', { error: error.message });
        res.status(500).json({ error: 'Failed to update routing rule' });
    }
});

/**
 * DELETE /api/routing/rules/:id
 * Delete a routing rule
 */
router.delete('/rules/:id', async (req: Request, res: Response) => {
    try {
        const ruleId = req.params.id as string;
        await routingRuleService.delete(ruleId);

        // Audit Log
        AuditService.logAction({
            merchantId: req.authenticatedMerchantId,
            action: 'ROUTING_RULE_DELETE',
            resource: 'RoutingRule',
            resourceId: ruleId,
            changes: { deleted: true }
        }).catch(err => logger.error('[Audit] Failed to log rule deletion', err));

        res.status(204).send();
    } catch (error: any) {
        logger.error('Failed to delete routing rule', { error: error.message });
        res.status(500).json({ error: 'Failed to delete routing rule' });
    }
});

/**
 * POST /api/routing/rules/:id/toggle
 * Toggle rule enabled state
 */
router.post('/rules/:id/toggle', async (req: Request, res: Response) => {
    try {
        const ruleId = req.params.id as string;
        const rule = await routingRuleService.toggle(ruleId);
        res.json({ rule });
    } catch (error: any) {
        logger.error('Failed to toggle routing rule', { error: error.message });
        res.status(500).json({ error: 'Failed to toggle routing rule' });
    }
});

/**
 * POST /api/routing/rules/:id/duplicate
 * Duplicate a routing rule
 */
router.post('/rules/:id/duplicate', async (req: Request, res: Response) => {
    try {
        const ruleId = req.params.id as string;
        const rule = await routingRuleService.duplicate(ruleId);
        res.status(201).json({ rule });
    } catch (error: any) {
        logger.error('Failed to duplicate routing rule', { error: error.message });
        res.status(500).json({ error: 'Failed to duplicate routing rule' });
    }
});

/**
 * POST /api/routing/reorder
 * Reorder routing rules (update priorities)
 */
router.post('/reorder', async (req: Request, res: Response) => {
    try {
        const merchantId = req.authenticatedMerchantId;
        if (!merchantId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { ruleIds } = req.body;
        if (!Array.isArray(ruleIds)) {
            return res.status(400).json({ error: 'ruleIds must be an array' });
        }

        await routingRuleService.reorder(merchantId, ruleIds);
        res.json({ success: true });
    } catch (error: any) {
        logger.error('Failed to reorder routing rules', { error: error.message });
        res.status(500).json({ error: 'Failed to reorder routing rules' });
    }
});

/**
 * POST /api/routing/evaluate
 * Test rule evaluation (for debugging)
 */
router.post('/evaluate', async (req: Request, res: Response) => {
    try {
        const merchantId = req.authenticatedMerchantId;
        if (!merchantId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { amount, currency, country, cardBin, cardBrand, cardType, customerEmail, metadata } = req.body;

        const context = {
            merchantId,
            amount: Number(amount) || 0,
            currency: currency || 'USD',
            country,
            cardBin,
            cardBrand,
            cardType,
            customerEmail,
            metadata,
        };

        const result = await routingEngine.explain(context);
        res.json(result);
    } catch (error: any) {
        logger.error('Failed to evaluate routing', { error: error.message });
        res.status(500).json({ error: 'Failed to evaluate routing' });
    }
});

export default router;
