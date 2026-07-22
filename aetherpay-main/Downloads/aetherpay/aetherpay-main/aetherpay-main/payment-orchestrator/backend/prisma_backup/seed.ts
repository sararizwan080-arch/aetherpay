import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('Seeding database...');

    // 1. Create Default Merchant (God Mode Admin or Test Merchant)
    const merchant = await prisma.merchant.upsert({
        where: { email: 'admin@paymentorchestrator.com' },
        update: {},
        create: {
            name: 'Global Test Merchant',
            email: 'admin@paymentorchestrator.com',
            status: 'active',
            country: 'DE',
            industry: 'E-commerce',
            webhookUrl: 'https://webhook.site/test-uuid',
        },
    });

    console.log({ merchant });

    // 2. Create API Key
    const apiKey = await prisma.aPIKey.create({
        data: {
            merchantId: merchant.id,
            keyHash: 'hashed_secret_key_123', // In prod, hash this
            prefix: 'pk_live_',
            name: 'Default Production Key',
        },
    });

    console.log({ apiKey });

    // 3. Create Routing Rule
    // If amount > 100 EUR -> use NMI, else EmerchantPay
    const rule = await prisma.routingRule.create({
        data: {
            merchantId: merchant.id,
            name: 'High Value Routing',
            priority: 10,
            conditions: [
                { field: 'amount', operator: 'gt', value: 100 }
            ],
            action: 'ROUTE_TO_PSP',
            targetPspId: 'test_psp_nmi_id', // Placeholder
        },
    });

    console.log({ rule });

    console.log('Seeding finished.');
}

main()
    .then(async () => {
        await prisma.$disconnect();
    })
    .catch(async (e) => {
        console.error(e);
        await prisma.$disconnect();
        process.exit(1);
    });
