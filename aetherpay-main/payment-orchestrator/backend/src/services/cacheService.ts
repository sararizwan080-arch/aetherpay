import Redis from 'ioredis';
import prisma from '../config/db'; // Use singleton
import { logger } from '../utils/logger';

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

const CACHE_TTL = {
    DASHBOARD_STATS: 300, // 5 minutes
    TRANSACTION_LIST: 60, // 1 minute
    PSP_STATUS: 30, // 30 seconds
    MERCHANT_PROFILE: 600, // 10 minutes
};

/**
 * Get cached dashboard stats or compute fresh
 */
export async function getCachedDashboardStats(merchantId: string) {
    const cacheKey = `dashboard:stats:${merchantId}`;

    try {
        // Try cache first
        const cached = await redis.get(cacheKey);
        if (cached) {
            return JSON.parse(cached);
        }
    } catch (error) {
        logger.warn('[Cache] Redis error:', { error });
    }

    // Compute fresh data
    const stats = await computeDashboardStats(merchantId);

    // Cache for 5 minutes
    try {
        await redis.setex(cacheKey, CACHE_TTL.DASHBOARD_STATS, JSON.stringify(stats));
    } catch (error) {
        logger.warn('[Cache] Redis write error:', { error });
    }

    return stats;
}

/**
 * Compute dashboard statistics
 */
async function computeDashboardStats(merchantId: string) {
    const [totalVolume, transactionCount, successRate, activeProviders] = await Promise.all([
        // Total volume
        prisma.transaction.aggregate({
            where: { merchantId, status: 'COMPLETED' },
            _sum: { amount: true },
        }),

        // Transaction count
        prisma.transaction.count({
            where: { merchantId },
        }),

        // Success rate
        prisma.transaction.groupBy({
            by: ['status'],
            where: { merchantId },
            _count: true,
        }),

        // Active PSP count
        prisma.pspConnection.count({
            where: { merchantId, isLive: true },
        }),
    ]);

    const completed = successRate.find((s: any) => s.status === 'COMPLETED')?._count || 0;
    const total = successRate.reduce((sum: number, s: any) => sum + s._count, 0);

    return {
        totalVolume: Number(totalVolume._sum.amount || 0),
        transactionCount,
        successRate: total > 0 ? ((completed / total) * 100).toFixed(2) : 0,
        activeProviders,
    };
}

/**
 * Invalidate cache for merchant
 */
export async function invalidateMerchantCache(merchantId: string) {
    const keys = [
        `dashboard:stats:${merchantId}`,
        `transactions:${merchantId}:*`,
        `merchant:profile:${merchantId}`,
    ];

    try {
        for (const pattern of keys) {
            if (pattern.includes('*')) {
                // Delete keys matching pattern
                const matchingKeys = await redis.keys(pattern);
                if (matchingKeys.length > 0) {
                    await redis.del(...matchingKeys);
                }
            } else {
                await redis.del(pattern);
            }
        }
    } catch (error) {
        logger.warn('[Cache] Invalidation error:', { error });
    }
}

/**
 * Cache transaction list with pagination
 */
export async function getCachedTransactions(
    merchantId: string,
    page: number = 1,
    limit: number = 20,
    filters: any = {}
) {
    const cacheKey = `transactions:${merchantId}:${page}:${limit}:${JSON.stringify(filters)}`;

    try {
        const cached = await redis.get(cacheKey);
        if (cached) {
            return JSON.parse(cached);
        }
    } catch (error) {
        logger.warn('[Cache] Redis error:', { error });
    }

    // Fetch from database
    const transactions = await prisma.transaction.findMany({
        where: {
            merchantId,
            ...filters,
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
    });

    const total = await prisma.transaction.count({
        where: { merchantId, ...filters },
    });

    const result = {
        transactions,
        total,
        page,
        pages: Math.ceil(total / limit),
    };

    // Cache for 1 minute
    try {
        await redis.setex(cacheKey, CACHE_TTL.TRANSACTION_LIST, JSON.stringify(result));
    } catch (error) {
        logger.warn('[Cache] Redis write error:', { error });
    }

    return result;
}

/**
 * Get cache statistics
 */
export async function getCacheStats() {
    try {
        const info = await redis.info('stats');
        const lines = info.split('\r\n');

        const stats: any = {};
        lines.forEach((line: string) => {
            const [key, value] = line.split(':');
            if (key && value) {
                stats[key] = value;
            }
        });

        return {
            hits: parseInt(stats.keyspace_hits || 0),
            misses: parseInt(stats.keyspace_misses || 0),
            hitRate: stats.keyspace_hits && stats.keyspace_misses
                ? ((parseInt(stats.keyspace_hits) / (parseInt(stats.keyspace_hits) + parseInt(stats.keyspace_misses))) * 100).toFixed(2)
                : 0,
        };
    } catch (error) {
        logger.warn('[Cache] Failed to get cache stats:', { error });
        return { hits: 0, misses: 0, hitRate: 0 };
    }
}

export default {
    getCachedDashboardStats,
    invalidateMerchantCache,
    getCachedTransactions,
    getCacheStats,
};
