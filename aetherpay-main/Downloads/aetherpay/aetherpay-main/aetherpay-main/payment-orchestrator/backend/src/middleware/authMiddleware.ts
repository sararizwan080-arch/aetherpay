import { Request, Response, NextFunction } from 'express';
import { createHash, timingSafeEqual } from 'crypto';
import prisma from '../config/db';
import { logger } from '../utils/logger';

// Constant time delay to prevent timing attacks
const RESPONSE_DELAY_MS = 50;

export async function authenticateMerchant(req: Request, res: Response, next: NextFunction) {
    const startTime = Date.now();

    try {
        const apiKey = req.headers['x-api-key'] as string;

        if (!apiKey) {
            // Normalize response time even for missing key
            await normalizeResponseTime(startTime);
            return res.status(401).json({ error: 'Missing x-api-key header' });
        }

        // 1. Hash the key to compare with DB
        const keyHash = createHash('sha512').update(apiKey).digest('hex');
        const cacheKey = `auth:apikey:${keyHash}`;

        // 2. Lookup Key (Cache First)
        // We import dynamically to avoid circular dependency issues if any, mostly cleanliness
        const { redisService } = await import('../services/redisService');

        let merchantId = await redisService.get<string>(cacheKey);
        let keyId: string | undefined;

        if (!merchantId) {
            // Cache Miss - Hit DB
            const keyRecord = await prisma.apiKey.findUnique({
                where: { keyHash },
                select: { id: true, merchantId: true, expiresAt: true }
            });

            if (!keyRecord) {
                await normalizeResponseTime(startTime);
                return res.status(401).json({ error: 'Invalid API Key' });
            }

            if (keyRecord.expiresAt && keyRecord.expiresAt < new Date()) {
                await normalizeResponseTime(startTime);
                return res.status(401).json({ error: 'API Key Expired' });
            }

            merchantId = keyRecord.merchantId;
            keyId = keyRecord.id;

            // Cache for 5 minutes (high traffic endpoint)
            await redisService.set(cacheKey, merchantId, 300);
        }

        if (!merchantId) throw new Error('Merchant ID missing from cache and DB'); // Should not happen given logic above
        // 3. Attach Merchant Context to Request
        req.authenticatedMerchantId = merchantId;

        // 4. Update last used stats (Async, Fire-and-forget)
        // Only update DB occasionally or if we have the ID from DB lookup to avoid redundant queries
        if (keyId) {
            setImmediate(async () => {
                try {
                    await prisma.apiKey.update({
                        where: { id: keyId },
                        data: { lastUsedAt: new Date() }
                    });
                } catch (err) {
                    // Ignore minor stats update errors
                }
            });
        }

        await normalizeResponseTime(startTime);
        next();
    } catch (error) {
        logger.error('Auth Error:', { error: (error as Error).message });
        await normalizeResponseTime(startTime);
        res.status(500).json({ error: 'Internal Authentication Error' });
    }
}

/**
 * Normalizes response time to prevent timing attacks
 * Ensures all auth responses take at least RESPONSE_DELAY_MS
 */
async function normalizeResponseTime(startTime: number): Promise<void> {
    const elapsed = Date.now() - startTime;
    const remainingDelay = Math.max(0, RESPONSE_DELAY_MS - elapsed);
    if (remainingDelay > 0) {
        await new Promise(resolve => setTimeout(resolve, remainingDelay));
    }
}
