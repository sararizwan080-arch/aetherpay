/**
 * Admin Dashboard API Routes
 * 
 * Provides endpoints for:
 * 1. Merchant Management (Plans, Status)
 * 2. Revenue Analytics (Platform Fees, Commissions)
 * 3. System Health (Orchestrator Stats)
 * 
 * @module routes/admin
 */

import { Router, Request, Response } from 'express';
import prisma from '../config/db';
import { logger } from '../utils/logger';
import { authenticateJWT, requireRole } from '../middleware/auth';

const router = Router();

// Middleware: Admin Auth Check (JWT + RBAC)
router.use(authenticateJWT);
router.use(requireRole('admin'));

// ============================================================================
// MERCHANT MANAGEMENT
// ============================================================================

import { AdminQuerySchema } from '../schemas/app.schema';
import { validate } from '../middleware/validation';

/**
 * GET /api/admin/merchants
 * List all merchants with their plan and status
 */
router.get('/merchants', validate(AdminQuerySchema), async (req: Request, res: Response) => {
    try {
        const merchants = await prisma.merchant.findMany({
            include: {
                _count: {
                    select: { transactions: true }
                },
                planDetails: true
            },
            orderBy: { createdAt: 'desc' },
            take: 50
        });

        const formatted = merchants.map((m: any) => ({
            id: m.id,
            name: m.name,
            email: m.email,
            status: m.status,
            plan: m.plan,
            transactionsCount: m._count.transactions,
            joinedAt: m.createdAt
        }));

        res.json(formatted);
    } catch (error) {
        logger.error('Admin Merchant List Error', { error });
        res.status(500).json({ error: 'Failed to fetch merchants' });
    }
});

// ============================================================================
// REVENUE ANALYTICS (The "Money" Dashboard)
// ============================================================================

/**
 * GET /api/admin/revenue
 * Overview of platform revenue stats
 */
router.get('/revenue', async (req: Request, res: Response) => {
    try {
        // Aggregate total revenue
        const totalStats = await prisma.platformRevenue.aggregate({
            _sum: {
                platformFee: true,
                routingFee: true,
                recoveryShare: true,
                totalRevenue: true
            },
            _count: {
                transactionId: true
            }
        });

        // Get daily trend (last 30 days)
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const revenueTrend = await prisma.platformRevenue.groupBy({
            by: ['createdAt'], // Note: Needs date truncation in real SQL (using raw query usually)
            // Using simplified fetch for now since Prisma groupBy date truncation is tricky cross-db
            where: {
                createdAt: { gte: thirtyDaysAgo }
            },
            _sum: {
                totalRevenue: true
            }
        });

        res.json({
            summary: {
                totalRevenue: totalStats._sum.totalRevenue || 0,
                platformFees: totalStats._sum.platformFee || 0,
                routingFees: totalStats._sum.routingFee || 0,
                recoveryCommissions: totalStats._sum.recoveryShare || 0,
                monetizedTransactions: totalStats._count.transactionId || 0
            },
            // Note: In a real app we'd group by day here
            trend: revenueTrend.slice(0, 30)
        });
    } catch (error) {
        logger.error('Admin Revenue Stats Error', { error });
        res.status(500).json({ error: 'Failed to fetch revenue stats' });
    }
});

/**
 * GET /api/admin/revenue/merchants
 * Top generating merchants
 */
router.get('/revenue/merchants', async (req: Request, res: Response) => {
    try {
        const topMerchants = await prisma.platformRevenue.groupBy({
            by: ['merchantId'],
            _sum: {
                totalRevenue: true
            },
            orderBy: {
                _sum: {
                    totalRevenue: 'desc'
                }
            },
            take: 10
        });

        // Enrich with names
        const merchantIds = topMerchants.map((t: { merchantId: string }) => t.merchantId);
        const merchantDetails = await prisma.merchant.findMany({
            where: { id: { in: merchantIds } },
            select: { id: true, name: true, plan: true }
        });

        const result = topMerchants.map((t: { merchantId: string; _sum: { totalRevenue: number } }) => {
            const detail = merchantDetails.find((d: { id: string; name: string; plan: string | null }) => d.id === t.merchantId);
            return {
                id: t.merchantId,
                name: detail?.name || 'Unknown',
                plan: detail?.plan,
                revenueGenerated: t._sum.totalRevenue
            };
        });

        res.json(result);
    } catch (error) {
        logger.error('Admin Top Merchants Error', { error });
        res.status(500).json({ error: 'Failed to fetch top merchants' });
    }
});

export default router;
