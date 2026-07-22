import fs from 'fs';
import path from 'path';
import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';

function ensureLogDir(filePath: string) {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

export function transactionLogger(req: Request, res: Response, next: NextFunction) {
    if (!env.LOG_TRANSACTIONS) return next();

    const start = Date.now();
    const chunks: Buffer[] = [];

    const originalWrite = res.write;
    const originalEnd = res.end;

    // capture response body
    // @ts-ignore
    res.write = function (chunk: any) {
        try { chunks.push(Buffer.from(chunk)); } catch (e) { /* ignore */ }
        // @ts-ignore
        return originalWrite.apply(res, arguments);
    };

    // @ts-ignore
    res.end = function (chunk: any) {
        if (chunk) {
            try { chunks.push(Buffer.from(chunk)); } catch (e) { /* ignore */ }
        }
        const body = Buffer.concat(chunks).toString('utf8');
        const duration = Date.now() - start;

        const logEntry = {
            timestamp: new Date().toISOString(),
            method: req.method,
            url: req.originalUrl || req.url,
            duration_ms: duration,
            request: {
                headers: req.headers,
                body: req.body,
            },
            response: {
                statusCode: res.statusCode,
                body: tryParseJson(body),
            }
        };

        try {
            ensureLogDir(env.TRANSACTION_LOG_PATH);
            fs.appendFileSync(env.TRANSACTION_LOG_PATH, JSON.stringify(logEntry) + '\n');
        } catch (e) {
            // don't block on logging failures
            // eslint-disable-next-line no-console
            console.error('Failed to write transaction log', e);
        }

        // @ts-ignore
        return originalEnd.apply(res, arguments);
    };

    return next();
}

function tryParseJson(s: string) {
    try { return JSON.parse(s); } catch { return s; }
}

export default transactionLogger;
