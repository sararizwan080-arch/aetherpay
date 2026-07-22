/**
 * Circuit Breaker Unit Tests
 * 
 * Tests for circuit breaker state transitions and resilience behavior.
 */
import { CircuitBreaker, CircuitState } from '../../src/services/circuitBreaker';

describe('CircuitBreaker', () => {
    let breaker: CircuitBreaker;

    beforeEach(() => {
        // Create fresh instance with low thresholds for testing
        breaker = new CircuitBreaker({
            failureThreshold: 3,
            successThreshold: 2,
            cooldownMs: 100, // 100ms for faster tests
            timeoutMs: 1000,
        });
    });

    describe('CLOSED state', () => {
        it('should start in CLOSED state', () => {
            const state = breaker.getState('STRIPE');
            expect(state.state).toBe(CircuitState.CLOSED);
        });

        it('should allow execution in CLOSED state', () => {
            expect(breaker.canExecute('STRIPE')).toBe(true);
        });

        it('should remain CLOSED with fewer failures than threshold', () => {
            breaker.recordFailure('STRIPE');
            breaker.recordFailure('STRIPE');

            const state = breaker.getState('STRIPE');
            expect(state.state).toBe(CircuitState.CLOSED);
            expect(state.failures).toBe(2);
        });

        it('should reset failure count on success', () => {
            breaker.recordFailure('STRIPE');
            breaker.recordFailure('STRIPE');
            breaker.recordSuccess('STRIPE');

            const state = breaker.getState('STRIPE');
            expect(state.failures).toBe(0);
        });
    });

    describe('CLOSED -> OPEN transition', () => {
        it('should open circuit after reaching failure threshold', () => {
            breaker.recordFailure('STRIPE');
            breaker.recordFailure('STRIPE');
            breaker.recordFailure('STRIPE');

            const state = breaker.getState('STRIPE');
            expect(state.state).toBe(CircuitState.OPEN);
        });

        it('should reject execution when OPEN', () => {
            breaker.recordFailure('STRIPE');
            breaker.recordFailure('STRIPE');
            breaker.recordFailure('STRIPE');

            expect(breaker.canExecute('STRIPE')).toBe(false);
        });
    });

    describe('OPEN -> HALF_OPEN transition', () => {
        it('should transition to HALF_OPEN after cooldown', async () => {
            // Open the circuit
            breaker.recordFailure('STRIPE');
            breaker.recordFailure('STRIPE');
            breaker.recordFailure('STRIPE');

            expect(breaker.canExecute('STRIPE')).toBe(false);

            // Wait for cooldown
            await new Promise(resolve => setTimeout(resolve, 150));

            // Should now be HALF_OPEN
            expect(breaker.canExecute('STRIPE')).toBe(true);

            const state = breaker.getState('STRIPE');
            expect(state.state).toBe(CircuitState.HALF_OPEN);
        });
    });

    describe('HALF_OPEN state', () => {
        beforeEach(async () => {
            // Get to HALF_OPEN state
            breaker.recordFailure('STRIPE');
            breaker.recordFailure('STRIPE');
            breaker.recordFailure('STRIPE');
            await new Promise(resolve => setTimeout(resolve, 150));
            breaker.canExecute('STRIPE'); // Trigger transition
        });

        it('should close circuit after success threshold', () => {
            breaker.recordSuccess('STRIPE');
            breaker.recordSuccess('STRIPE');

            const state = breaker.getState('STRIPE');
            expect(state.state).toBe(CircuitState.CLOSED);
        });

        it('should re-open circuit on failure in HALF_OPEN', () => {
            breaker.recordFailure('STRIPE');

            const state = breaker.getState('STRIPE');
            expect(state.state).toBe(CircuitState.OPEN);
        });
    });

    describe('execute() wrapper', () => {
        it('should execute function when circuit is CLOSED', async () => {
            const mockFn = jest.fn().mockResolvedValue('success');

            const result = await breaker.execute('STRIPE', mockFn);

            expect(result).toBe('success');
            expect(mockFn).toHaveBeenCalled();
        });

        it('should reject when circuit is OPEN', async () => {
            // Open the circuit
            breaker.recordFailure('STRIPE');
            breaker.recordFailure('STRIPE');
            breaker.recordFailure('STRIPE');

            const mockFn = jest.fn().mockResolvedValue('success');

            await expect(breaker.execute('STRIPE', mockFn))
                .rejects.toThrow('circuit breaker open');

            expect(mockFn).not.toHaveBeenCalled();
        });

        it('should record success on successful execution', async () => {
            const mockFn = jest.fn().mockResolvedValue('success');

            await breaker.execute('STRIPE', mockFn);

            const state = breaker.getState('STRIPE');
            expect(state.totalRequests).toBe(1);
        });

        it('should record failure on failed execution', async () => {
            const mockFn = jest.fn().mockRejectedValue(new Error('PSP Error'));

            await expect(breaker.execute('STRIPE', mockFn)).rejects.toThrow('PSP Error');

            const state = breaker.getState('STRIPE');
            expect(state.failures).toBe(1);
            expect(state.totalFailures).toBe(1);
        });
    });

    describe('isolation', () => {
        it('should track different PSPs independently', () => {
            breaker.recordFailure('STRIPE');
            breaker.recordFailure('STRIPE');
            breaker.recordFailure('STRIPE');

            breaker.recordSuccess('DLOCAL');

            expect(breaker.canExecute('STRIPE')).toBe(false); // OPEN
            expect(breaker.canExecute('DLOCAL')).toBe(true);  // CLOSED
        });
    });

    describe('reset', () => {
        it('should manually reset a circuit', () => {
            breaker.recordFailure('STRIPE');
            breaker.recordFailure('STRIPE');
            breaker.recordFailure('STRIPE');

            expect(breaker.canExecute('STRIPE')).toBe(false);

            breaker.reset('STRIPE');

            expect(breaker.canExecute('STRIPE')).toBe(true);
            const state = breaker.getState('STRIPE');
            expect(state.state).toBe(CircuitState.CLOSED);
        });
    });
});
