/**
 * Unit Tests for DisputeService
 * 
 * Tests the dispute service with mocked Prisma client for isolation.
 * Covers: creation, evidence generation, authorization, validation, state machine.
 */
import { DisputeService, DisputeStatus, CreateDisputeInput, IDisputeService } from '../../src/services/disputeService';
import { NotFoundError, BadRequestError, UnauthorizedError } from '../../src/utils/ApplicationError';

// ============================================================================
// MOCK SETUP
// ============================================================================

// Create mock PrismaClient
const createMockPrisma = () => ({
    dispute: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
    },
    transaction: {
        findFirst: jest.fn(),
        aggregate: jest.fn(),
    }
});

type MockPrisma = ReturnType<typeof createMockPrisma>;

// ============================================================================
// TEST SUITES
// ============================================================================

describe('DisputeService', () => {
    let service: DisputeService;
    let mockPrisma: MockPrisma;

    beforeEach(() => {
        mockPrisma = createMockPrisma();
        service = new DisputeService(mockPrisma as any);
        jest.clearAllMocks();
    });

    // ========================================================================
    // CREATE DISPUTE TESTS
    // ========================================================================

    describe('createDispute', () => {
        const validInput: CreateDisputeInput = {
            merchantId: 'merchant-123',
            transactionId: 'txn-456',
            amount: 100.00,
            currency: 'EUR',
            reasonCode: 'R01',
            reasonText: 'Fraudulent transaction',
            evidenceDueBy: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
        };

        it('should create a dispute successfully', async () => {
            const mockTransaction = { id: 'txn-456', merchantId: 'merchant-123' };
            const mockDispute = { id: 'dispute-789', ...validInput };

            mockPrisma.transaction.findFirst.mockResolvedValue(mockTransaction);
            mockPrisma.dispute.findFirst.mockResolvedValue(null); // No existing dispute
            mockPrisma.dispute.create.mockResolvedValue(mockDispute);

            const result = await service.createDispute(validInput);

            expect(result.id).toBe('dispute-789');
            expect(mockPrisma.transaction.findFirst).toHaveBeenCalledWith({
                where: { id: 'txn-456', merchantId: 'merchant-123' }
            });
        });

        it('should throw NotFoundError if transaction does not exist', async () => {
            mockPrisma.transaction.findFirst.mockResolvedValue(null);

            await expect(service.createDispute(validInput))
                .rejects.toThrow(NotFoundError);
        });

        it('should throw BadRequestError if dispute already exists', async () => {
            mockPrisma.transaction.findFirst.mockResolvedValue({ id: 'txn-456' });
            mockPrisma.dispute.findFirst.mockResolvedValue({ id: 'existing-dispute' });

            await expect(service.createDispute(validInput))
                .rejects.toThrow(BadRequestError);
        });

        it('should throw BadRequestError for invalid amount', async () => {
            const invalidInput = { ...validInput, amount: -50 };

            await expect(service.createDispute(invalidInput))
                .rejects.toThrow(BadRequestError);
        });

        it('should throw BadRequestError for invalid currency', async () => {
            const invalidInput = { ...validInput, currency: 'EURO' }; // Too long

            await expect(service.createDispute(invalidInput))
                .rejects.toThrow(BadRequestError);
        });

        it('should throw BadRequestError for past evidence due date', async () => {
            const invalidInput = { ...validInput, evidenceDueBy: new Date('2020-01-01') };

            await expect(service.createDispute(invalidInput))
                .rejects.toThrow(BadRequestError);
        });
    });

    // ========================================================================
    // GENERATE EVIDENCE TESTS
    // ========================================================================

    describe('generateEvidence', () => {
        const mockDispute = {
            id: 'dispute-123',
            merchantId: 'merchant-456',
            status: DisputeStatus.OPEN,
            transaction: {
                id: 'txn-789',
                orderId: 'ORD-001',
                amount: { toString: () => '99.99' },
                currency: 'EUR',
                customerEmail: 'test@example.com',
                customerIP: '192.168.1.1',
                createdAt: new Date(),
                is3DSecure: true,
                cardLast4: '4242',
                metadata: { avs_code: 'Y', cvc_check: 'pass' },
                merchantId: 'merchant-456',
                paymentLink: { description: 'Test Product' }
            },
            merchant: { id: 'merchant-456', name: 'Test Merchant' }
        };

        it('should generate evidence successfully', async () => {
            mockPrisma.dispute.findUnique.mockResolvedValue(mockDispute);
            mockPrisma.transaction.aggregate.mockResolvedValue({
                _count: { id: 5 },
                _sum: { amount: 500 },
                _min: { createdAt: new Date('2023-01-01') }
            });
            mockPrisma.dispute.update.mockResolvedValue({});

            const result = await service.generateEvidence('dispute-123', 'merchant-456');

            expect(result.evidenceId).toMatch(/^EVD-/);
            expect(result.customerHistory.previousPurchases).toBe(5);
            expect(result.transactionDetails.is3DSecure).toBe(true);
            expect(result.version).toBe('2.0.0');
        });

        it('should throw NotFoundError if dispute does not exist', async () => {
            mockPrisma.dispute.findUnique.mockResolvedValue(null);

            await expect(service.generateEvidence('non-existent', 'merchant-456'))
                .rejects.toThrow(NotFoundError);
        });

        it('should throw UnauthorizedError if merchant does not own dispute', async () => {
            mockPrisma.dispute.findUnique.mockResolvedValue(mockDispute);

            await expect(service.generateEvidence('dispute-123', 'wrong-merchant'))
                .rejects.toThrow(UnauthorizedError);
        });

        it('should throw BadRequestError if status does not allow evidence generation', async () => {
            const closedDispute = { ...mockDispute, status: DisputeStatus.CLOSED };
            mockPrisma.dispute.findUnique.mockResolvedValue(closedDispute);

            await expect(service.generateEvidence('dispute-123', 'merchant-456'))
                .rejects.toThrow(BadRequestError);
        });

        it('should throw NotFoundError if transaction was deleted', async () => {
            const disputeWithoutTxn = { ...mockDispute, transaction: null };
            mockPrisma.dispute.findUnique.mockResolvedValue(disputeWithoutTxn);

            await expect(service.generateEvidence('dispute-123', 'merchant-456'))
                .rejects.toThrow(NotFoundError);
        });

        it('should handle new customer with no history', async () => {
            mockPrisma.dispute.findUnique.mockResolvedValue(mockDispute);
            mockPrisma.transaction.aggregate.mockResolvedValue({
                _count: { id: 0 },
                _sum: { amount: null },
                _min: { createdAt: null }
            });
            mockPrisma.dispute.update.mockResolvedValue({});

            const result = await service.generateEvidence('dispute-123', 'merchant-456');

            expect(result.customerHistory.isRepeatCustomer).toBe(false);
            expect(result.customerHistory.previousPurchases).toBe(0);
        });

        it('should include actorId in audit log', async () => {
            mockPrisma.dispute.findUnique.mockResolvedValue(mockDispute);
            mockPrisma.transaction.aggregate.mockResolvedValue({
                _count: { id: 0 },
                _sum: { amount: null },
                _min: { createdAt: null }
            });
            mockPrisma.dispute.update.mockResolvedValue({});

            // This tests that no error is thrown with actorId
            const result = await service.generateEvidence('dispute-123', 'merchant-456', 'user-001');

            expect(result).toBeDefined();
        });
    });

    // ========================================================================
    // LIST DISPUTES TESTS
    // ========================================================================

    describe('listDisputes', () => {
        it('should return paginated disputes', async () => {
            const mockDisputes = [
                { id: 'dispute-1' },
                { id: 'dispute-2' }
            ];
            mockPrisma.dispute.findMany.mockResolvedValue(mockDisputes);
            mockPrisma.dispute.count.mockResolvedValue(25);

            const result = await service.listDisputes('merchant-123', { page: 1, limit: 10 });

            expect(result.data).toHaveLength(2);
            expect(result.pagination.total).toBe(25);
            expect(result.pagination.totalPages).toBe(3);
            expect(result.pagination.hasNextPage).toBe(true);
        });

        it('should enforce max page size limit', async () => {
            mockPrisma.dispute.findMany.mockResolvedValue([]);
            mockPrisma.dispute.count.mockResolvedValue(0);

            await service.listDisputes('merchant-123', { limit: 999 });

            expect(mockPrisma.dispute.findMany).toHaveBeenCalledWith(
                expect.objectContaining({ take: 100 }) // Max page size
            );
        });

        it('should handle first page correctly', async () => {
            mockPrisma.dispute.findMany.mockResolvedValue([]);
            mockPrisma.dispute.count.mockResolvedValue(5);

            const result = await service.listDisputes('merchant-123', { page: 1, limit: 10 });

            expect(result.pagination.hasPreviousPage).toBe(false);
        });
    });

    // ========================================================================
    // GET DISPUTE TESTS
    // ========================================================================

    describe('getDispute', () => {
        it('should return dispute when authorized', async () => {
            const mockDispute = { id: 'dispute-123', merchantId: 'merchant-456' };
            mockPrisma.dispute.findUnique.mockResolvedValue(mockDispute);

            const result = await service.getDispute('dispute-123', 'merchant-456');

            expect(result.id).toBe('dispute-123');
        });

        it('should throw NotFoundError for non-existent dispute', async () => {
            mockPrisma.dispute.findUnique.mockResolvedValue(null);

            await expect(service.getDispute('non-existent', 'merchant-456'))
                .rejects.toThrow(NotFoundError);
        });

        it('should throw UnauthorizedError for wrong merchant', async () => {
            const mockDispute = { id: 'dispute-123', merchantId: 'other-merchant' };
            mockPrisma.dispute.findUnique.mockResolvedValue(mockDispute);

            await expect(service.getDispute('dispute-123', 'merchant-456'))
                .rejects.toThrow(UnauthorizedError);
        });
    });

    // ========================================================================
    // STATE MACHINE TESTS
    // ========================================================================

    describe('updateStatus', () => {
        it('should allow valid status transition', async () => {
            const mockDispute = { id: 'dispute-123', merchantId: 'merchant-456', status: DisputeStatus.OPEN };
            mockPrisma.dispute.findUnique.mockResolvedValue(mockDispute);
            mockPrisma.dispute.update.mockResolvedValue({ ...mockDispute, status: DisputeStatus.CLOSED });

            const result = await service.updateStatus('dispute-123', 'merchant-456', DisputeStatus.CLOSED);

            expect(result.status).toBe(DisputeStatus.CLOSED);
        });

        it('should reject invalid status transition', async () => {
            const mockDispute = { id: 'dispute-123', merchantId: 'merchant-456', status: DisputeStatus.CLOSED };
            mockPrisma.dispute.findUnique.mockResolvedValue(mockDispute);

            await expect(service.updateStatus('dispute-123', 'merchant-456', DisputeStatus.OPEN))
                .rejects.toThrow(BadRequestError);
        });
    });
});
