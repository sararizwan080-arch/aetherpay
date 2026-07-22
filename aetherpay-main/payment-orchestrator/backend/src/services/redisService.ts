/**
 * Redis Service
 * 
 * Centralized Redis client for:
 * - Distributed Rate Limiting
 * - Caching (PSP tokens, routing rules)
 * - Pub/Sub (if needed for events)
 * - Session storage
 */
import Redis from 'ioredis';
import { logger } from '../utils/logger';

class RedisService {
    private client: any; // Using any to avoid TS namespace issues with ioredis
    private subscriber: any;
    private isConnected = false;

    constructor() {
        const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

        logger.info('[Redis] Initializing connection...');

        this.client = new Redis(redisUrl, {
            maxRetriesPerRequest: 3,
            retryStrategy: (times) => {
                const delay = Math.min(times * 50, 2000);
                return delay;
            },
            reconnectOnError: (err) => {
                const targetError = 'READONLY';
                if (err.message.includes(targetError)) {
                    return true;
                }
                return false;
            }
        });

        this.subscriber = new Redis(redisUrl, {
            maxRetriesPerRequest: null, // Subscribers should keep retrying
        });

        this.setupEventListeners();
    }

    private setupEventListeners() {
        this.client.on('connect', () => {
            this.isConnected = true;
            logger.info('[Redis] Connected successfully');
        });

        this.client.on('error', (err: any) => {
            this.isConnected = false;
            logger.error('[Redis] Connection error', { error: err.message });
        });

        this.client.on('close', () => {
            this.isConnected = false;
            logger.warn('[Redis] Connection closed');
        });
    }

    /**
     * Get the primary Redis client instance
     */
    public getClient(): any {
        return this.client;
    }

    /**
     * Get value from cache with automatic parsing
     */
    public async get<T>(key: string): Promise<T | null> {
        try {
            const data = await this.client.get(key);
            if (!data) return null;
            return JSON.parse(data) as T;
        } catch (error) {
            return null; // Fail safe on cache errors
        }
    }

    /**
     * Set value in cache with TTL
     */
    public async set(key: string, value: any, ttlSeconds: number = 300): Promise<void> {
        try {
            const serialized = JSON.stringify(value);
            await this.client.setex(key, ttlSeconds, serialized);
        } catch (error) {
            logger.error(`[Redis] Failed to set key ${key}`, error);
        }
    }

    /**
     * Delete key from cache
     */
    public async del(key: string): Promise<void> {
        await this.client.del(key);
    }

    /**
     * Graceful shutdown
     */
    public async quit() {
        await this.client.quit();
        await this.subscriber.quit();
        logger.info('[Redis] Connections closed');
    }
}

// Singleton instance
export const redisService = new RedisService();
export default redisService;
