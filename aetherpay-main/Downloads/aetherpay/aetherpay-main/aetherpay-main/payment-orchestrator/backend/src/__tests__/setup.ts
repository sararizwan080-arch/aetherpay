/**
 * Jest Test Setup
 * 
 * Global setup for all tests including mocks, environment, and utilities.
 */

import { jest } from '@jest/globals';

// ============================================================================
// ENVIRONMENT SETUP
// ============================================================================

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.ENCRYPTION_KEY = 'test-encryption-key-32-characters!';
process.env.PAN_FINGERPRINT_SALT = 'test-salt';
process.env.VTS_API_KEY = 'test-vts-key';
process.env.MDES_CONSUMER_KEY = 'test-mdes-key';
process.env.THREEDS_API_KEY = 'test-3ds-key';

// ============================================================================
// PRISMA MOCK
// ============================================================================

// Mock Prisma client
jest.mock('../config/db', () => {
    const mockPrisma = {
        merchant: {
            findUnique: jest.fn(),
            findMany: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
        },
        transaction: {
            findUnique: jest.fn(),
            findMany: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
            count: jest.fn(),
        },
        pspConnection: {
            findUnique: jest.fn(),
            findMany: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
        },
        networkToken: {
            findUnique: jest.fn(),
            findMany: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
        },
        webhookLog: {
            findFirst: jest.fn(),
            findMany: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
        },
        routingRule: {
            findFirst: jest.fn(),
            findMany: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
        },
        dispute: {
            count: jest.fn(),
        },
        threeDSLog: {
            create: jest.fn(),
        },
        refund: {
            findMany: jest.fn(),
            create: jest.fn(),
        },
        $transaction: jest.fn((callback: any) => callback(mockPrisma)),
    };

    return {
        __esModule: true,
        default: mockPrisma,
        prisma: mockPrisma,
    };
});

// ============================================================================
// LOGGER MOCK
// ============================================================================

jest.mock('../utils/logger', () => ({
    logger: {
        info: jest.fn(),
        warn: jest.fn(),
        error: jest.fn(),
        debug: jest.fn(),
    },
}));

// ============================================================================
// ENCRYPTION SERVICE MOCK
// ============================================================================

jest.mock('../services/encryptionService', () => ({
    encrypt: jest.fn((data: string) => ({
        version: 1,
        data: Buffer.from(data).toString('base64'),
        iv: 'mock-iv',
        authTag: 'mock-tag',
        salt: 'mock-salt',
    })),
    decrypt: jest.fn((encrypted: any) => {
        if (typeof encrypted === 'string') return encrypted;
        return Buffer.from(encrypted.data, 'base64').toString();
    }),
    default: {
        encrypt: jest.fn((data: string) => ({
            version: 1,
            data: Buffer.from(data).toString('base64'),
            iv: 'mock-iv',
            authTag: 'mock-tag',
            salt: 'mock-salt',
        })),
        decrypt: jest.fn((encrypted: any) => {
            if (typeof encrypted === 'string') return encrypted;
            return Buffer.from(encrypted.data, 'base64').toString();
        }),
    },
}));

// ============================================================================
// TEST UTILITIES
// ============================================================================

export const testUtils = {
    /**
     * Create a mock merchant
     */
    mockMerchant: (overrides = {}) => ({
        id: 'merchant-123',
        name: 'Test Merchant',
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
        ...overrides,
    }),

    /**
     * Create a mock transaction
     */
    mockTransaction: (overrides = {}) => ({
        id: 'txn-123',
        merchantId: 'merchant-123',
        amount: { toNumber: () => 10000 },
        currency: 'USD',
        status: 'PENDING',
        orderId: 'order-123',
        customerEmail: 'test@example.com',
        customerIP: '127.0.0.1',
        paymentMethod: 'card',
        createdAt: new Date(),
        updatedAt: new Date(),
        metadata: {},
        routingLog: [],
        ...overrides,
    }),

    /**
     * Create a mock PSP connection
     */
    mockPspConnection: (overrides = {}) => ({
        id: 'psp-123',
        merchantId: 'merchant-123',
        pspType: 'STRIPE',
        enabled: true,
        priority: 1,
        credentials: JSON.stringify({
            type: 'STRIPE',
            secret_key: 'sk_test_123',
        }),
        createdAt: new Date(),
        updatedAt: new Date(),
        ...overrides,
    }),

    /**
     * Create mock card details
     */
    mockCardDetails: (overrides = {}) => ({
        number: '4242424242424242',
        expMonth: '12',
        expYear: '2028',
        cvc: '123',
        cardholderName: 'Test User',
        ...overrides,
    }),

    /**
     * Create mock payment request
     */
    mockPaymentRequest: (overrides = {}) => ({
        merchantId: 'merchant-123',
        amount: 10000,
        currency: 'USD',
        paymentMethod: 'card' as const,
        orderId: 'order-123',
        customerEmail: 'test@example.com',
        customerIP: '127.0.0.1',
        ...overrides,
    }),

    /**
     * Wait for async operations
     */
    flushPromises: () => new Promise((resolve) => setImmediate(resolve)),
};

// ============================================================================
// GLOBAL SETUP
// ============================================================================

beforeEach(() => {
    jest.clearAllMocks();
});

afterEach(() => {
    jest.restoreAllMocks();
});

// Suppress console during tests
global.console = {
    ...console,
    log: jest.fn(),
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
};

export default testUtils;
