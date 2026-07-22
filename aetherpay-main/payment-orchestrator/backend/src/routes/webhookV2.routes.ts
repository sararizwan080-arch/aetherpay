/**
 * Dynamic Webhook Routes
 * 
 * Unified webhook endpoint that dynamically verifies webhooks based on the PSP type.
 * When a merchant adds a new PSP connection, they automatically get webhook verification.
 * 
 * Route: POST /api/webhooks/v2/:pspType/:merchantId
 * 
 * The PSP will call this URL with their webhook, and we:
 * 1. Look up the merchant's PSPConnection for that PSP type
 * 2. Decrypt the webhook secret from encrypted credentials
 * 3. Use the registered adapter to verify the signature
 * 4. Process the event if verification passes
 */
import { Router, Request, Response } from 'express';
import { pspRegistry } from '../adapters';
import { getMerchantPSPCredentials } from '../services/pspCredentialsService';
import { processWebhook } from '../services/webhookService';
import { logger } from '../utils/logger';
import { webhookLimiter } from '../middleware/rateLimiter';

const router = Router();

/**
 * GET /api/webhooks/v2/supported
 * Returns list of supported PSP types for webhook verification
 */
router.get('/supported', (req: Request, res: Response) => {
    res.json({
        success: true,
        supportedPSPs: pspRegistry.getSupportedPSPs(),
        webhookUrlFormat: '/api/webhooks/v2/{pspType}/{merchantId}'
    });
});

/**
 * POST /api/webhooks/v2/:pspType/:merchantId
 * 
 * Dynamic webhook endpoint that:
 * 1. Validates the PSP type is supported
 * 2. Looks up merchant's PSP connection
 * 3. Decrypts webhook secret
 * 4. Verifies signature using the appropriate adapter
 * 5. Processes the webhook event
 */
router.post('/:pspType/:merchantId', webhookLimiter, async (req: Request, res: Response) => {
    const pspType = req.params.pspType as string;
    const merchantId = req.params.merchantId as string;
    const correlationId = (req as any).correlationId || 'unknown';

    logger.info(`[Webhook] Received ${pspType} webhook for merchant ${merchantId}`, { correlationId });

    // 1. Check if PSP type is supported
    const adapter = pspRegistry.getAdapter(pspType);
    if (!adapter) {
        logger.warn(`[Webhook] Unsupported PSP type: ${pspType}`, { correlationId });
        return res.status(400).json({
            error: 'Unsupported PSP type',
            supportedPSPs: pspRegistry.getSupportedPSPs()
        });
    }

    try {
        // 2. Get merchant's PSP connection with decrypted credentials
        const pspConnections = await getMerchantPSPCredentials(merchantId, pspType);

        if (pspConnections.length === 0) {
            logger.warn(`[Webhook] No ${pspType} connection found for merchant ${merchantId}`, { correlationId });
            return res.status(404).json({
                error: 'PSP connection not found',
                message: `Merchant ${merchantId} has no ${pspType} connection configured`
            });
        }

        // Use the first matching connection (usually there's only one per PSP type)
        const { connection, credentials } = pspConnections[0];

        // 3. Verify the webhook using the adapter
        const result = await adapter.verifyWebhook(req, credentials);

        if (!result.verified) {
            logger.error(`[Webhook] Verification failed for ${pspType}`, {
                correlationId,
                merchantId,
                error: result.error
            });
            return res.status(401).json({
                error: 'Webhook verification failed',
                details: result.error
            });
        }

        logger.info(`[Webhook] ✅ Verified ${pspType} event: ${result.event}`, {
            correlationId,
            merchantId,
            transactionId: result.transactionId,
            pspReference: result.pspReference
        });

        // 4. Process the webhook event
        if (result.event && result.event !== 'unknown') {
            await processWebhook({
                event: result.event,
                data: {
                    transactionId: result.transactionId,
                    pspReference: result.pspReference,
                    rawPayload: result.rawPayload
                },
                merchantId: result.merchantId || merchantId,
                timestamp: new Date()
            });
        }

        // 5. Respond with success
        res.status(200).json({
            received: true,
            event: result.event,
            correlationId
        });

    } catch (error: any) {
        logger.error(`[Webhook] Error processing ${pspType} webhook`, {
            correlationId,
            merchantId,
            error: error.message,
            stack: error.stack
        });

        res.status(500).json({
            error: 'Webhook processing error',
            correlationId
        });
    }
});

/**
 * Legacy route redirect
 * Redirects old /stripe endpoint to the new unified endpoint
 */
router.post('/stripe-legacy', async (req: Request, res: Response) => {
    // Try to extract merchantId from the Stripe event metadata
    // This is a compatibility shim for old integrations
    let merchantId = 'unknown';

    try {
        const body = Buffer.isBuffer(req.body) ? JSON.parse(req.body.toString()) : req.body;
        merchantId = body?.data?.object?.metadata?.merchantId || 'unknown';
    } catch (e) {
        // Ignore parsing errors
    }

    logger.warn(`[Webhook] Legacy /stripe endpoint called. Please update to /v2/STRIPE/${merchantId}`);

    // For now, return an error directing users to update
    res.status(410).json({
        error: 'Deprecated endpoint',
        message: 'Please update your Stripe webhook URL to /api/webhooks/v2/STRIPE/{merchantId}',
        documentation: '/api/webhooks/v2/supported'
    });
});

export default router;
