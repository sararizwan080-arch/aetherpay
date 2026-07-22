import { PrismaClient } from '@prisma/client';

async function main() {
    const prisma = new PrismaClient();
    const merchantId = '23f9b5a2-78ed-4f6b-93d6-ed5c56382157';

    console.log(`Checking for merchant ${merchantId}...`);
    const existing = await prisma.merchant.findUnique({ where: { id: merchantId } });

    if (!existing) {
        console.log('Creating test merchant...');
        await prisma.merchant.create({
            data: {
                id: merchantId,
                name: 'Test Merchant',
                email: 'test@aetherpay.dev',
                status: 'active',
                plan: 'PRO'
            }
        });
        console.log('✅ Merchant Created.');
    } else {
        console.log('✅ Merchant already exists.');
    }
}

main().catch(console.error);
