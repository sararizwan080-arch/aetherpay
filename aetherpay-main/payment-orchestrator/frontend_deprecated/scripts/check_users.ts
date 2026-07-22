import { PrismaClient } from '@prisma/client';

async function main() {
    const prisma = new PrismaClient();
    const users = await prisma.user.findMany({ select: { email: true, merchantId: true } });
    console.log(JSON.stringify(users, null, 2));
}

main().catch(console.error);
