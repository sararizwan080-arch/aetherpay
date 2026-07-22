import { fraudService } from '../fraudService';
import { binIntelligence } from '../binIntelligence';

// Mock dependencies
jest.mock('../../config/db', () => ({
    fraudLog: {
        count: jest.fn().mockResolvedValue(0),
        create: jest.fn().mockResolvedValue({})
    },
    transaction: {
        groupBy: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
        aggregate: jest.fn().mockResolvedValue({ _sum: { amount: 0 } })
    }
}));

jest.mock('../binIntelligence');
jest.mock('../../utils/logger', () => ({
    logger: {
        info: jest.fn(),
        warn: jest.fn(),
        error: jest.fn()
    }
}));

describe('FraudService', () => {
    const mockRequest = {
        transactionId: 'tx_123',
        merchantId: 'merc_123',
        amount: 100,
        currency: 'USD',
        country: 'US', // This might not be in interface?
        billingCountry: 'US', // Correct field
        customerEmail: 'test@example.com',
        customerIp: '127.0.0.1',
        cardBin: '424242',
        isNewCustomer: false
    };

    beforeEach(() => {
        jest.clearAllMocks();
        (binIntelligence.analyzeBIN as jest.Mock).mockReturnValue({
            country: 'US',
            cardType: 'CREDIT',
            scheme: 'VISA',
            issuer: 'Bank of America'
        });
    });

    describe('check', () => {
        it('should approve low risk transaction', async () => {
            const result = await fraudService.check(mockRequest as any);
            expect(result.action).toBe('ALLOW');
            expect(result.score).toBeLessThan(40);
        });

        it('should flag high risk country', async () => {
            const riskyRequest = { ...mockRequest, billingCountry: 'NK' }; // Assumed high risk
            // Update fraudService logic to ensure NK is high risk or check logic
            // logic: HIGH_RISK_COUNTRIES = ['NG', 'GH', 'PK', 'BD', 'UA', 'RU', 'BY', 'VE'];
            // NK is not in the list in source code, let's use 'NG' (Nigeria)

            const result = await fraudService.check({ ...mockRequest, billingCountry: 'NG' } as any);

            expect(result.score).toBeGreaterThan(0);
            // NG adds 30 points. Base might be small.
        });

        it('should flag disposable email', async () => {
            const riskyRequest = { ...mockRequest, customerEmail: 'scammer@tempmail.com' };
            const result = await fraudService.check(riskyRequest as any);

            // Disposable email adds 40 points
            // Disposable email adds risk signal
            const disposableSignal = result.signals.find(s => s.type === 'DISPOSABLE_EMAIL');
            expect(disposableSignal).toBeDefined();
            expect(result.score).toBeGreaterThan(30);
        });

        it('should flag prepaid cards', async () => {
            (binIntelligence.analyzeBIN as jest.Mock).mockReturnValue({
                cardType: 'PREPAID',
                issuer: 'Gift Card'
            });

            const result = await fraudService.check(mockRequest as any);
            // Prepaid adds 20 points
            expect(result.score).toBeGreaterThanOrEqual(20);
        });
    });
});
