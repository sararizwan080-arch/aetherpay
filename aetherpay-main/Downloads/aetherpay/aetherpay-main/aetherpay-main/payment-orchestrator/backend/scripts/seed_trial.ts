import { PrismaClient, BillingModel } from '@prisma/client';
import { walletService } from '../src/services/walletService';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Seeding Trial Merchant...');

    // 1. Create Merchant with default "PREPAID" model
    const merchant = await prisma.merchant.create({
        data: {
            name: "Trial Startups Inc",
            email: `founder_${Date.now()}@startup.com`,
            status: "active",
            plan: "STARTER",
            billingModel: BillingModel.PREPAID,
            creditBalance: 0, // Start at 0, then Grant
            routingPreference: "SPEED",
            apiKeys: {
                create: {
                    prefix: "pk_test",
                    keyHash: "hashed_secret_key"
                }
            }
        }
    });

    console.log(`✅ Created Merchant: ${merchant.name} (${merchant.id})`);

    // 2. Grant The "Free Drug" ($5.00 Trial)
    await walletService.addCredits(
        merchant.id,
        5.00,
        "GIFT_signup",
        "🎉 Welcome to Godpay! Here is $5.00 to start."
    );

    console.log(`🎁 Granted $5.00 Trial Credits`);
    console.log(`💰 Current Balance: $${(await walletService.getBalance(merchant.id))?.creditBalance}`);
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
