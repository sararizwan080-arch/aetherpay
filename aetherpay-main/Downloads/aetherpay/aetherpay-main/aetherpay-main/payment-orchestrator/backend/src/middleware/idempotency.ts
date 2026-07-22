/**
 * Idempotency Middleware
 * 
 * Prevents duplicate payment processing by checking if a transaction
 * with the same idempotency key already exists.
 * 
 * Usage:
 *   - Client sends `Idempotency-Key: <unique-uuid>` header
 *   - If a transaction with that key exists, return it immediately
 *   - If not, allow the request to proceed
 *   - The transaction service must save the idempotency key on creation
 */
import { Request, Response, NextFunction } from 'express';
import prisma from '../config/db';
import { logger } from '../utils/logger';

/**
 * Idempotency middleware for payment routes
 * 
 * @param options.required - If true, reject requests without idempotency key (default: false)
 */
export function idempotencyMiddleware(options: { required?: boolean } = {}) {
    return async (req: Request, res: Response, next: NextFunction) => {
        const idempotencyKey = req.headers['idempotency-key'] as string;
        const correlationId = (req as any).correlationId || 'unknown';

        // If no idempotency key provided
        if (!idempotencyKey) {
            if (options.required) {
                return res.status(400).json({
                    error: 'Missing Idempotency-Key header',
                    message: 'All payment requests must include an Idempotency-Key header to prevent duplicates'
                });
            }
            // If not required, just proceed without idempotency protection
            return next();
        }

        const merchantId = (req as any).authenticatedMerchantId;

        if (!merchantId) {
            // Auth middleware should have set this, but just in case
            return next();
        }

        try {
            // Check if a transaction with this idempotency key already exists
            const existingTransaction = await prisma.transaction.findFirst({
                where: {
                    idempotencyKey,
                    merchantId
                }
            });

            if (existingTransaction) {
                logger.info(`[Idempotency] Returning cached result for key ${idempotencyKey}`, {
                    correlationId,
                    transactionId: existingTransaction.id
                });

                // Return the header indicating this is a cached response
                res.setHeader('Idempotent-Replayed', 'true');

                // Return the existing transaction
                return res.status(200).json(existingTransaction);
            }

            // Store the key in request for the transaction service to use
            (req as any).idempotencyKey = idempotencyKey;

            logger.debug(`[Idempotency] New key ${idempotencyKey}, proceeding with request`, { correlationId });
            next();

        } catch (error: any) {
            logger.error(`[Idempotency] Error checking idempotency key`, {
                correlationId,
                error: error.message
            });
            // On error, allow the request to proceed (fail-open for availability)
            // In a stricter system, you might want to fail-closed
            next();
        }
    };
}
