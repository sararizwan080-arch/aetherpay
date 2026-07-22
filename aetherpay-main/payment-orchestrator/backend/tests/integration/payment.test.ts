import request from 'supertest';
import app from '../../src/app';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
let testMerchantId: string;
let testApiKey: string;

describe('POST /api/payments', () => {

    beforeAll(async () => {
        // Cleanup
        try {
            await prisma.transaction.deleteMany();
            await prisma.aPIKey.deleteMany();
            await prisma.merchant.deleteMany();
        } catch (e) {
            console.log('Cleanup warning:', e);
        }

        // Seed Test Merchant
        const merchant = await prisma.merchant.create({
            data: {
                id: 'mer_test_integration',
                name: 'Test Corp Integration',
                email: 'test_int@corp.com',
                country: 'US',
                status: 'ACTIVE'
            }
        });
        testMerchantId = merchant.id;

        // Create API Key
        // Warning: This depends on how authMiddleware matches keys.
        // Assuming simple hash check for this test if existing code does that.
        // If real code uses `bcrypt`, we need to match that.
        // Looking at previous authMiddleware viewing: 
        // const keyHash = createHash('sha256').update(apiKey).digest('hex');

        const rawKey = 'pk_test_integration_123';
        const hashedPassword = require('crypto').createHash('sha512').update(rawKey).digest('hex');

        await prisma.aPIKey.create({
            data: {
                id: 'key_test_integration',
                merchantId: merchant.id,
                name: 'Test Key Integration',
                prefix: 'pk_test',
                keyHash: hashedPassword
            }
        });

        testApiKey = rawKey;
    });

    afterAll(async () => {
        await prisma.$disconnect();
    });

    it('should create a payment successfully with valid API Key', async () => {
        const res = await request(app)
            .post('/api/payments')
            .set('x-api-key', testApiKey)
            .send({
                amount: 100,
                currency: 'USD',
                paymentMethod: 'CARD',
                token: 'tok_visa',  // Will trigger "Standard" flow in mock
                metadata: { orderId: 'ord_int_1' }
            });

        expect(res.status).toBe(201);
        expect(res.body.id).toBeDefined();
        expect(res.body.merchantId).toBe(testMerchantId);
    });

    it('should fail (401) without API Key', async () => {
        const res = await request(app)
            .post('/api/payments')
            .send({ amount: 100, currency: 'USD' });

        expect(res.status).toBe(401);
    });

    it('should fail (400) with missing currency', async () => {
        const res = await request(app)
            .post('/api/payments')
            .set('x-api-key', testApiKey)
            .send({ amount: 100 });

        expect(res.status).toBe(400);
    });
});
