import { PrismaClient } from '@repo/database';
import { encrypt } from './services/encryptionService';

const prisma = new PrismaClient();

async function main() {
    const merchantId = "23f9b5a2-78ed-4f6b-93d6-ed5c56382157";

    console.log('--- SEEDING dLOCAL CONNECTION ---');

    await prisma.pspConnection.create({
        data: {
            merchantId,
            pspType: "DLOCAL",
            name: "dLocal Production",
            isLive: false,
            credentials: {
                x_login: encrypt("bhyTwrZJHh"),
                x_trans_key: encrypt("B0UNdkOmXI"),
                secret_key: encrypt("Nv5mb7cNxtOZbkozLpRE1m6QD3uQCmRRY")
            } as any
        }
    });

    console.log('Seeded dLocal for merchant:', merchantId);
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
