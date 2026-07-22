
import { PrismaClient, PayoutMethod, PspVisibility } from '@repo/database';
import { platformPspService } from '../services/platformPspService';
import { routingEngine } from '../services/routingEngine';

const prisma = new PrismaClient();

async function main() {
    console.log('--- Starting Hidden PSP Verification ---');

    // 1. Create Test Merchant
    const merchant = await prisma.merchant.create({
        data: {
            name: 'Test Merchant Hidden PSP',
            email: `test-hidden-${Date.now()}@example.com`,
            preferredPayoutMethod: PayoutMethod.CRYPTO_USDC,
            status: 'active'
        }
    });
    console.log(`Created merchant: ${merchant.id} with pref: ${merchant.preferredPayoutMethod}`);

    // 2. Create Hidden Platform PSP
    const hiddenPsp = await platformPspService.createPlatformPsp({
        name: 'Hidden USDC Provider',
        pspType: '2ACCEPT',
        credentials: { key: 'test' },
        visibility: 'HIDDEN',
        payoutMethod: PayoutMethod.CRYPTO_USDC,
        isLive: true,
        displayName: 'AetherPay Network'
    });
    console.log(`Created hidden PSP: ${hiddenPsp.id} (${hiddenPsp.name})`);

    // 3. Evaluate Routing (should fallback to hidden PSP)
    const context = {
        merchantId: merchant.id,
        amount: 100,
        currency: 'USD',
        country: 'US'
    };

    console.log('Evaluating routing rules...');
    const decision = await routingEngine.evaluate(context);

    console.log('Decision:', JSON.stringify(decision, null, 2));

    if (decision.pspConnectionIds.includes(hiddenPsp.id)) {
        console.log('SUCCESS: Routing fell back to hidden PSP!');
    } else {
        console.error('FAILURE: Hidden PSP not found in decision.');
    }

    // 4. Verify Service Method
    const availableParams = await platformPspService.getAllAvailablePsps(merchant.id, PayoutMethod.CRYPTO_USDC);
    const hiddenInList = availableParams.find(p => p.id === hiddenPsp.id);
    console.log(`Hidden PSP present in backend service: ${!!hiddenInList}`);

    // Cleanup
    console.log('Cleaning up...');
    await prisma.merchant.delete({ where: { id: merchant.id } });
    await prisma.pspConnection.delete({ where: { id: hiddenPsp.id } });
    console.log('Cleanup complete.');
}

main()
    .catch(console.error)
    .finally(async () => {
        await prisma.$disconnect();
        // Force exit because Redis client might keep connection open
        process.exit(0);
    });
