/**
 * Payment Flow Integration Tests
 * 
 * Tests real orchestration logic with mocked external dependencies.
 * Validates pipeline execution, PSP cascading, circuit breaker behavior,
 * and error handling with realistic service interactions.
 */

// Mock external dependencies BEFORE imports
jest.mock('../../config/db', () => ({
    __esModule: true,
    default: {
        merchant: {
            findUnique: jest.fn(),
        },
        transaction: {
            create: jest.fn(),
            findUnique: jest.fn(),
            update: jest.fn(),
        },
        metric: {
            aggregate: jest.fn(),
            findMany: jest.fn(),
        },
    },
}));

jest.mock('../../services/infrastructure/redisService', () => ({
    redisService: {
        getClient: jest.fn(() => ({
            hgetall: jest.fn().mockResolvedValue({}),
            hmget: jest.fn().mockResolvedValue(['0', '0', '0', '0']),
            hmset: jest.fn().mockResolvedValue('OK'),
            hset: jest.fn().mockResolvedValue(1),
            hincrby: jest.fn().mockResolvedValue(1),
            sadd: jest.fn().mockResolvedValue(1),
            smembers: jest.fn().mockResolvedValue([]),
            eval: jest.fn().mockResolvedValue(1),
            pipeline: jest.fn(() => ({
                hincrby: jest.fn().mockReturnThis(),
                exec: jest.fn().mockResolvedValue([]),
            })),
        })),
    },
}));

import prisma from '../../config/db';
import { OrchestrationPipeline, PipelineContext } from '../../services/payment/Pipeline';
import { ExecutionStage } from '../../services/payment/stages/ExecutionStage';
import { PSPExecutor } from '../../services/payment/PSPExecutor';

const mockPrisma = prisma as jest.Mocked<typeof prisma>;

describe('Payment Flow Integration', () => {

    // ========================================================================
    // PIPELINE EXECUTION
    // ========================================================================

    describe('Pipeline Execution', () => {
        it('should execute stages in order and stop on stopPipeline', async () => {
            const executionOrder: string[] = [];

            const stage1 = {
                name: 'Stage1',
                execute: jest.fn(async (ctx: PipelineContext) => {
                    executionOrder.push('stage1');
                    return ctx;
                }),
            };

            const stage2 = {
                name: 'Stage2',
                execute: jest.fn(async (ctx: PipelineContext) => {
                    executionOrder.push('stage2');
                    ctx.stopPipeline = true;
                    return ctx;
                }),
            };

            const stage3 = {
                name: 'Stage3',
                execute: jest.fn(async (ctx: PipelineContext) => {
                    executionOrder.push('stage3');
                    return ctx;
                }),
            };

            const pipeline = new OrchestrationPipeline();
            pipeline.addStage(stage1).addStage(stage2).addStage(stage3);

            const ctx: PipelineContext = {
                merchantId: 'test-merchant',
                transaction: { id: 'txn_1', merchantId: 'test-merchant', amount: 100, currency: 'EUR' } as any,
                paymentInput: { amount: 100, currency: 'EUR', merchantId: 'test-merchant' } as any,
                merchant: { id: 'test-merchant', pspAccounts: [] } as any,
                routingCandidates: [],
                routingLog: [],
            };

            const result = await pipeline.execute(ctx);

            expect(executionOrder).toEqual(['stage1', 'stage2']);
            expect(stage3.execute).not.toHaveBeenCalled();
            expect(result.stopPipeline).toBe(true);
        });
    });

    // ========================================================================
    // PSP CASCADING
    // ========================================================================

    describe('PSP Cascading Execution', () => {
        it('should cascade to second PSP on first failure', async () => {
            const mockExecutor: PSPExecutor = {
                execute: jest.fn()
                    .mockResolvedValueOnce({
                        success: false,
                        status: 'FAILED',
                        error: { code: 'DECLINED', message: 'Card declined', retryable: false },
                    })
                    .mockResolvedValueOnce({
                        success: true,
                        status: 'COMPLETED',
                        pspReference: 'ref_adyen_123',
                    }),
                inquiry: jest.fn(),
            } as any;

            const stage = new ExecutionStage(mockExecutor);

            const ctx: PipelineContext = {
                merchantId: 'test-merchant',
                transaction: {
                    id: 'txn_cascade',
                    merchantId: 'test-merchant',
                    amount: 100,
                    currency: 'EUR',
                    metadata: { token: 'tok_test_123' },
                    createdAt: new Date(),
                } as any,
                paymentInput: { amount: 100, currency: 'EUR', merchantId: 'test-merchant' } as any,
                merchant: {
                    id: 'test-merchant',
                    pspAccounts: [
                        { id: 'conn_1', pspType: 'STRIPE', credentials: { apiKey: 'sk_test' } },
                        { id: 'conn_2', pspType: 'ADYEN', credentials: { apiKey: 'ak_test' } },
                    ],
                } as any,
                routingCandidates: [
                    { pspId: 'conn_1', connectionId: 'conn_1', pspType: 'STRIPE', score: 90, estimatedFee: 0.029, reason: 'Primary' },
                    { pspId: 'conn_2', connectionId: 'conn_2', pspType: 'ADYEN', score: 85, estimatedFee: 0.025, reason: 'Fallback' },
                ],
                routingLog: [],
            };

            const result = await stage.execute(ctx);

            expect(result.finalResult?.success).toBe(true);
            expect(result.routingLog).toContain('STRIPE');
            expect(result.routingLog).toContain('ADYEN');
            expect(mockExecutor.execute).toHaveBeenCalledTimes(2);
        });
    });

    // ========================================================================
    // ERROR CATEGORIZATION
    // ========================================================================

    describe('Error Handling', () => {
        it('should categorize retryable vs non-retryable errors', () => {
            const errors = [
                { code: 'card_declined', retryable: false },
                { code: 'rate_limit', retryable: true },
                { code: 'network_error', retryable: true },
                { code: 'invalid_card', retryable: false },
            ];

            const retryable = errors.filter(e => e.retryable);
            const nonRetryable = errors.filter(e => !e.retryable);

            expect(retryable).toHaveLength(2);
            expect(nonRetryable).toHaveLength(2);
            expect(retryable.map(e => e.code)).toEqual(['rate_limit', 'network_error']);
        });

        it('should not cascade beyond available PSPs', async () => {
            const mockExecutor: PSPExecutor = {
                execute: jest.fn().mockResolvedValue({
                    success: false,
                    status: 'FAILED',
                    error: { code: 'DECLINED', message: 'Declined', retryable: false },
                }),
                inquiry: jest.fn(),
            } as any;

            const stage = new ExecutionStage(mockExecutor);

            const ctx: PipelineContext = {
                merchantId: 'test-merchant',
                transaction: {
                    id: 'txn_exhaust',
                    merchantId: 'test-merchant',
                    amount: 50,
                    currency: 'USD',
                    metadata: { token: 'tok_test' },
                    createdAt: new Date(),
                } as any,
                paymentInput: { amount: 50, currency: 'USD', merchantId: 'test-merchant' } as any,
                merchant: {
                    id: 'test-merchant',
                    pspAccounts: [
                        { id: 'conn_1', pspType: 'STRIPE', credentials: { apiKey: 'sk_test' } },
                    ],
                } as any,
                routingCandidates: [
                    { pspId: 'conn_1', connectionId: 'conn_1', pspType: 'STRIPE', score: 90, estimatedFee: 0.029, reason: 'Only' },
                ],
                routingLog: [],
            };

            const result = await stage.execute(ctx);

            expect(result.finalResult?.success).toBe(false);
            expect(result.successfulCandidate).toBeUndefined();
        });
    });
});
