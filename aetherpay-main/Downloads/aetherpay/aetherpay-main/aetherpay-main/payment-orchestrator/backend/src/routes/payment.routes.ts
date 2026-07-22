import { Router, Request, Response, NextFunction } from 'express';
import { processRefund, getTransaction } from '../services/transactionService';
import { authenticateMerchant } from '../middleware/authMiddleware';
import { validate } from '../middleware/validate';
import { PaymentRequestSchema } from '../schemas/app.schema';
import { paymentLimiter } from '../middleware/rateLimiter';
import { idempotencyMiddleware } from '../middleware/idempotency';
import { logger } from '../utils/logger';
import { paymentOrchestrator } from '../services/payment/PaymentOrchestrator';
import { ApplicationError, NotFoundError, BadRequestError } from '../utils/ApplicationError';

const router = Router();

// Apply Auth Middleware to all payment routes
router.use(authenticateMerchant);

// Helper to determine appropriate HTTP status code from error
function getStatusCodeFromError(error: unknown): number {
    if (error instanceof ApplicationError) {
        return error.statusCode;
    }
    // Check for common error patterns
    if (error instanceof Error) {
        const msg = error.message.toLowerCase();
        if (msg.includes('not found')) return 404;
        if (msg.includes('unauthorized') || msg.includes('invalid api key')) return 401;
        if (msg.includes('forbidden') || msg.includes('not allowed')) return 403;
        if (msg.includes('validation') || msg.includes('invalid')) return 400;
        if (msg.includes('rate limit') || msg.includes('too many')) return 429;
    }
    return 500; // Default to server error
}

// POST /api/payments - Process a new payment
// 🛡️ Rate Limit: 10 req/min/IP
// 🛡️ Rate Limit: 10 req/min/IP
// 🛡️ Idempotency: Prevents duplicate charges on retry
router.post('/', paymentLimiter, idempotencyMiddleware(), validate(PaymentRequestSchema), async (req: Request, res: Response) => {
    try {
        const paymentData = req.body;
        // Security: Force merchantId from the authenticated context
        paymentData.merchantId = req.authenticatedMerchantId;

        // Include idempotency key from middleware if present
        if (req.idempotencyKey) {
            paymentData.idempotencyKey = req.idempotencyKey;
        }

        // Use the new Orchestrator directly
        const result = await paymentOrchestrator.process({
            ...paymentData,
            customerIP: req.ip
        });

        res.status(200).json(result);
    } catch (error: unknown) {
        const statusCode = getStatusCodeFromError(error);
        const message = error instanceof Error ? error.message : 'Payment processing failed';

        logger.error('Payment Error', {
            error: message,
            statusCode,
            merchantId: req.authenticatedMerchantId
        });

        // Only expose detailed error messages for client errors (4xx)
        res.status(statusCode).json({
            error: statusCode < 500 ? message : 'Payment processing failed',
            code: statusCode
        });
    }
});

// GET /api/payments/:id - Get transaction details
router.get('/:id', async (req: Request, res: Response) => {
    try {
        // Validate UUID format
        const id = String(req.params.id);
        if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
            return res.status(400).json({ error: 'Invalid transaction ID format' });
        }

        const transaction = await getTransaction(id);
        if (!transaction) {
            return res.status(404).json({ error: 'Transaction not found' });
        }
        res.json(transaction);
    } catch (error: unknown) {
        const statusCode = getStatusCodeFromError(error);
        logger.error('Get Transaction Error', { error: error instanceof Error ? error.message : 'Unknown', id: String(req.params.id) });
        res.status(statusCode).json({ error: 'Failed to fetch transaction' });
    }
});

// POST /api/payments/:id/refund - Process a refund
router.post('/:id/refund', async (req: Request, res: Response) => {
    try {
        const { amount, reason } = req.body;

        // Validate refund amount
        if (!amount || typeof amount !== 'number' || amount <= 0) {
            return res.status(400).json({ error: 'Valid refund amount is required' });
        }

        const refund = await processRefund(String(req.params.id), amount, reason);
        res.status(201).json(refund);
    } catch (error: unknown) {
        const statusCode = getStatusCodeFromError(error);
        const message = error instanceof Error ? error.message : 'Refund failed';

        logger.error('Refund Error', {
            error: message,
            transactionId: req.params.id,
            amount: req.body.amount
        });

        res.status(statusCode).json({
            error: statusCode < 500 ? message : 'Refund processing failed',
            code: statusCode
        });
    }
});

export default router;

