import { Router, Request, Response } from 'express';
import { authenticateMerchant } from '../middleware/authMiddleware';
import { logger } from '../utils/logger';
import prisma from '../config/db';
import encryptionService from '../services/encryptionService';
import AuditService from '../services/auditService';

const router = Router();

router.use(authenticateMerchant);

// GET /api/connections
// List all connections with masked credentials
router.get('/', async (req: Request, res: Response) => {
    try {
        const merchantId = req.authenticatedMerchantId;
        const connections = await prisma.pspConnection.findMany({
            where: { merchantId },
            orderBy: { createdAt: 'desc' }
        });

        // Mask credentials
        const masked = connections.map((c: any) => ({
            ...c,
            credentials: { masked: true } // Don't send real keys
        }));

        res.json(masked);
    } catch (error) {
        logger.error('[API] List connections error', { error: (error as Error).message });
        res.status(500).json({ error: 'Failed to list connections' });
    }
});

// POST /api/connections
// Create/Update connection with encrypted credentials
router.post('/', async (req: Request, res: Response) => {
    try {
        const merchantId = req.authenticatedMerchantId;
        const { pspType, name, credentials, isLive } = req.body;

        if (!pspType || !name || !credentials) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Use centralized service to handle encryption and upsert
        // We import dynamically to avoid circular dependency if strictly needed, but static import is fine here
        const { upsertPSPConnection } = await import('../services/pspCredentialsService');

        const connection = await upsertPSPConnection(
            merchantId as string,
            pspType,
            credentials,
            { name, isLive: !!isLive }
        );

        res.status(201).json({
            ...connection,
            credentials: { masked: true }
        });

    } catch (error) {
        logger.error('[API] Create connection error', { error: (error as Error).message });
        res.status(500).json({ error: 'Failed to create connection' });
    }
});

// DELETE /api/connections/:id
router.delete('/:id', async (req: Request, res: Response) => {
    try {
        const merchantId = req.authenticatedMerchantId;
        const id = req.params.id as string;

        const connection = await prisma.pspConnection.findFirst({
            where: { id, merchantId }
        });

        if (!connection) {
            return res.status(404).json({ error: 'Connection not found' });
        }

        await prisma.pspConnection.delete({ where: { id } });

        // Audit Log
        AuditService.logAction({
            merchantId,
            action: 'PSP_CONNECTION_DELETE',
            resource: 'PSPConnection',
            resourceId: id,
            changes: { pspType: connection.pspType, name: connection.name }
        }).catch(err => logger.error('[Audit] Failed to log PSP deletion', err));

        res.json({ success: true });

    } catch (error) {
        logger.error('[API] Delete connection error', { error: (error as Error).message });
        res.status(500).json({ error: 'Failed to delete connection' });
    }
});

export default router;
