import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import { Request, Response } from 'express';
import { redisService } from '../services/infrastructure/redisService';
import { logger } from '../utils/logger';

/**
 * Redis command sender for rate-limit-redis.
 * ioredis .call() is runtime-compatible with SendCommandFn but types differ,
 * so we use a targeted cast rather than blanket @ts-nocheck.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sendCommand = ((...args: string[]) =>
    (redisService.getClient() as any).call(...args)) as any;

/**
 * Standard API Rate Limiter
 * 
 * 100 requests per minute per IP.
 * Used for general API endpoints.
 */
export const apiRateLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    store: new RedisStore({
        sendCommand,
        prefix: 'rl:api:',
    }),
    handler: (_req: Request, res: Response) => {
        logger.warn(`[RateLimit] API limit exceeded for IP ${_req.ip}`);
        res.status(429).json({
            success: false,
            error: 'Too many requests, please try again later.'
        });
    }
});

/**
 * Strict Rate Limiter for Sensitive Endpoints
 * 
 * 10 requests per minute per IP.
 * Used for login, tokenization, and payments.
 */
export const strictRateLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    store: new RedisStore({
        sendCommand,
        prefix: 'rl:strict:',
    }),
    handler: (_req: Request, res: Response) => {
        logger.warn(`[RateLimit] Strict limit exceeded for IP ${_req.ip} on ${_req.path}`);
        res.status(429).json({
            success: false,
            error: 'Rate limit exceeded for sensitive operation.'
        });
    }
});

/**
 * Payment Attempt Limiter
 * 
 * Prevents card stuffing attacks.
 * 50 attempts per IP per hour.
 */
export const paymentRateLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 50,
    standardHeaders: true,
    legacyHeaders: false,
    store: new RedisStore({
        sendCommand,
        prefix: 'rl:payment:',
    }),
    message: 'Too many payment attempts, please try again later.'
});

export const webhookLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 1000,
    store: new RedisStore({
        sendCommand,
        prefix: 'rl:webhook:',
    })
});

// Export aliases
export const apiLimiter = apiRateLimiter;
export const authLimiter = strictRateLimiter;
export const paymentLimiter = paymentRateLimiter;

// Export as default object
export default {
    apiRateLimiter,
    apiLimiter,
    strictRateLimiter,
    authLimiter,
    paymentRateLimiter,
    paymentLimiter,
    webhookLimiter
};
