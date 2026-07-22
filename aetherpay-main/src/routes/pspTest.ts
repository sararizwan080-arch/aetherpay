import express from 'express';
import https from 'https';
import { env } from '../config/env';
import { buildTransactionAuth } from '../utils/transaction';

const router = express.Router();

router.post('/test/transaction', express.json(), async (req, res) => {
    try {
        const auth = buildTransactionAuth();
        const payload = {
            transaction: {
                auth,
                ...req.body.transaction,
            }
        };

        const url = new URL(env.PSP_GATEWAY_URL);

        const data = JSON.stringify(payload);

        const options: https.RequestOptions = {
            hostname: url.hostname,
            port: url.port || 443,
            path: url.pathname + (url.search || ''),
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(data),
            }
        };

        const reqProxy = https.request(options, (resp) => {
            let body = '';
            resp.on('data', (chunk) => { body += chunk; });
            resp.on('end', () => {
                try {
                    const parsed = JSON.parse(body);
                    res.status(resp.statusCode || 200).json(parsed);
                } catch (e) {
                    res.status(resp.statusCode || 200).send(body);
                }
            });
        });

        reqProxy.on('error', (e) => {
            res.status(502).json({ error: 'gateway_error', message: String(e) });
        });

        reqProxy.write(data);
        reqProxy.end();

    } catch (e: any) {
        res.status(500).json({ error: 'internal_error', message: e.message });
    }
});

export default router;
