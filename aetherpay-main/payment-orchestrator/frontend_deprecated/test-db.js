const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
    datasources: {
        db: {
            url: "postgresql://postgres:password@127.0.0.1:5433/payment_orchestrator?schema=public"
        },
    },
});

async function main() {
    try {
        console.log('Testing direct connection from frontend...');
        const result = await prisma.$queryRaw`SELECT NOW()`;
        console.log('Connection successful:', result);
    } catch (e) {
        console.error('Connection failed:', e);
    } finally {
        await prisma.$disconnect();
    }
}

main();
