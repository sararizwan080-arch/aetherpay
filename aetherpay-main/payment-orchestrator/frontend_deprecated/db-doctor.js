const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
    console.log("--- DB DOCTOR ---");
    try {
        const userCount = await prisma.user.count();
        const merchantCount = await prisma.merchant.count();
        console.log(`Users: ${userCount}, Merchants: ${merchantCount}`);

        const users = await prisma.user.findMany({
            include: { merchant: true }
        });

        users.forEach(u => {
            console.log(`User: ${u.email}, MerchantId: ${u.merchantId}, linked: ${!!u.merchant}`);
        });

        const connections = await prisma.pSPConnection.count();
        console.log(`PSP Connections: ${connections}`);

    } catch (err) {
        console.error("Doctor failed:", err);
    } finally {
        await prisma.$disconnect();
    }
}

main();
