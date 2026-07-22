/**
 * AetherPay Routes (DigiCash Backend)
 *
 * Frontend/Merchants call these AetherPay endpoints.
 * Backend communicates with DigiCash payment gateway.
 * DigiCash details are never exposed to the merchant.
 *
 * POST /api/aetherpay/payment          — Create a payment session
 * GET  /api/aetherpay/return/:orderId  — Browser return from payment processor
 * POST /api/aetherpay/webhook          — DigiCash notification receiver
 * GET  /api/aetherpay/status/:orderId  — Merchant polls order status
 */

import { Router, Request, Response } from 'express';
import { digiCashService } from '../services/digicashService';
import { logger } from '../utils/logger';

const router = Router();

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/aetherpay/payment
// Merchant-facing: Create a payment session (via DigiCash backend).
//
// The merchant sends their customer details + amount.
// Backend communicates with DigiCash and returns a checkout URL.
// The merchant redirects their customer to that URL.
// DigiCash branding is hidden; appears as AetherPay to the merchant.
// ─────────────────────────────────────────────────────────────────────────────
router.post('/payment', async (req: Request, res: Response) => {
    try {
        const {
            order_id,
            merchant_reference,
            amount,
            currency,
            customer,
            success_url,
            cancel_url
        } = req.body;

        if (!order_id || !amount || !currency || !customer || !success_url) {
            return res.status(400).json({
                error: 'Missing required fields: order_id, amount, currency, customer, success_url'
            });
        }

        const result = await digiCashService.createPayment({
            orderId: order_id,
            merchantReference: merchant_reference || order_id,
            amount: amount.toString(),
            currency,
            customer: {
                firstName: customer.first_name || customer.name?.split(' ')[0] || 'Unknown',
                lastName: customer.last_name || customer.name?.split(' ').slice(1).join(' ') || 'User',
                email: customer.email,
                phone: customer.phone,
                address: customer.address,
                country: customer.country || 'US',
                state: customer.state,
                city: customer.city,
                postalCode: customer.postal_code,
                ip: customer.ip || req.ip || '0.0.0.0'
            },
            merchantSuccessUrl: success_url,
            merchantCancelUrl: cancel_url
        });

        // Return AetherPay-branded response (DigiCash hidden)
        return res.status(201).json({
            success: true,
            payment: {
                order_id: result.aetherOrderId,
                reference_id: result.aetherpayUid,
                checkout_url: result.checkoutUrl,
                status: result.status,
                amount: result.amount,
                currency: result.currency
            }
        });
    } catch (error: any) {
        logger.error('[AetherPayRoute] Payment creation error', { error: error.message });
        return res.status(500).json({
            error: error.message || 'Payment creation failed',
            success: false
        });
    }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/aetherpay/return/:orderId
// Internal: Customer browser return from payment processor.
//
// After the customer completes payment, they are redirected here.
// We then redirect them to the merchant's original success/cancel URL.
// ─────────────────────────────────────────────────────────────────────────────
router.get('/return/:orderId', (req: Request, res: Response) => {
    try {
        const orderIdParam = req.params.orderId;
        const orderId = Array.isArray(orderIdParam) ? orderIdParam[0] : orderIdParam;
        const queryParams = req.query;

        const { found, merchantUrl } = digiCashService.handleReturn(orderId, queryParams as Record<string, any>);

        if (!found) {
            logger.warn('[AetherPayRoute] Return: Order not found', { orderId });
            return res.status(404).json({
                error: 'Order not found or already processed',
                orderId
            });
        }

        // Redirect the customer back to the merchant's site
        return res.redirect(302, merchantUrl);
    } catch (error: any) {
        logger.error('[AetherPayRoute] Return handling error', { error: error.message });
        return res.status(500).json({
            error: error.message || 'Return processing failed'
        });
    }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/aetherpay/webhook
// Internal: AetherPay posts the final payment result here (server-to-server).
//// ─────────────────────────────────────────────────────────────────────────────
// POST /api/aetherpay/webhook
// Internal: DigiCash posts the final payment result here (server-to-server).
//
// This is our monitoring endpoint. We:
//   1. Parse the DigiCash payload
//   2. Verify the signature
//   3. Log and store the transaction result
//   4. Always return 200 OK so DigiCash stops retrying
// ─────────────────────────────────────────────────────────────────────────────
router.post('/webhook', (req: Request, res: Response) => {
    try {
        // Accept both raw buffer and parsed JSON
        let body = req.body;
        if (Buffer.isBuffer(body)) {
            try { body = JSON.parse(body.toString()); } catch { /* ignore */ }
        }

        const result = digiCashService.parseWebhook(body);

        if (!result) {
            logger.warn('[AetherPayRoute] Webhook ignored — invalid payload');
            return res.status(200).json({ status: 'ignored' }); // Return 200 to stop retries
        }

        logger.info('[AetherPayRoute] Webhook processed', {
            orderId: result.merchantReferenceId,
            digiCashUid: result.uid,
            status: result.status
        });

        // TODO: Fire merchant-facing webhooks, update order status in DB, etc.

        // Always return 200 OK to tell DigiCash "we got it"
        return res.status(200).json({
            status: 'received',
            orderId: result.merchantReferenceId,
            uid: result.uid,
            event: result.status
        });
    } catch (error: any) {
        logger.error('[AetherPayRoute] Webhook error', { error: error.message });
        // Return 200 anyway to stop DigiCash from retrying (we already logged the error)
        return res.status(200).json({
            status: 'error_logged',
            error: error.message
        });
    }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/aetherpay/status/:orderId
// Merchant-facing: Retrieve the current status of a payment order
// ─────────────────────────────────────────────────────────────────────────────
router.get('/status/:orderId', (req: Request, res: Response) => {
    try {
        const { orderId } = req.params;

        // TODO: Query order status from database (extend implementation)
        // For now, return a placeholder
        logger.info('[AetherPayRoute] Status check', { orderId });

        return res.status(200).json({
            orderId,
            status: 'pending', // Placeholder — query DB in production
            message: 'Order status endpoint — implement with database query'
        });
    } catch (error: any) {
        logger.error('[AetherPayRoute] Status check error', { error: error.message });
        return res.status(500).json({
            error: error.message || 'Status check failed'
        });
    }
});

export default router;
