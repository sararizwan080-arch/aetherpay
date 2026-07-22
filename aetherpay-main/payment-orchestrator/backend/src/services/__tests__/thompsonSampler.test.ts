import { thompsonSampler } from '../thompsonSampler';
import { redisService } from '../redisService';

jest.mock('../redisService');
jest.mock('../../utils/logger', () => ({
    logger: {
        info: jest.fn(),
        error: jest.fn(),
        warn: jest.fn()
    }
}));

type MockRedis = {
    hget: jest.Mock;
    hset: jest.Mock;
    hmget: jest.Mock;
    hincrby: jest.Mock;
    eval: jest.Mock;
    pipeline: jest.Mock;
};

// Access the mocked redisService
const mockRedis = {
    hget: jest.fn(),
    hset: jest.fn(),
    hmget: jest.fn(),
    hincrby: jest.fn(),
    eval: jest.fn(),
    pipeline: jest.fn()
};

(redisService.getClient as jest.Mock).mockReturnValue(mockRedis);

describe('ThompsonSampler', () => {
    const pspId = 'psp_stripe';

    beforeEach(() => {
        jest.clearAllMocks();
        // Setup default mocks
        mockRedis.hget.mockResolvedValue(null);
        mockRedis.hmget.mockResolvedValue([null, null, null, null]);
        mockRedis.eval.mockResolvedValue(null);
        mockRedis.pipeline.mockReturnValue({
            hincrby: jest.fn(),
            exec: jest.fn().mockResolvedValue([])
        });
    });

    describe('updateModel', () => {
        it('should use Lua script for atomic updates', async () => {
            // updateModel(pspId, success, latency, cost)
            await thompsonSampler.updateModel(pspId, true, 20, 0.5);

            // Verify Lua script was called (atomic update)
            // It calls pipeline.exec first, then eval
            expect(mockRedis.pipeline).toHaveBeenCalled();
            expect(mockRedis.eval).toHaveBeenCalled();
            const callArgs = mockRedis.eval.mock.calls[0];
            expect(callArgs[0]).toContain('redis.call(\'HGET\''); // Contains LUA script
        });

        it('should update alpha on success', async () => {
            await thompsonSampler.updateModel(pspId, true, 50);

            // Pipeline should have been called with hincrby alpha
            const pipelineMock = mockRedis.pipeline();
            expect(pipelineMock.hincrby).toHaveBeenCalledWith(expect.stringContaining('alpha'), pspId, 1);
        });

        it('should update beta on failure', async () => {
            await thompsonSampler.updateModel(pspId, false);

            // Pipeline should have been called with hincrby beta
            const pipelineMock = mockRedis.pipeline();
            expect(pipelineMock.hincrby).toHaveBeenCalledWith(expect.stringContaining('beta'), pspId, 1);
        });
    });

    describe('selectPSP', () => {
        it('should return default score if no data exists', async () => {
            mockRedis.hmget.mockResolvedValue([null, null, null, null]); // No history

            const result = await thompsonSampler.selectPSP([pspId]);

            expect(result.pspId).toBe(pspId);
            // Default confidence calculation
        });

        it('should prioritize PSP with higher success rate', async () => {
            // Mock hmget return values for [alphas, betas, costs, latencies]
            // We need to support multiple calls if multiple PSPs are requested together
            // But selectPSP calls rankPSPs which calls hmget ONCE for all candidates

            const candidates = ['stripe', 'paypal'];

            mockRedis.hmget.mockImplementation((key: string, ...fields: string[]) => {
                if (key.includes('alpha')) return Promise.resolve(['10', '1']); // Stripe 10, Paypal 1
                if (key.includes('beta')) return Promise.resolve(['1', '10']);  // Stripe 1, Paypal 10
                if (key.includes('cost')) return Promise.resolve(['0.5', '0.5']);
                if (key.includes('latency')) return Promise.resolve(['100', '100']);
                return Promise.resolve(fields.map(() => null));
            });

            // Run multiple times to avg out randomness
            let stripeWins = 0;
            const iterations = 50;
            for (let i = 0; i < iterations; i++) {
                const result = await thompsonSampler.selectPSP(candidates);
                if (result.pspId === 'stripe') stripeWins++;
            }

            expect(stripeWins).toBeGreaterThan(iterations * 0.7);
        });
    });
});
