const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
    console.log("--- REPAIRING USER-MERCHANT LINK ---");
    try {
        const user = await prisma.user.findFirst({ where: { email: "jigswanindia@gmail.com" } });
        const merchant = await prisma.merchant.findFirst();

        if (user && merchant) {
            if (!user.merchantId) {
                await prisma.user.update({
                    where: { id: user.id },
                    data: { merchantId: merchant.id }
                });
                console.log(`Successfully linked user ${user.email} to merchant ${merchant.name} (${merchant.id})`);
            } else {
                console.log("User already linked.");
            }
        } else {
            console.log("User or Merchant not found.");
        }
    } catch (err) {
        console.error("Repair failed:", err);
    } finally {
        await prisma.$disconnect();
    }
}

main();
