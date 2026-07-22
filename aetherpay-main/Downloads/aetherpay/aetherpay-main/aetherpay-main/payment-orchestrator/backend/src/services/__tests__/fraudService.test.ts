/**
 * Fraud Service Unit Tests
 * 
 * Tests for fraud detection rules and scoring logic.
 */

import { describe, expect, test, beforeAll, beforeEach, jest } from '@jest/globals';

// Mock DB
jest.mock('../../config/db', () => ({
    default: {
        fraudLog: {
            create: jest.fn(),
            count: jest.fn().mockResolvedValue(0)
        },
        transaction: {
            groupBy: jest.fn().mockResolvedValue([]),
            count: jest.fn().mockResolvedValue(0),
            aggregate: jest.fn().mockResolvedValue({ _sum: { amount: 0 } })
        }
    }
}));

jest.mock('../binIntelligence', () => ({
    binIntelligence: {
        analyzeBIN: jest.fn().mockReturnValue(null) // Default: unknown bin
    }
}));

import fraudService from '../fraudService';
import prisma from '../../config/db';
import { binIntelligence } from '../binIntelligence';

describe('FraudService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('check', () => {
        const cleanRequest = {
            merchantId: 'merch-1',
            amount: 50.00,
            currency: 'USD',
            customerEmail: 'good.user@gmail.com',
            customerIp: '1.2.3.4',
            billingCountry: 'US'
        };

        test('should return LOW risk for clean request', async () => {
            const result = await fraudService.check(cleanRequest);

            expect(result.riskLevel).toBe('LOW');
            expect(result.action).toBe('ALLOW');
            expect(result.score).toBeLessThan(30);
        });

        test('should detect high risk country', async () => {
            const result = await fraudService.check({
                ...cleanRequest,
                billingCountry: 'NG' // High risk
            });

            expect(result.signals).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({ type: 'HIGH_RISK_COUNTRY' })
                ])
            );
            expect(result.score).toBeGreaterThanOrEqual(30);
        });

        test('should detect high transaction amount', async () => {
            const result = await fraudService.check({
                ...cleanRequest,
                amount: 6000.00
            });

            expect(result.signals).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({ type: 'HIGH_VALUE' })
                ])
            );
        });

        test('should detect disposable email', async () => {
            const result = await fraudService.check({
                ...cleanRequest,
                customerEmail: 'scammer@tempmail.com'
            });

            expect(result.signals).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({ type: 'DISPOSABLE_EMAIL' })
                ])
            );
        });

        test('should detect prepaid cards', async () => {
            (binIntelligence.analyzeBIN as jest.Mock).mockReturnValueOnce({
                cardType: 'PREPAID',
                issuer: 'Gift Card inc'
            });

            const result = await fraudService.check({
                ...cleanRequest,
                cardBin: '411111'
            });

            expect(result.signals).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({ type: 'PREPAID_CARD' })
                ])
            );
        });

        test('should detect high velocity across merchants (card testing)', async () => {
            // Mock velocity query to return many distinct merchants
            (prisma.transaction.groupBy as jest.Mock).mockResolvedValue([
                { merchantId: 'm1' }, { merchantId: 'm2' }, { merchantId: 'm3' },
                { merchantId: 'm4' }, { merchantId: 'm5' }, { merchantId: 'm6' }
            ]);

            const result = await fraudService.check({
                ...cleanRequest,
                cardBin: '424242'
            });

            expect(result.signals).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({ type: 'CROSS_MERCHANT_VELOCITY_HIGH' })
                ])
            );
            expect(result.riskLevel).not.toBe('LOW');
        });

        test('should block critical risk score', async () => {
            // Combine multiple risk factors to push score > 90
            (binIntelligence.analyzeBIN as jest.Mock).mockReturnValue({
                cardType: 'PREPAID'
            });

            const result = await fraudService.check({
                ...cleanRequest,
                billingCountry: 'NG', // +30
                customerEmail: 'bad@tempmail.com', // +40
                amount: 6000, // +20
                // Total rule score: 90+
            });

            expect(result.riskLevel).toBe('CRITICAL');
            expect(result.action).toBe('BLOCK');
        });
    });
});
