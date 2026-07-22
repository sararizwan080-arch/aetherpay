import { Router, Request, Response } from 'express';
import { authenticateMerchant } from '../middleware/authMiddleware';
import { logger } from '../utils/logger';
import VaultService from '../services/vaultService';

const router = Router();

// Protect all vault routes
router.use(authenticateMerchant);

// GET /api/vault/
// List vaulted cards (masked)
router.get('/', async (req: Request, res: Response) => {
    try {
        const merchantId = req.authenticatedMerchantId;

        if (!merchantId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const tokens = await VaultService.listTokens(merchantId);
        res.json({ cards: tokens });
    } catch (error) {
        logger.error('[API] Vault list error', { error: (error as Error).message });
        res.status(500).json({ error: 'Failed to list vault items' });
    }
});

// POST /api/vault/tokenize
// Converts raw card data into a secure token
router.post('/tokenize', async (req: Request, res: Response) => {
    try {
        const merchantId = req.authenticatedMerchantId;

        if (!merchantId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { number, expiry_month, expiry_year, cvc, holder_name } = req.body;

        if (!number || !expiry_month || !expiry_year || !cvc) {
            return res.status(400).json({ error: 'Missing card details' });
        }

        const result = await VaultService.tokenize(merchantId, {
            number,
            expiry_month,
            expiry_year,
            cvc,
            holder_name
        });

        res.status(201).json(result);

    } catch (error) {
        logger.error('[API] Tokenization error', { error: (error as Error).message });
        res.status(500).json({ error: 'Tokenization failed' });
    }
});

export default router;
