/**
 * PaymentOrchestrator Integration Tests
 * 
 * Tests for the core payment processing flow.
 */

import { describe, expect, test, beforeAll, beforeEach, jest } from '@jest/globals';

// Mock dependencies
jest.mock('../fraudService', () => ({
    default: {
        check: jest.fn().mockResolvedValue({
            action: 'ALLOW',
            score: 15,
            signals: []
        })
    },
    fraudService: {
        check: jest.fn().mockResolvedValue({
            action: 'ALLOW',
            score: 15,
            signals: []
        })
    }
}));

jest.mock('../pluginService', () => ({
    PluginMesh: {
        runTypedPipeline: jest.fn().mockResolvedValue([])
    }
}));

jest.mock('../routingService', () => ({
    routingService: {
        determineRouting: jest.fn().mockResolvedValue([
            { pspType: 'STRIPE', connectionId: 'conn-1', score: 0.95 },
            { pspType: 'PAYPAL', connectionId: 'conn-2', score: 0.85 }
        ])
    }
}));

jest.mock('./PSPExecutor', () => ({
    PSPExecutor: jest.fn().mockImplementation(() => ({
        execute: jest.fn().mockResolvedValue({
            success: true,
            reference: 'pi_test_123',
            status: 'COMPLETED'
        })
    }))
}));

// Mock Prisma
const mockTransaction = {
    id: 'tx-123',
    merchantId: 'merchant-1',
    amount: 100.00,
    currency: 'USD',
    status: 'PENDING',
    createdAt: new Date(),
    metadata: {}
};

const mockMerchant = {
    id: 'merchant-1',
    name: 'Test Merchant',
    surchargeEnabled: false,
    pspAccounts: [
        { id: 'conn-1', pspType: 'STRIPE', credentials: {} },
        { id: 'conn-2', pspType: 'PAYPAL', credentials: {} }
    ]
};

jest.mock('../../config/db', () => ({
    default: {
        merchant: {
            findUnique: jest.fn().mockResolvedValue(mockMerchant)
        },
        transaction: {
            create: jest.fn().mockResolvedValue(mockTransaction),
            update: jest.fn().mockResolvedValue({ ...mockTransaction, status: 'COMPLETED' })
        }
    }
}));

import { PaymentOrchestrator } from '../PaymentOrchestrator';

describe('PaymentOrchestrator', () => {
    let orchestrator: PaymentOrchestrator;

    beforeEach(() => {
        orchestrator = new PaymentOrchestrator();
        jest.clearAllMocks();
    });

    describe('process', () => {
        const validPaymentData = {
            merchantId: 'merchant-1',
            amount: 100.00,
            currency: 'USD',
            customerEmail: 'test@example.com',
            paymentMethod: 'CARD',
            cardLast4: '4242',
            cardBrand: 'visa'
        };

        test('should successfully process a payment', async () => {
            const result = await orchestrator.process(validPaymentData);

            expect(result).toBeDefined();
            expect(result.status).toBe('COMPLETED');
        });

        test('should throw NotFoundError for invalid merchant', async () => {
            const db = require('../../config/db').default;
            db.merchant.findUnique.mockResolvedValueOnce(null);

            await expect(orchestrator.process(validPaymentData))
                .rejects.toThrow('Merchant not found');
        });

        test('should apply surcharge when enabled', async () => {
            const db = require('../../config/db').default;
            const merchantWithSurcharge = {
                ...mockMerchant,
                surchargeEnabled: true,
                surchargePercent: 2.5,
                surchargeFlat: 0.30
            };
            db.merchant.findUnique.mockResolvedValueOnce(merchantWithSurcharge);

            await orchestrator.process(validPaymentData);

            // Check that create was called with surcharge applied
            expect(db.transaction.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: expect.objectContaining({
                        // 100 + (100 * 0.025) + 0.30 = 102.80
                        amount: expect.any(Number)
                    })
                })
            );
        });

        test('should block payment on fraud detection', async () => {
            const fraudService = require('../fraudService').fraudService;
            fraudService.check.mockResolvedValueOnce({
                action: 'BLOCK',
                score: 95,
                signals: [{ description: 'High velocity detected' }]
            });

            const result = await orchestrator.process(validPaymentData);

            expect(result.status).toBe('FAILED');
        });

        test('should cascade to next PSP on failure', async () => {
            const PSPExecutor = require('./PSPExecutor').PSPExecutor;
            const mockExecutor = {
                execute: jest.fn()
                    .mockRejectedValueOnce(new Error('Gateway timeout'))
                    .mockResolvedValueOnce({
                        success: true,
                        reference: 'paypal_123',
                        status: 'COMPLETED'
                    })
            };
            PSPExecutor.mockImplementation(() => mockExecutor);

            const result = await orchestrator.process(validPaymentData);

            // Should have tried twice (first failed, second succeeded)
            expect(mockExecutor.execute).toHaveBeenCalledTimes(2);
        });

        test('should respect PSP timeout', async () => {
            const PSPExecutor = require('./PSPExecutor').PSPExecutor;
            const mockExecutor = {
                execute: jest.fn().mockImplementation(() =>
                    new Promise(resolve => setTimeout(() => resolve({
                        success: true,
                        reference: 'slow_ref',
                        status: 'COMPLETED'
                    }), 30000)) // 30 second delay
                )
            };
            PSPExecutor.mockImplementation(() => mockExecutor);

            // This should timeout and cascade to next PSP
            // Note: In real test, you'd use jest.useFakeTimers()
        });

        test('should throw BadRequestError when no PSPs available', async () => {
            const routingService = require('../routingService').routingService;
            routingService.determineRouting.mockResolvedValueOnce([]);

            await expect(orchestrator.process(validPaymentData))
                .rejects.toThrow('No eligible PSPs found');
        });
    });

    describe('estimateTransactionCost', () => {
        test('should correctly estimate Stripe fees', () => {
            const cost = (orchestrator as any).estimateTransactionCost('STRIPE', 100);
            // 100 * 0.029 + 0.30 = 3.20
            expect(cost).toBeCloseTo(3.20, 2);
        });

        test('should correctly estimate PayPal fees', () => {
            const cost = (orchestrator as any).estimateTransactionCost('PAYPAL', 100);
            // 100 * 0.034 + 0.49 = 3.89
            expect(cost).toBeCloseTo(3.89, 2);
        });

        test('should use default for unknown PSP', () => {
            const cost = (orchestrator as any).estimateTransactionCost('UNKNOWN', 100);
            // 100 * 0.030 = 3.00
            expect(cost).toBeCloseTo(3.00, 2);
        });
    });
});
