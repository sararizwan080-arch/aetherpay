/**
 * Circuit Breaker Pattern for PSP Connections (Redis-Backed)
 * 
 * Prevents cascading failures when a PSP is down or unresponsive.
 * State is shared across instances via Redis.
 * 
 * States:
 *   - CLOSED: Normal operation, requests go through
 *   - OPEN: PSP is down, requests are rejected immediately
 *   - HALF_OPEN: Testing if PSP has recovered
 */
import { logger } from '../../utils/logger';
import { CircuitBreakerError } from '../../utils/AppError';
import { redisService } from '../infrastructure/redisService';
import { ORCHESTRATION_CONFIG } from '../../config/orchestrationConfig';

export enum CircuitState {
    CLOSED = 'CLOSED',
    OPEN = 'OPEN',
    HALF_OPEN = 'HALF_OPEN'
}

interface CircuitBreakerOptions {
    failureThreshold: number;      // Number of failures before opening
    successThreshold: number;      // Number of successes to close from half-open
    cooldownMs: number;            // Time to wait before half-open
    timeoutMs: number;             // Request timeout
}

interface CircuitStats {
    state: CircuitState;
    failures: number;
    successes: number;
    lastFailureTime: number | null;
    lastSuccessTime: number | null;
}

const DEFAULT_OPTIONS: CircuitBreakerOptions = {
    failureThreshold: ORCHESTRATION_CONFIG.CIRCUIT_BREAKER.FAILURE_THRESHOLD,
    successThreshold: ORCHESTRATION_CONFIG.CIRCUIT_BREAKER.SUCCESS_THRESHOLD,
    cooldownMs: ORCHESTRATION_CONFIG.CIRCUIT_BREAKER.COOLDOWN_MS,
    timeoutMs: ORCHESTRATION_CONFIG.CIRCUIT_BREAKER.TIMEOUT_MS
};

class CircuitBreaker {
    private options: CircuitBreakerOptions;
    private readonly KEY_PREFIX = 'circuit:';

    constructor(options: Partial<CircuitBreakerOptions> = {}) {
        this.options = { ...DEFAULT_OPTIONS, ...options };
    }

    private getKey(pspId: string): string {
        return `${this.KEY_PREFIX}${pspId}`;
    }

    /**
     * Get current circuit state from Redis
     */
    async getState(pspId: string): Promise<CircuitStats> {
        const redis = redisService.getClient();
        const key = this.getKey(pspId);

        const data = await redis.hgetall(key);

        if (!data || Object.keys(data).length === 0) {
            return {
                state: CircuitState.CLOSED,
                failures: 0,
                successes: 0,
                lastFailureTime: null,
                lastSuccessTime: null
            };
        }

        return {
            state: data.state as CircuitState,
            failures: parseInt(data.failures || '0', 10),
            successes: parseInt(data.successes || '0', 10),
            lastFailureTime: data.lastFailureTime ? parseInt(data.lastFailureTime, 10) : null,
            lastSuccessTime: data.lastSuccessTime ? parseInt(data.lastSuccessTime, 10) : null
        };
    }

    // Lua script for atomic state check and transition
    private readonly ATOMIC_CHECK_LUA = `
        local key = KEYS[1]
        local cooldown = tonumber(ARGV[1])
        local now = tonumber(ARGV[2])

        local state = redis.call('HGET', key, 'state')
        
        -- Default to CLOSED if not set
        if not state then
            return 1 -- Allowed
        end

        if state == 'CLOSED' or state == 'HALF_OPEN' then
            return 1 -- Allowed
        end

        if state == 'OPEN' then
            local lastFail = redis.call('HGET', key, 'lastFailureTime')
            if lastFail and (now - tonumber(lastFail) >= cooldown) then
                -- Atomic transition to HALF_OPEN
                redis.call('HSET', key, 'state', 'HALF_OPEN')
                redis.call('HSET', key, 'failures', '0')
                redis.call('HSET', key, 'successes', '0')
                return 1 -- Allowed (Probe initiated)
            end
            return 0 -- Blocked
        end

        return 0 -- Default Blocked
    `;

    /**
     * Check if the circuit allows a request to proceed (Atomic Lua)
     */
    async canExecute(pspId: string): Promise<boolean> {
        const redis = redisService.getClient();
        const key = this.getKey(pspId);
        const result = await redis.eval(
            this.ATOMIC_CHECK_LUA,
            1,
            key,
            this.options.cooldownMs.toString(),
            Date.now().toString()
        );

        return result === 1;
    }

    /**
     * Transition circuit state
     */
    private async transitionState(pspId: string, newState: CircuitState) {
        const redis = redisService.getClient();
        const key = this.getKey(pspId);

        const updates: any = { state: newState };
        if (newState === CircuitState.HALF_OPEN) {
            updates.failures = 0;
            updates.successes = 0;
        } else if (newState === CircuitState.CLOSED) {
            updates.failures = 0;
            updates.successes = 0;
        }

        await redis.hmset(key, updates);
    }

    // Lua script for atomic success recording and state transition
    private readonly RECORD_SUCCESS_LUA = `
        local key = KEYS[1]
        local successThreshold = tonumber(ARGV[1])
        local now = ARGV[2]

        local state = redis.call('HGET', key, 'state')
        if not state then state = 'CLOSED' end

        redis.call('HSET', key, 'lastSuccessTime', now)

        if state == 'HALF_OPEN' then
            local newSuccesses = redis.call('HINCRBY', key, 'successes', 1)
            if newSuccesses >= successThreshold then
                redis.call('HMSET', key, 'state', 'CLOSED', 'failures', '0', 'successes', '0')
                return 'RECOVERED'
            end
            return 'HALF_OPEN'
        end

        return state
    `;

    /**
     * Record a successful request (Atomic via Lua)
     */
    async recordSuccess(pspId: string): Promise<void> {
        const redis = redisService.getClient();
        const key = this.getKey(pspId);
        const result = await redis.eval(
            this.RECORD_SUCCESS_LUA,
            1,
            key,
            this.options.successThreshold.toString(),
            Date.now().toString()
        );

        if (result === 'RECOVERED') {
            logger.info(`[CircuitBreaker] ${pspId} RECOVERED: Circuit is now CLOSED`);
        }
    }

    // Lua script for atomic failure recording and state transition
    private readonly RECORD_FAILURE_LUA = `
        local key = KEYS[1]
        local failureThreshold = tonumber(ARGV[1])
        local now = ARGV[2]

        local state = redis.call('HGET', key, 'state')
        if not state then state = 'CLOSED' end

        redis.call('HSET', key, 'lastFailureTime', now)

        if state == 'HALF_OPEN' then
            redis.call('HMSET', key, 'state', 'OPEN')
            return 'REOPENED'
        elseif state == 'CLOSED' then
            local newFailures = redis.call('HINCRBY', key, 'failures', 1)
            if newFailures >= failureThreshold then
                redis.call('HSET', key, 'state', 'OPEN')
                return 'OPENED:' .. tostring(newFailures)
            end
            return 'FAILURE:' .. tostring(newFailures)
        end

        return 'ALREADY_OPEN'
    `;

    /**
     * Record a failed request (Atomic via Lua)
     */
    async recordFailure(pspId: string, _error?: Error): Promise<void> {
        const redis = redisService.getClient();
        const key = this.getKey(pspId);
        const result = await redis.eval(
            this.RECORD_FAILURE_LUA,
            1,
            key,
            this.options.failureThreshold.toString(),
            Date.now().toString()
        ) as string;

        if (result === 'REOPENED') {
            logger.warn(`[CircuitBreaker] ${pspId} PROBE FAILED: Re-opening circuit`);
        } else if (result.startsWith('OPENED:')) {
            const count = result.split(':')[1];
            logger.error(`[CircuitBreaker] ${pspId} OPENED: Failure threshold reached (${count}/${this.options.failureThreshold})`);
        } else if (result.startsWith('FAILURE:')) {
            const count = result.split(':')[1];
            logger.warn(`[CircuitBreaker] ${pspId} Failure detected (${count}/${this.options.failureThreshold})`);
        }
    }

    /**
     * Execute a function with circuit breaker protection
     */
    async execute<T>(pspId: string, fn: (signal?: AbortSignal) => Promise<T>): Promise<T> {
        const allowed = await this.canExecute(pspId);

        if (!allowed) {
            const stats = await this.getState(pspId);
            logger.warn(`[CircuitBreaker] ${pspId} BLOCKED: Circuit is OPEN`);
            throw new CircuitBreakerError(`PSP ${pspId} is currently unavailable (Circuit state: OPEN)`);
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(new Error('Request timeout')), this.options.timeoutMs);

        try {
            const result = await fn(controller.signal);
            clearTimeout(timeoutId);
            await this.recordSuccess(pspId);
            return result;
        } catch (error: any) {
            clearTimeout(timeoutId);
            const isTimeout = controller.signal.aborted || error.message === 'Request timeout';

            // Record failure in Redis
            await this.recordFailure(pspId, isTimeout ? new Error('Request timeout') : error);

            throw isTimeout ? new Error('Request timeout') : error;
        }
    }

    /**
     * Get all circuit states (for monitoring)
     */
    async getAllStates(): Promise<Record<string, CircuitStats>> {
        const redis = redisService.getClient();
        const keys = await redis.keys(`${this.KEY_PREFIX}*`);
        const states: Record<string, CircuitStats> = {};

        for (const key of keys) {
            const pspId = key.replace(this.KEY_PREFIX, '');
            states[pspId] = await this.getState(pspId);
        }

        return states;
    }

    /**
     * Manually reset a circuit (for admin operations)
     */
    async reset(pspId: string): Promise<void> {
        const redis = redisService.getClient();
        const key = this.getKey(pspId);
        await redis.del(key);
        logger.info(`[CircuitBreaker] ${pspId} manually reset`);
    }
}

// Export singleton instance
export const circuitBreaker = new CircuitBreaker();

// Export class for testing with custom options
export { CircuitBreaker, CircuitBreakerOptions };
