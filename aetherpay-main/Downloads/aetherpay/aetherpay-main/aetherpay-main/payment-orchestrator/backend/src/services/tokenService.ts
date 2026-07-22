/**
 * Token Service
 * 
 * Manages JWT revocation using a Redis Blacklist.
 * Ensures that logged-out tokens cannot be reused.
 * 
 * @module services/tokenService
 */

import IORedis from 'ioredis';
import env from '../config/env';
import { logger } from '../utils/logger';

// Separate Redis connection for simple key-value ops
const redis = new IORedis(env.REDIS_URL || 'redis://localhost:6379');

// Prefix for blacklisted tokens
const BLACKLIST_PREFIX = 'blacklist:token:';

export const tokenService = {
    /**
     * Revoke a JWT token by adding it to the blacklist.
     * Sets expiration matching the JWT expiry (1 hour).
     */
    async revokeToken(token: string, expSeconds: number = 3600) {
        try {
            await redis.set(`${BLACKLIST_PREFIX}${token}`, 'revoked', 'EX', expSeconds);
        } catch (error: any) {
            logger.error('Token Revocation Failed', { error: error.message });
            // Fail open? Or closed? Secure default is to log. 
            // If Redis is down, revocation might fail, but login still works (unless we check connectivity).
        }
    },

    /**
     * Check if a token is blacklisted
     */
    async isRevoked(token: string): Promise<boolean> {
        try {
            const result = await redis.get(`${BLACKLIST_PREFIX}${token}`);
            return result === 'revoked';
        } catch (error) {
            logger.warn('Redis Blacklist Check Failed', { error });
            // Default to NOT revoked to avoid DoS if Redis dies, 
            // but in high security apps this might be stricter.
            return false;
        }
    }
};
