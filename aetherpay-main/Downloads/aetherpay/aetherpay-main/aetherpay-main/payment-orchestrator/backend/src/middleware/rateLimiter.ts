import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import { redisService } from '../services/redisService';
import { logger } from '../utils/logger';

/**
 * Standard API Rate Limiter
 * 
 * 100 requests per minute per IP.
 * Used for general API endpoints.
 */
export const apiRateLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 100, // Limit each IP to 100 requests per windowMs
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    store: new RedisStore({
        // @ts-expect-error - ioredis types mismatch with rate-limit-redis but runtime is compatible
        sendCommand: (...args: string[]) => redisService.getClient().call(...args),
        prefix: 'rl:api:',
    }),
    handler: (req, res) => {
        logger.warn(`[RateLimit] API limit exceeded for IP ${req.ip}`);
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
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    store: new RedisStore({
        // @ts-expect-error - ioredis types mismatch with rate-limit-redis but runtime is compatible
        sendCommand: (...args: string[]) => redisService.getClient().call(...args),
        prefix: 'rl:strict:',
    }),
    handler: (req, res) => {
        logger.warn(`[RateLimit] Strict limit exceeded for IP ${req.ip} on ${req.path}`);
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
 * 5 distinct card attempts per IP per hour.
 * (Custom logic required for distinct card counting, this is basic volume limiting)
 */
export const paymentRateLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 50, // 50 failed/success attempts per hour per IP (generous for legit users, tight for bots)
    standardHeaders: true,
    legacyHeaders: false,
    store: new RedisStore({
        // @ts-expect-error - ioredis types mismatch with rate-limit-redis but runtime is compatible
        sendCommand: (...args: string[]) => redisService.getClient().call(...args),
        prefix: 'rl:payment:',
    }),
    message: 'Too many payment attempts, please try again later.'
});

export const webhookLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 1000,
    store: new RedisStore({
        // @ts-expect-error - ioredis types mismatch
        sendCommand: (...args: string[]) => redisService.getClient().call(...args),
        prefix: 'rl:webhook:',
    })
});

// Export aliases
export const apiLimiter = apiRateLimiter;
export const authLimiter = strictRateLimiter; // Alias strict for auth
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
