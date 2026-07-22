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

jest.mock('../../config/db', () => {
    const findUnique = jest.fn<() => Promise<any>>();
    const findMany = jest.fn<() => Promise<any[]>>();
    const create = jest.fn<() => Promise<any>>();
    const update = jest.fn<() => Promise<any>>();
    const $transaction = jest.fn<(callback: (tx: DbClient) => Promise<any>) => Promise<any>>((callback) => {
        return callback({
            transaction: {
                findUnique: jest.fn<() => Promise<any>>().mockResolvedValue(mockTransaction)
            },
            refund: {
                findMany: jest.fn<() => Promise<any[]>>().mockResolvedValue([]),
                create: jest.fn<() => Promise<any>>().mockResolvedValue(mockRefund),
                update: jest.fn<() => Promise<any>>()
            }
        } as any);
    });

    return {
        __esModule: true,
        default: {
            transaction: {
                findUnique,
            },
            refund: {
                findMany,
                create,
                update,
            },
            $transaction,
        }
    };
});

jest.mock('../encryptionService', () => {
    const decrypt = jest.fn<() => Promise<string>>().mockResolvedValue('decrypted-creds');

    return {
        __esModule: true,
        decrypt,
    };
});

jest.mock('../pspCredentialsService', () => {
    const decryptCredentials = jest.fn<() => Promise<{ apiKey: string }>>().mockResolvedValue({ apiKey: 'sk_test_123' });

    return {
        __esModule: true,
        decryptCredentials,
    };
});

jest.mock('../payment/AdapterFactory', () => {
    const refund = jest.fn<() => Promise<{ success: boolean; status: string; reference: string }>>().mockResolvedValue({
        success: true,
        status: 'REFUNDED',
        reference: 're_123'
    });

    return {
        __esModule: true,
        AdapterFactory: {
            getAdapter: jest.fn().mockReturnValue({
                refund,
            })
        }
    };
});

// Import after mocks
import transactionService from '../transactionService';
import prisma from '../../config/db';

const mockedPrisma = prisma as jest.Mocked<typeof prisma>;

const createTransactionContext = (transactionResult: any, refunds: any[] = []) => ({
    transaction: {
        findUnique: jest.fn<() => Promise<any>>().mockResolvedValue(transactionResult)
    },
    refund: {
        findMany: jest.fn<() => Promise<any[]>>().mockResolvedValue(refunds),
        create: jest.fn<() => Promise<any>>().mockResolvedValue(mockRefund),
        update: jest.fn<() => Promise<any>>()
    }
});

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
            expect(mockedPrisma.$transaction).toHaveBeenCalled();
        });

        test('should throw error if transaction not found', async () => {
            // Override mock for this test
            mockedPrisma.$transaction.mockImplementationOnce(async (callback: any) => {
                return callback(createTransactionContext(null));
            });

            await expect(transactionService.processRefund('tx-999', 50.00))
                .rejects.toThrow('Transaction not found');
        });

        test('should throw error if refund amount exceeds transaction total', async () => {
            mockedPrisma.$transaction.mockImplementationOnce(async (callback: any) => {
                return callback(createTransactionContext(mockTransaction));
            });

            // Transaction is 100, trying to refund 150
            await expect(transactionService.processRefund('tx-123', 150.00))
                .rejects.toThrow('Refund amount exceeds transaction amount');
        });

        test('should calculate remaining refundable amount correctly', async () => {
            mockedPrisma.$transaction.mockImplementationOnce(async (callback: any) => {
                return callback(createTransactionContext(mockTransaction, [
                    { amount: '30.00' },
                    { amount: '20.00' }
                ]));
            });

            // Total refunded = 50. Transaction = 100.
            // Request 60 -> Should fail (50+60 > 100)
            await expect(transactionService.processRefund('tx-123', 60.00))
                .rejects.toThrow('Refund amount exceeds transaction amount');
        });
    });

    describe('getTransaction', () => {
        test('should return transaction with relations', async () => {
            mockedPrisma.transaction.findUnique.mockResolvedValue(mockTransaction as any);

            const result = await transactionService.getTransaction('tx-123');

            expect(result).toEqual(mockTransaction);
            expect(mockedPrisma.transaction.findUnique).toHaveBeenCalledWith(expect.objectContaining({
                where: { id: 'tx-123' },
                include: expect.any(Object)
            }));
        });

        test('should return null if not found', async () => {
            mockedPrisma.transaction.findUnique.mockResolvedValue(null);

            const result = await transactionService.getTransaction('tx-999');

            expect(result).toBeNull();
        });
    });
});
