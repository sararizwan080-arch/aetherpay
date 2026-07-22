import { PSPExecutor } from '../payment/PSPExecutor';
import { AdapterFactory } from '../payment/AdapterFactory';

jest.mock('../payment/AdapterFactory');
jest.mock('../../utils/logger');
jest.mock('../../config/db', () => ({
    // Mock prisma if needed
}));

describe('PSPExecutor', () => {
    const mockTransaction = {
        id: 'tx_123',
        amount: 100,
        currency: 'USD',
        merchantId: 'merc_123',
        paymentMethod: 'CARD'
    };

    const mockCandidate = {
        connectionId: 'conn_stripe',
        pspType: 'STRIPE',
        priorityScore: 1,
        estimatedFee: 0.3,
        reason: 'Best'
    };

    const mockMerchant = {
        pspAccounts: [
            {
                id: 'conn_stripe',
                credentials: { apiKey: 'encrypted_key' }, // In real app this is encrypted string
                pspType: 'STRIPE'
            }
        ]
    };

    const mockAdapter = {
        authorize: jest.fn(),
        capture: jest.fn()
    };

    beforeEach(() => {
        jest.clearAllMocks();
        (AdapterFactory.getAdapter as jest.Mock).mockReturnValue(mockAdapter);
    });

    it('should successfully execute a payment via adapter', async () => {
        mockAdapter.authorize.mockResolvedValue({
            success: true,
            status: 'AUTHORIZED',
            reference: 'ch_123',
            rawResponse: {}
        });

        const executor = new PSPExecutor();
        const result = await executor.execute(
            mockTransaction as any,
            mockCandidate.pspType,
            mockMerchant.pspAccounts[0] as any
        );

        expect(result.success).toBe(true);
        expect(result.status).toBe('AUTHORIZED');
        expect(AdapterFactory.getAdapter).toHaveBeenCalledWith('STRIPE', expect.anything());
    });

    it('should handle adapter failure', async () => {
        mockAdapter.authorize.mockResolvedValue({
            success: false,
            status: 'FAILED',
            error: 'Decline',
            rawResponse: {}
        });

        const executor = new PSPExecutor();
        const result = await executor.execute(
            mockTransaction as any,
            mockCandidate.pspType,
            mockMerchant.pspAccounts[0] as any
        );

        expect(result.success).toBe(false);
        expect(result.status).toBe('FAILED');
    });

    it('should catch exceptions from adapter', async () => {
        mockAdapter.authorize.mockRejectedValue(new Error('Connection Timeout'));

        const executor = new PSPExecutor();
        const result = await executor.execute(
            mockTransaction as any,
            mockCandidate.pspType,
            mockMerchant.pspAccounts[0] as any
        );

        expect(result.success).toBe(false);
        expect(result.status).toBe('FAILED');
        // Check if error metadata is preserved if implemented
    });
});
