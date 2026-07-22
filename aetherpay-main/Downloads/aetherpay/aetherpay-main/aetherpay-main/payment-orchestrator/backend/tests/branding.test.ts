import { PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

async function testWhiteLabelBranding() {
    try {
        console.log('--- Connecting via Prisma... ---');
        await prisma.$connect();
        console.log('✅ Connected.\n');
        console.log('=== Testing White-Label Branding Engine ===\n');

        // 1. Setup Merchant
        const merchantId = crypto.randomUUID();
        const merchantEmail = `brand_${crypto.randomUUID().substring(0, 8)}@test.com`;

        console.log(`1. Creating Test Merchant: ${merchantId}`);
        const merchant = await prisma.merchant.create({
            data: {
                id: merchantId,
                name: 'Initial Merchant',
                email: merchantEmail,
                status: 'active',
                plan: 'STARTER'
            }
        });

        console.log('✅ Infrastructure Ready.');

        // Step 2: Update Branding
        console.log('\n2. Updating Merchant Branding...');
        const newBrand = {
            brandName: "Phoenix Payments",
            primaryColor: "#e11d48", // Rose 600
            accentColor: "#0ea5e9",  // Sky 500
            logoUrl: "https://phoenix.com/logo.png"
        };

        await prisma.merchant.update({
            where: { id: merchantId },
            data: newBrand
        });

        console.log('  ✅ Branding updated in DB.');

        // Step 3: Retrieve Branding
        console.log('\n3. Verifying Branding Retrieval...');
        const brand = await prisma.merchant.findUnique({
            where: { id: merchantId },
            select: {
                brandName: true,
                primaryColor: true,
                accentColor: true,
                logoUrl: true
            }
        });

        console.log('  Retrieved Brand Data:', brand);

        if (brand?.brandName === newBrand.brandName && brand?.primaryColor === newBrand.primaryColor) {
            console.log('\n✅ WHITE-LABEL SUCCESS: Branding data is consistent and ready for UI injection!');
        } else {
            console.log('\n❌ WHITE-LABEL FAILED: Data mismatch.');
            process.exit(1);
        }

        // Cleanup
        console.log('\nCleaning up...');
        await prisma.merchant.delete({
            where: { id: merchantId }
        });
        console.log('✅ Cleanup complete.');

    } catch (e: any) {
        console.error('❌ Test Error:', e.message);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

testWhiteLabelBranding();
