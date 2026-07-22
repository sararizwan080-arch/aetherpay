import express from 'express';
import https from 'https';
import { env } from '../config/env';

const router = express.Router();

router.get('/api/transaction/apm', (_req, res) => {
    res.json({
        status: 'ok',
        message: 'Aetherpay local test gateway is running. Send POST requests to this endpoint with a transaction payload.',
        example: 'POST /api/transaction/apm',
    });
});

// Proxy endpoint that mimics the public Aetherpay URL and forwards to Digicash
router.post('/api/transaction/apm', express.json(), (req, res) => {
    try {
        const target = new URL(env.DIGICASH_GATEWAY_URL);
        const data = JSON.stringify(req.body);

        const options: https.RequestOptions = {
            hostname: target.hostname,
            port: target.port || 443,
            path: target.pathname + (target.search || ''),
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(data),
            }
        };

        const proxyReq = https.request(options, (proxyRes) => {
            let body = '';
            proxyRes.on('data', chunk => body += chunk);
            proxyRes.on('end', () => {
                try {
                    const parsed = JSON.parse(body);
                    res.status(proxyRes.statusCode || 200).json(parsed);
                } catch (e) {
                    res.status(proxyRes.statusCode || 200).send(body);
                }
            });
        });

        proxyReq.on('error', (err) => {
            res.status(502).json({ error: 'proxy_error', message: String(err) });
        });

        proxyReq.write(data);
        proxyReq.end();
    } catch (e: any) {
        res.status(500).json({ error: 'internal_error', message: e.message });
    }
});

export default router;
