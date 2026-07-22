import { routingService, RoutingContext } from '../routingService';
import prisma from '../../config/db';
import { routingEngine } from '../routingEngine';
import { routingOptimizer } from '../routingOptimizer';
import { BadRequestError } from '../../utils/AppError';

// Mock dependencies
jest.mock('../../config/db', () => ({
    merchant: {
        findUnique: jest.fn()
    }
}));

jest.mock('../routingEngine', () => ({
    routingEngine: {
        evaluate: jest.fn()
    }
}));

jest.mock('../routingOptimizer', () => ({
    routingOptimizer: {
        selectOptimalPSP: jest.fn()
    }
}));

describe('RoutingService', () => {
    const mockMerchantId = 'merc_123';
    const mockContext: RoutingContext = {
        merchantId: mockMerchantId,
        amount: 100,
        currency: 'USD',
        country: 'US',
        cardBrand: 'visa'
    };

    const mockPSPs = [
        { id: 'psp_stripe', pspType: 'STRIPE', isLive: true, credentials: {} },
        { id: 'psp_paypal', pspType: 'PAYPAL', isLive: true, credentials: {} },
        { id: 'psp_dlocal', pspType: 'DLOCAL', isLive: true, credentials: {} }
    ];

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('determineRouting', () => {
        it('should throw BadRequestError if merchant has no active PSPs', async () => {
            (prisma.merchant.findUnique as jest.Mock).mockResolvedValue({ pspAccounts: [] });

            await expect(routingService.determineRouting(mockContext))
                .rejects
                .toThrow(BadRequestError);
        });

        it('should return empty list if visual rules block transaction', async () => {
            (prisma.merchant.findUnique as jest.Mock).mockResolvedValue({ pspAccounts: mockPSPs });
            (routingEngine.evaluate as jest.Mock).mockResolvedValue({
                blocked: true,
                ruleId: 'rule_block_us'
            });

            const result = await routingService.determineRouting(mockContext);
            expect(result).toEqual([]);
        });

        it('should prioritize rule-forced PSPs', async () => {
            (prisma.merchant.findUnique as jest.Mock).mockResolvedValue({ pspAccounts: mockPSPs });
            (routingEngine.evaluate as jest.Mock).mockResolvedValue({
                blocked: false,
                pspConnectionIds: ['psp_dlocal']
            });
            (routingOptimizer.selectOptimalPSP as jest.Mock).mockResolvedValue({
                pspId: 'psp_stripe',
                confidence: 0.8,
                reason: 'Success Rate'
            });

            const result = await routingService.determineRouting(mockContext);

            expect(result[0].connectionId).toBe('psp_dlocal');
            expect(result[0].priorityScore).toBe(1); // Score 1 = Forced
        });

        it('should prioritize AI/Heuristic feedback if no rule forces it', async () => {
            (prisma.merchant.findUnique as jest.Mock).mockResolvedValue({ pspAccounts: mockPSPs });
            (routingEngine.evaluate as jest.Mock).mockResolvedValue({
                blocked: false
            });
            (routingOptimizer.selectOptimalPSP as jest.Mock).mockResolvedValue({
                pspId: 'psp_paypal',
                confidence: 0.9,
                reason: 'Lower Cost'
            });

            const result = await routingService.determineRouting(mockContext);

            // Stripe (standard) score ~50 + fees
            // Paypal (AI pick) score 10
            expect(result[0].connectionId).toBe('psp_paypal');
            expect(result[0].priorityScore).toBe(10);
        });

        it('should apply regional bias for PIX in Brazil', async () => {
            const brContext = { ...mockContext, country: 'BR' };
            const brPSPs = [
                { id: 'psp_stripe', pspType: 'STRIPE', isLive: true },
                { id: 'psp_pix', pspType: 'PIX', isLive: true }
            ];

            (prisma.merchant.findUnique as jest.Mock).mockResolvedValue({ pspAccounts: brPSPs });
            (routingEngine.evaluate as jest.Mock).mockResolvedValue({ blocked: false });
            (routingOptimizer.selectOptimalPSP as jest.Mock).mockResolvedValue({ pspId: 'other' });

            const result = await routingService.determineRouting(brContext);

            // PIX gets -20 score bonus in BR
            const pix = result.find(c => c.pspType === 'PIX');
            const stripe = result.find(c => c.pspType === 'STRIPE');

            expect(pix!.priorityScore).toBeLessThan(stripe!.priorityScore);
        });
    });
});
