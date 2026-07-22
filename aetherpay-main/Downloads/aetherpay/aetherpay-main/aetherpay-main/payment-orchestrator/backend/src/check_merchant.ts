import { PrismaClient } from '@repo/database';

const prisma = new PrismaClient();

async function main() {
    const merchant = await prisma.merchant.findFirst();
    console.log('--- MERCHANT ---');
    console.log(JSON.stringify(merchant, null, 2));

    const connections = await prisma.pSPConnection.findMany();
    console.log('--- CONNECTIONS ---');
    console.log(JSON.stringify(connections, null, 2));
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
