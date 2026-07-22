/**
 * Smart Retry Engine
 * 
 * Intelligent retry logic based on decline reason codes.
 * Determines whether to retry, cascade to another PSP, or fail.
 */
import prisma from '../config/db';
import { logger } from '../utils/logger';

// Decline categories and their retry behavior
export type RetryAction = 'RETRY_SAME' | 'RETRY_OTHER' | 'FAIL' | 'DELAY';

export interface RetryStrategy {
    category: string;           // Decline category
    patterns: string[];         // Decline code patterns to match
    action: RetryAction;
    maxAttempts: number;
    delayMs?: number;           // Delay before retry
    description: string;        // Human-readable explanation
}

// Default retry strategies based on common decline reasons
const DEFAULT_STRATEGIES: RetryStrategy[] = [
    // Hard declines - don't retry
    {
        category: 'FRAUD',
        patterns: ['fraud', 'stolen', 'lost', 'pickup', 'security_violation'],
        action: 'FAIL',
        maxAttempts: 0,
        description: 'Fraud-related decline - do not retry',
    },
    {
        category: 'INVALID_CARD',
        patterns: ['invalid_card', 'expired', 'invalid_number', 'invalid_expiry'],
        action: 'FAIL',
        maxAttempts: 0,
        description: 'Invalid card data - customer must update payment method',
    },
    {
        category: 'INSUFFICIENT_FUNDS',
        patterns: ['insufficient_funds', 'over_limit', 'credit_limit'],
        action: 'FAIL',
        maxAttempts: 0,
        description: 'Insufficient funds - customer must add funds or use different card',
    },

    // Soft declines - retry with fallback
    {
        category: 'DECLINED',
        patterns: ['do_not_honor', 'generic_decline', 'card_declined'],
        action: 'RETRY_OTHER',
        maxAttempts: 2,
        description: 'Generic decline - try another PSP',
    },
    {
        category: 'PROCESSOR_ERROR',
        patterns: ['processing_error', 'system_error', 'try_again', 'timeout'],
        action: 'RETRY_SAME',
        maxAttempts: 3,
        delayMs: 1000,
        description: 'Temporary processor error - retry same PSP',
    },
    {
        category: 'RATE_LIMITED',
        patterns: ['rate_limit', 'too_many_requests', 'velocity'],
        action: 'DELAY',
        maxAttempts: 2,
        delayMs: 5000,
        description: 'Rate limited - wait and retry',
    },

    // Network issues - retry same
    {
        category: 'NETWORK',
        patterns: ['network_error', 'connectivity', 'unreachable'],
        action: 'RETRY_SAME',
        maxAttempts: 3,
        delayMs: 2000,
        description: 'Network error - retry after delay',
    },

    // 3DS required - don't auto-retry
    {
        category: '3DS_REQUIRED',
        patterns: ['3ds_required', 'authentication_required', 'sca_required'],
        action: 'FAIL',
        maxAttempts: 0,
        description: '3DS authentication required - return to customer',
    },
];

export interface RetryDecision {
    shouldRetry: boolean;
    action: RetryAction;
    category: string;
    reason: string;
    delay: number;
    attemptsRemaining: number;
    useDifferentPSP: boolean;
}

export interface RetryContext {
    transactionId: string;
    currentAttempt: number;
    declineCode?: string;
    declineMessage?: string;
    pspConnectionId: string;
}

class RetryEngine {
    private strategies: RetryStrategy[] = DEFAULT_STRATEGIES;

    /**
     * Analyze decline and determine retry action
     */
    analyze(context: RetryContext): RetryDecision {
        const { currentAttempt, declineCode, declineMessage } = context;

        // Find matching strategy
        const strategy = this.findMatchingStrategy(declineCode, declineMessage);

        if (!strategy) {
            // Unknown decline - try once with different PSP
            logger.warn('Unknown decline code', {
                declineCode,
                declineMessage,
                transactionId: context.transactionId
            });

            return {
                shouldRetry: currentAttempt < 1,
                action: 'RETRY_OTHER',
                category: 'UNKNOWN',
                reason: 'Unknown decline code - trying alternate PSP',
                delay: 0,
                attemptsRemaining: Math.max(0, 1 - currentAttempt),
                useDifferentPSP: true,
            };
        }

        const attemptsRemaining = Math.max(0, strategy.maxAttempts - currentAttempt);
        const shouldRetry = attemptsRemaining > 0;

        logger.info('Retry decision', {
            transactionId: context.transactionId,
            category: strategy.category,
            action: strategy.action,
            shouldRetry,
            attemptsRemaining,
        });

        return {
            shouldRetry,
            action: strategy.action,
            category: strategy.category,
            reason: strategy.description,
            delay: strategy.delayMs ?? 0,
            attemptsRemaining,
            useDifferentPSP: strategy.action === 'RETRY_OTHER',
        };
    }

    /**
     * Find strategy matching the decline code
     */
    private findMatchingStrategy(
        declineCode?: string,
        declineMessage?: string
    ): RetryStrategy | null {
        if (!declineCode && !declineMessage) return null;

        const searchText = `${declineCode ?? ''} ${declineMessage ?? ''}`.toLowerCase();

        for (const strategy of this.strategies) {
            for (const pattern of strategy.patterns) {
                if (searchText.includes(pattern.toLowerCase())) {
                    return strategy;
                }
            }
        }

        return null;
    }

    /**
     * Record retry attempt for analytics
     */
    async recordAttempt(
        transactionId: string,
        attemptNumber: number,
        pspConnectionId: string,
        success: boolean,
        latencyMs: number,
        declineCode?: string,
        declineReason?: string
    ): Promise<void> {
        await prisma.retryAttempt.create({
            data: {
                transactionId,
                attemptNumber,
                pspConnectionId,
                success,
                latencyMs,
                declineCode,
                declineReason,
            },
        });
    }

    /**
     * Get retry history for a transaction
     */
    async getHistory(transactionId: string): Promise<any[]> {
        return prisma.retryAttempt.findMany({
            where: { transactionId },
            orderBy: { attemptNumber: 'asc' },
        });
    }

    /**
     * Get retry analytics for a time period
     */
    async getAnalytics(startDate: Date, endDate: Date): Promise<{
        totalAttempts: number;
        successfulRetries: number;
        failedRetries: number;
        recoveryRate: number;
        byCategory: Record<string, number>;
    }> {
        const attempts = await prisma.retryAttempt.groupBy({
            by: ['success', 'declineCode'],
            _count: true,
            where: {
                createdAt: { gte: startDate, lte: endDate },
                attemptNumber: { gt: 1 }, // Only retries, not first attempts
            },
        });

        const totalAttempts = attempts.reduce((sum: number, a: any) => sum + a._count, 0);
        const successfulRetries = attempts
            .filter((a: any) => a.success)
            .reduce((sum: number, a: any) => sum + a._count, 0);
        const failedRetries = totalAttempts - successfulRetries;

        const byCategory: Record<string, number> = {};
        for (const attempt of attempts) {
            const category = this.findMatchingStrategy(attempt.declineCode ?? '')?.category ?? 'UNKNOWN';
            byCategory[category] = (byCategory[category] ?? 0) + attempt._count;
        }

        return {
            totalAttempts,
            successfulRetries,
            failedRetries,
            recoveryRate: totalAttempts > 0 ? successfulRetries / totalAttempts : 0,
            byCategory,
        };
    }

    /**
     * Add custom retry strategy
     */
    addStrategy(strategy: RetryStrategy): void {
        this.strategies.unshift(strategy); // Add to beginning for priority
    }

    /**
     * Get all strategies (for UI display)
     */
    getStrategies(): RetryStrategy[] {
        return [...this.strategies];
    }
}

export const retryEngine = new RetryEngine();
