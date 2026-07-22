import { Router, Request, Response } from 'express';
import { processWebhook } from '../services/webhookService';
import { logger } from '../utils/logger';
import Stripe from 'stripe';
import { platformService } from '../services/platformService';

const router = Router();

// Stripe Webhook Handler
// POST /api/webhooks/stripe
router.post('/stripe', async (req: Request, res: Response) => {
    const sig = req.headers['stripe-signature'];
    let event: Stripe.Event;

    try {
        const stripeKey = await platformService.getStripeSecretKey();
        const stripeWebhookSecret = await platformService.getStripeWebhookSecret();

        const stripe = new Stripe(stripeKey || 'sk_test_placeholder', {
            apiVersion: '2025-01-27.acacia' as any,
        });

        // 🔒 SECURITY: Verify the signature to prevent spoofing
        if (!sig || !stripeWebhookSecret) {
            // In dev mode without secret, we might skip (BUT unsafe for Prod)
            if (process.env.NODE_ENV === 'production') {
                throw new Error('Missing Stripe Signature or Secret');
            }
            logger.warn('[Webhook] ⚠️ Skipping Signature Verification (Dev Mode)');
            // Check if body is buffer or object
            if (Buffer.isBuffer(req.body)) {
                event = JSON.parse(req.body.toString());
            } else {
                event = req.body;
            }
        } else {
            event = stripe.webhooks.constructEvent(req.body, sig as string, stripeWebhookSecret);
        }
    } catch (err: any) {
        logger.error(`[Webhook] ⛔ Signature Verification Failed: ${err.message}`);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    logger.info(`[Webhook] Verified Stripe Event: ${event.type}`);

    try {
        let result;

        switch (event.type) {
            case 'payment_intent.succeeded':
                const paymentIntent = event.data.object as Stripe.PaymentIntent;
                const transactionId = paymentIntent.metadata?.transactionId;
                const merchantId = paymentIntent.metadata?.merchantId;

                if (!transactionId || !merchantId) {
                    logger.warn('[Webhook] Missing metadata in Stripe event');
                    return res.status(400).send('Missing metadata');
                }

                // Call internal processor
                result = await processWebhook({
                    event: 'payment.success',
                    data: {
                        transactionId,
                        pspReference: paymentIntent.id
                    },
                    merchantId,
                    timestamp: new Date()
                });
                break;

            case 'payment_intent.payment_failed':
                const failedIntent = event.data.object as Stripe.PaymentIntent;
                result = await processWebhook({
                    event: 'payment.failed',
                    data: {
                        transactionId: failedIntent.metadata?.transactionId,
                        error: failedIntent.last_payment_error?.message || 'Payment Failed'
                    },
                    merchantId: failedIntent.metadata?.merchantId || '',
                    timestamp: new Date()
                });
                break;

            default:
                // Just log other events
                logger.debug(`[Webhook] Unhandled Stripe event: ${event.type}`);
                result = { success: true };
        }

        res.json({ received: true });
    } catch (error: any) {
        logger.error(`[Webhook] Error processing Stripe event: ${error.message}`);
        res.status(500).send('Webhook Error');
    }
});

export default router;
