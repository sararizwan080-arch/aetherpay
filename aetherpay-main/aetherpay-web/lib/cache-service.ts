/**
 * AetherPay Performance Mesh - Cache Service
 * Provides high-speed in-memory caching with TTL (Time To Live)
 */

interface CacheEntry<T> {
    value: T;
    expiresAt: number;
}

export class CacheService {
    private static instance: CacheService;
    private cache: Map<string, CacheEntry<any>> = new Map();

    private constructor() {
        // Periodic cleanup of expired keys
        setInterval(() => this.cleanup(), 60000);
    }

    static getInstance(): CacheService {
        if (!CacheService.instance) {
            CacheService.instance = new CacheService();
        }
        return CacheService.instance;
    }

    /**
     * Get or Set a value in the cache.
     * @param key Unique key
     * @param fetchFn Function to call if key is missing or expired
     * @param ttlSeconds Seconds to live
     */
    async getOrSet<T>(key: string, fetchFn: () => Promise<T>, ttlSeconds: number): Promise<T> {
        const entry = this.cache.get(key);
        const now = Date.now();

        if (entry && entry.expiresAt > now) {
            return entry.value as T;
        }

        const value = await fetchFn();
        this.cache.set(key, {
            value,
            expiresAt: now + (ttlSeconds * 1000)
        });

        return value;
    }

    set(key: string, value: any, ttlSeconds: number): void {
        this.cache.set(key, {
            value,
            expiresAt: Date.now() + (ttlSeconds * 1000)
        });
    }

    get<T>(key: string): T | null {
        const entry = this.cache.get(key);
        if (entry && entry.expiresAt > Date.now()) {
            return entry.value as T;
        }
        if (entry) this.cache.delete(key);
        return null;
    }

    delete(key: string): void {
        this.cache.delete(key);
    }

    private cleanup() {
        const now = Date.now();
        this.cache.forEach((entry, key) => {
            if (entry.expiresAt <= now) {
                this.cache.delete(key);
            }
        });
    }
}

export const cache = CacheService.getInstance();
