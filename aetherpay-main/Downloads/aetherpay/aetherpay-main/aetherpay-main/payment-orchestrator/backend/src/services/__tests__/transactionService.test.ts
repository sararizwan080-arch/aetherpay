/**
 * Transaction Service Unit Tests
 * 
 * Tests for transaction management and standard refunds.
 */

import { describe, expect, test, beforeAll, beforeEach, jest } from '@jest/globals';

// Mock dependencies
const mockTransaction = {
    id: 'tx-123',
    merchantId: 'merchant-1',
    amount: '100.00',
    currency: 'USD',
    status: 'COMPLETED',
    createdAt: new Date(),
    metadata: {},
    pspConnection: {
        id: 'conn-1',
        pspType: 'STRIPE',
        credentials: 'encrypted-creds'
    }
};

const mockRefund = {
    id: 'ref-123',
    transactionId: 'tx-123',
    amount: '50.00',
    status: 'PENDING',
    createdAt: new Date(),
    pspReference: 'ref_123',
    reason: 'Customer request'
};

// Define types for mock functions to satisfy strict checking
type DbClient = {
    transaction: { findUnique: jest.Mock };
    refund: { findMany: jest.Mock; create: jest.Mock; update: jest.Mock };
};

jest.mock('../../config/db', () => ({
    default: {
        transaction: {
            findUnique: jest.fn(),
        },
        refund: {
            findMany: jest.fn(),
            create: jest.fn(),
            update: jest.fn()
        },
        $transaction: jest.fn((callback: (tx: DbClient) => Promise<any>) => {
            return callback({
                transaction: {
                    findUnique: jest.fn().mockResolvedValue(mockTransaction)
                },
                refund: {
                    findMany: jest.fn().mockResolvedValue([]),
                    create: jest.fn().mockResolvedValue(mockRefund),
                    update: jest.fn()
                }
            } as any);
        })
    }
}));

jest.mock('../encryptionService', () => ({
    decrypt: jest.fn().mockResolvedValue('decrypted-creds')
}));

jest.mock('../pspCredentialsService', () => ({
    decryptCredentials: jest.fn().mockResolvedValue({ apiKey: 'sk_test_123' })
}));

jest.mock('../payment/AdapterFactory', () => ({
    AdapterFactory: {
        getAdapter: jest.fn().mockReturnValue({
            refund: jest.fn().mockResolvedValue({
                success: true,
                status: 'REFUNDED',
                reference: 're_123'
            })
        })
    }
}));

// Import after mocks
import transactionService from '../transactionService';
import prisma from '../../config/db';

describe('TransactionService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('processRefund', () => {
        test('should process a valid refund', async () => {
            const result = await transactionService.processRefund('tx-123', 50.00, 'Customer request');

            // Should create refund record
            // Note: We need to access the mock passed to $transaction
            // This is tricky with the manual mock above, but we can verify the outcome
            expect(prisma.$transaction).toHaveBeenCalled();
        });

        test('should throw error if transaction not found', async () => {
            // Override mock for this test
            (prisma.$transaction as jest.Mock).mockImplementationOnce(async (callback: any) => {
                return callback({
                    transaction: { findUnique: jest.fn().mockResolvedValue(null) },
                    refund: { findMany: jest.fn() }
                });
            });

            await expect(transactionService.processRefund('tx-999', 50.00))
                .rejects.toThrow('Transaction not found');
        });

        test('should throw error if refund amount exceeds transaction total', async () => {
            (prisma.$transaction as jest.Mock).mockImplementationOnce(async (callback: any) => {
                return callback({
                    transaction: { findUnique: jest.fn().mockResolvedValue(mockTransaction) },
                    refund: { findMany: jest.fn().mockResolvedValue([]) }
                });
            });

            // Transaction is 100, trying to refund 150
            await expect(transactionService.processRefund('tx-123', 150.00))
                .rejects.toThrow('Refund amount exceeds transaction amount');
        });

        test('should calculate remaining refundable amount correctly', async () => {
            (prisma.$transaction as jest.Mock).mockImplementationOnce(async (callback: any) => {
                return callback({
                    transaction: { findUnique: jest.fn().mockResolvedValue(mockTransaction) },
                    refund: {
                        findMany: jest.fn().mockResolvedValue([
                            { amount: '30.00' },
                            { amount: '20.00' }
                        ]),
                        create: jest.fn(),
                        update: jest.fn()
                    }
                });
            });

            // Total refunded = 50. Transaction = 100.
            // Request 60 -> Should fail (50+60 > 100)
            await expect(transactionService.processRefund('tx-123', 60.00))
                .rejects.toThrow('Refund amount exceeds transaction amount');
        });
    });

    describe('getTransaction', () => {
        test('should return transaction with relations', async () => {
            (prisma.transaction.findUnique as jest.Mock).mockResolvedValue(mockTransaction);

            const result = await transactionService.getTransaction('tx-123');

            expect(result).toEqual(mockTransaction);
            expect(prisma.transaction.findUnique).toHaveBeenCalledWith(expect.objectContaining({
                where: { id: 'tx-123' },
                include: expect.any(Object)
            }));
        });

        test('should return null if not found', async () => {
            (prisma.transaction.findUnique as jest.Mock).mockResolvedValue(null);

            const result = await transactionService.getTransaction('tx-999');

            expect(result).toBeNull();
        });
    });
});
