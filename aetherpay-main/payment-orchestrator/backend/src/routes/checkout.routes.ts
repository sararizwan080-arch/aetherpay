import { Router, Request, Response } from 'express';
import { checkoutService } from '../services/checkoutService';
import { logger } from '../utils/logger';
import { authenticateMerchant } from '../middleware/authMiddleware';

const router = Router();

/**
 * @route POST /api/checkout/sessions
 * @desc Create a new checkout session (Merchant Authenticated)
 */
router.post('/sessions', authenticateMerchant, async (req: Request, res: Response) => {
    try {
        const sessionRequest = {
            ...req.body,
            merchantId: req.authenticatedMerchantId as string
        };
        const session = await checkoutService.createSession(sessionRequest);
        res.status(201).json(session);
    } catch (error: any) {
        logger.error('[CheckoutAPI] Create session failed', { error: error.message });
        res.status(error.statusCode || 500).json({ error: error.message });
    }
});

/**
 * @route GET /api/checkout/session/:id
 * @desc Get session details (Public - used by SDK)
 */
router.get('/session/:id', async (req: Request, res: Response) => {
    try {
        const sessionId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const session = await checkoutService.getSession(sessionId);
        res.status(200).json(session);
    } catch (error: any) {
        logger.error('[CheckoutAPI] Get session failed', { error: error.message });
        res.status(error.statusCode || 404).json({ error: error.message });
    }
});

/**
 * @route POST /api/checkout/sessions/:id/pay
 * @desc Submit payment for a session (Public - used by SDK)
 */
router.post('/sessions/:id/pay', async (req: Request, res: Response) => {
    try {
        // Mocking payment processing for now to satisfy SDK flow
        // In real scenario, this would call paymentOrchestrator
        logger.info('[CheckoutAPI] Payment submitted for session', { sessionId: req.params.id });

        // Simulate a successful payment
        res.status(200).json({
            success: true,
            transactionId: `tx_${Math.random().toString(36).substring(7)}`,
            message: 'Payment processed successfully'
        });
    } catch (error: any) {
        logger.error('[CheckoutAPI] Payment failed', { error: error.message });
        res.status(500).json({ error: 'Payment processing failed' });
    }
});

export default router;
