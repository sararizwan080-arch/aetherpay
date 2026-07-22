/**
 * PSP Health API Routes
 * 
 * Endpoints for monitoring PSP health status.
 */
import { Router, Request, Response } from 'express';
import { healthMonitor } from '../services/healthMonitor';
import { logger } from '../utils/logger';

const router = Router();

/**
 * GET /api/health/psp
 * Get health status for all PSPs
 */
router.get('/psp', async (req: Request, res: Response) => {
    try {
        const status = await healthMonitor.getAllStatus();
        res.json({
            status,
            timestamp: new Date().toISOString(),
        });
    } catch (error: any) {
        logger.error('Failed to get PSP health status', { error: error.message });
        res.status(500).json({ error: 'Failed to get PSP health status' });
    }
});

/**
 * GET /api/health/psp/:pspConnectionId
 * Get health status for a specific PSP
 */
router.get('/psp/:pspConnectionId', async (req: Request, res: Response) => {
    try {
        const pspConnectionId = req.params.pspConnectionId as string;
        const status = await healthMonitor.getStatus(pspConnectionId);
        if (!status) {
            return res.json({
                pspConnectionId,
                status: 'UNKNOWN',
                message: 'No health data available',
            });
        }
        res.json(status);
    } catch (error: any) {
        logger.error('Failed to get PSP health status', { error: error.message });
        res.status(500).json({ error: 'Failed to get PSP health status' });
    }
});

/**
 * POST /api/health/psp/filter
 * Filter healthy PSPs from a list
 */
router.post('/psp/filter', async (req: Request, res: Response) => {
    try {
        const { pspConnectionIds } = req.body;
        if (!Array.isArray(pspConnectionIds)) {
            return res.status(400).json({ error: 'pspConnectionIds must be an array' });
        }

        const healthy = await healthMonitor.filterHealthy(pspConnectionIds);
        res.json({
            healthy,
            filtered: pspConnectionIds.filter(id => !healthy.includes(id)),
        });
    } catch (error: any) {
        logger.error('Failed to filter healthy PSPs', { error: error.message });
        res.status(500).json({ error: 'Failed to filter healthy PSPs' });
    }
});

export default router;
