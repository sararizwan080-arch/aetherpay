import { PrismaClient } from '@repo/database';
import { encrypt } from './services/encryptionService';

const prisma = new PrismaClient();

async function main() {
    const merchantId = "23f9b5a2-78ed-4f6b-93d6-ed5c56382157";

    console.log('--- SEEDING PSP CONNECTIONS ---');

    // 1. Mollie
    await prisma.pSPConnection.create({
        data: {
            merchantId,
            pspType: "MOLLIE",
            name: "Mollie Test",
            isLive: false,
            credentials: {
                api_key: encrypt("test_edfx7JnB59Q2pg5HRTwKk66AgFgchC"),
                profile_id: encrypt("pfl_JBMdVt5FUd")
            } as any
        }
    });
    console.log('Seeded Mollie');

    // 2. Lemon Squeezy
    await prisma.pSPConnection.create({
        data: {
            merchantId,
            pspType: "LEMONSQUEEZY",
            name: "Lemon Squeezy Store",
            isLive: false,
            credentials: {
                store_id: encrypt("800224")
            } as any
        }
    });
    console.log('Seeded Lemon Squeezy');

    console.log('All connections seeded for merchant:', merchantId);
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
