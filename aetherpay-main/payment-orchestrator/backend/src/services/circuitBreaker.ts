/**
 * Circuit Breaker Pattern for PSP Connections
 * 
 * Prevents cascading failures when a PSP is down or unresponsive.
 * 
 * States:
 *   - CLOSED: Normal operation, requests go through
 *   - OPEN: PSP is down, requests are rejected immediately
 *   - HALF_OPEN: Testing if PSP has recovered
 * 
 * Transitions:
 *   - CLOSED -> OPEN: When failure threshold is reached
 *   - OPEN -> HALF_OPEN: After cooldown period
 *   - HALF_OPEN -> CLOSED: On successful request
 *   - HALF_OPEN -> OPEN: On failed request
 */
import { logger } from '../utils/logger';
import { CircuitBreakerError } from '../utils/AppError';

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
    totalRequests: number;
    totalFailures: number;
}

const DEFAULT_OPTIONS: CircuitBreakerOptions = {
    failureThreshold: 5,
    successThreshold: 2,
    cooldownMs: 30000,  // 30 seconds
    timeoutMs: 10000    // 10 seconds
};

class CircuitBreaker {
    private circuits: Map<string, CircuitStats> = new Map();
    private options: CircuitBreakerOptions;

    constructor(options: Partial<CircuitBreakerOptions> = {}) {
        this.options = { ...DEFAULT_OPTIONS, ...options };
    }

    private getCircuit(pspId: string): CircuitStats {
        if (!this.circuits.has(pspId)) {
            this.circuits.set(pspId, {
                state: CircuitState.CLOSED,
                failures: 0,
                successes: 0,
                lastFailureTime: null,
                lastSuccessTime: null,
                totalRequests: 0,
                totalFailures: 0
            });
        }
        return this.circuits.get(pspId)!;
    }

    /**
     * Check if the circuit allows a request to proceed
     */
    canExecute(pspId: string): boolean {
        const circuit = this.getCircuit(pspId);

        switch (circuit.state) {
            case CircuitState.CLOSED:
                return true;

            case CircuitState.OPEN:
                // Check if cooldown period has passed
                const now = Date.now();
                if (circuit.lastFailureTime &&
                    now - circuit.lastFailureTime >= this.options.cooldownMs) {
                    circuit.state = CircuitState.HALF_OPEN;
                    circuit.failures = 0;
                    circuit.successes = 0;
                    logger.info(`[CircuitBreaker] ${pspId} transitioning to HALF_OPEN`);
                    return true;
                }
                return false;

            case CircuitState.HALF_OPEN:
                return true;

            default:
                return false;
        }
    }

    /**
     * Record a successful request
     */
    recordSuccess(pspId: string): void {
        const circuit = this.getCircuit(pspId);
        circuit.lastSuccessTime = Date.now();
        circuit.totalRequests++;

        if (circuit.state === CircuitState.HALF_OPEN) {
            circuit.successes++;
            if (circuit.successes >= this.options.successThreshold) {
                circuit.state = CircuitState.CLOSED;
                circuit.failures = 0;
                logger.info(`[CircuitBreaker] ${pspId} is now CLOSED (recovered)`);
            }
        } else {
            // In CLOSED state, reset failure count on success
            circuit.failures = 0;
        }
    }

    /**
     * Record a failed request
     */
    recordFailure(pspId: string, error?: Error): void {
        const circuit = this.getCircuit(pspId);
        circuit.failures++;
        circuit.totalFailures++;
        circuit.totalRequests++;
        circuit.lastFailureTime = Date.now();

        logger.warn(`[CircuitBreaker] ${pspId} failure recorded (${circuit.failures}/${this.options.failureThreshold})`, {
            error: error?.message
        });

        if (circuit.state === CircuitState.HALF_OPEN) {
            // Any failure in half-open goes back to open
            circuit.state = CircuitState.OPEN;
            logger.warn(`[CircuitBreaker] ${pspId} is now OPEN (half-open test failed)`);
        } else if (circuit.failures >= this.options.failureThreshold) {
            circuit.state = CircuitState.OPEN;
            logger.error(`[CircuitBreaker] ${pspId} is now OPEN (threshold reached)`);
        }
    }

    /**
     * Execute a function with circuit breaker protection
     */
    async execute<T>(pspId: string, fn: (signal?: AbortSignal) => Promise<T>): Promise<T> {
        if (!this.canExecute(pspId)) {
            const stats = this.getCircuit(pspId);
            logger.warn(`[CircuitBreaker] ${pspId} circuit is OPEN, rejecting request`);
            throw new CircuitBreakerError(`PSP ${pspId} is currently unavailable (Circuit state: OPEN, last failure: ${stats.lastFailureTime})`);
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(new Error('Request timeout')), this.options.timeoutMs);

        try {
            const result = await fn(controller.signal);
            clearTimeout(timeoutId);
            this.recordSuccess(pspId);
            return result;
        } catch (error: any) {
            clearTimeout(timeoutId);
            // If the error is an abort error from our timeout, we wrap or rethrow appropriately
            const isTimeout = controller.signal.aborted || error.message === 'Request timeout';
            this.recordFailure(pspId, isTimeout ? new Error('Request timeout') : (error instanceof Error ? error : new Error(String(error))));
            throw isTimeout ? new Error('Request timeout') : error;
        }
    }

    /**
     * Get the current state of a circuit
     */
    getState(pspId: string): CircuitStats {
        return { ...this.getCircuit(pspId) };
    }

    /**
     * Get all circuit states (for monitoring)
     */
    getAllStates(): Record<string, CircuitStats> {
        const states: Record<string, CircuitStats> = {};
        this.circuits.forEach((stats, pspId) => {
            states[pspId] = { ...stats };
        });
        return states;
    }

    /**
     * Manually reset a circuit (for admin operations)
     */
    reset(pspId: string): void {
        this.circuits.delete(pspId);
        logger.info(`[CircuitBreaker] ${pspId} manually reset`);
    }
}

// Export singleton instance
export const circuitBreaker = new CircuitBreaker();

// Export class for testing with custom options
export { CircuitBreaker, CircuitBreakerOptions };
