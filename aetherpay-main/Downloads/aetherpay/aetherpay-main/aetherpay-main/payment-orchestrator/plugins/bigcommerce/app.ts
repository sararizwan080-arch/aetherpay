/**
 * AetherPay BigCommerce App
 * 
 * Payment provider integration for BigCommerce stores.
 */
import express from 'express';
import crypto from 'crypto';

const app = express();
app.use(express.json());

const AETHERPAY_API_URL = process.env.AETHERPAY_API_URL || 'https://api.aetherpay.io';
const AETHERPAY_API_KEY = process.env.AETHERPAY_API_KEY || '';
const BC_CLIENT_ID = process.env.BC_CLIENT_ID || '';
const BC_CLIENT_SECRET = process.env.BC_CLIENT_SECRET || '';

interface BigCommerceOrder {
    id: number;
    cart_id: string;
    total_inc_tax: string;
    currency_code: string;
    billing_address: {
        first_name: string;
        last_name: string;
        email: string;
        street_1: string;
        city: string;
        state: string;
        country: string;
        zip: string;
    };
}

/**
 * BigCommerce OAuth callback
 */
app.get('/auth/callback', async (req, res) => {
    const { code, scope, context } = req.query;

    try {
        // Exchange code for access token
        const tokenResponse = await fetch('https://login.bigcommerce.com/oauth2/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                client_id: BC_CLIENT_ID,
                client_secret: BC_CLIENT_SECRET,
                code: code as string,
                scope: scope as string,
                grant_type: 'authorization_code',
                redirect_uri: `${process.env.APP_URL}/auth/callback`,
                context: context as string,
            }),
        });

        const tokens = await tokenResponse.json();

        // Store tokens securely (in production, use a database)
        console.log('BigCommerce connected:', tokens);

        res.redirect('/app/settings?installed=true');
    } catch (error) {
        console.error('OAuth error:', error);
        res.status(500).send('Installation failed');
    }
});

/**
 * Payment processing endpoint (called by BigCommerce)
 */
app.post('/payments/process', async (req, res) => {
    const { order, payment } = req.body;

    try {
        // Create payment with AetherPay
        const response = await fetch(`${AETHERPAY_API_URL}/v1/payments`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${AETHERPAY_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                amount: Math.round(parseFloat(order.total_inc_tax) * 100),
                currency: order.currency_code,
                orderId: String(order.id),
                customer: {
                    email: order.billing_address.email,
                    firstName: order.billing_address.first_name,
                    lastName: order.billing_address.last_name,
                },
                billing: {
                    address1: order.billing_address.street_1,
                    city: order.billing_address.city,
                    state: order.billing_address.state,
                    country: order.billing_address.country,
                    zip: order.billing_address.zip,
                },
                paymentMethod: {
                    type: 'token',
                    token: payment.instrument_token,
                },
                metadata: {
                    bigcommerce_order_id: String(order.id),
                    source: 'bigcommerce',
                },
            }),
        });

        const result = await response.json();

        if (!response.ok) {
            return res.status(400).json({
                status: 'error',
                message: result.error?.message || 'Payment failed',
            });
        }

        // Return success to BigCommerce
        res.json({
            status: 'success',
            transaction_id: result.transactionId,
        });

    } catch (error: any) {
        console.error('Payment error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Payment service unavailable',
        });
    }
});

/**
 * Refund endpoint
 */
app.post('/payments/refund', async (req, res) => {
    const { transaction_id, amount } = req.body;

    try {
        const response = await fetch(`${AETHERPAY_API_URL}/v1/payments/${transaction_id}/refund`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${AETHERPAY_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                amount: Math.round(amount * 100),
            }),
        });

        const result = await response.json();

        if (!response.ok) {
            return res.status(400).json({
                success: false,
                message: result.error?.message || 'Refund failed',
            });
        }

        res.json({
            success: true,
            refund_id: result.refundId,
        });

    } catch (error) {
        console.error('Refund error:', error);
        res.status(500).json({
            success: false,
            message: 'Refund service unavailable',
        });
    }
});

/**
 * Webhook handler
 */
app.post('/webhooks/aetherpay', async (req, res) => {
    const signature = req.headers['x-aetherpay-signature'] as string;
    const payload = JSON.stringify(req.body);

    // Verify signature
    const expectedSig = crypto
        .createHmac('sha256', process.env.AETHERPAY_WEBHOOK_SECRET || '')
        .update(payload)
        .digest('hex');

    if (signature !== expectedSig) {
        return res.status(401).send('Invalid signature');
    }

    const event = req.body;

    switch (event.type) {
        case 'payment.success':
            // Update BigCommerce order status
            console.log('Payment successful:', event.data.transactionId);
            break;
        case 'payment.failed':
            console.log('Payment failed:', event.data);
            break;
        case 'refund.success':
            console.log('Refund successful:', event.data.refundId);
            break;
    }

    res.status(200).send('OK');
});

/**
 * Settings page
 */
app.get('/app/settings', (req, res) => {
    res.send(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>AetherPay Settings</title>
            <style>
                body { font-family: system-ui; padding: 40px; max-width: 600px; margin: 0 auto; }
                h1 { color: #6366f1; }
                .field { margin-bottom: 20px; }
                label { display: block; margin-bottom: 8px; font-weight: 500; }
                input { width: 100%; padding: 10px; border: 1px solid #d1d5db; border-radius: 6px; }
                button { background: #6366f1; color: white; border: none; padding: 12px 24px; border-radius: 6px; cursor: pointer; }
            </style>
        </head>
        <body>
            <h1>AetherPay Settings</h1>
            <form action="/app/settings" method="POST">
                <div class="field">
                    <label>API Key</label>
                    <input type="password" name="api_key" placeholder="sk_live_..." />
                </div>
                <div class="field">
                    <label>Webhook Secret</label>
                    <input type="password" name="webhook_secret" placeholder="whsec_..." />
                </div>
                <button type="submit">Save Settings</button>
            </form>
        </body>
        </html>
    `);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`AetherPay BigCommerce app running on port ${PORT}`);
});

export default app;
