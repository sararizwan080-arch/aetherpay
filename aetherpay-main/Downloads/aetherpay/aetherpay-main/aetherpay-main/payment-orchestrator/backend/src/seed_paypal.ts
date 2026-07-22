import { PrismaClient } from '@repo/database';
import { encrypt } from './services/encryptionService';

const prisma = new PrismaClient();

async function main() {
    const merchantId = "23f9b5a2-78ed-4f6b-93d6-ed5c56382157";

    const stripeKey = process.env.STRIPE_PUBLISHABLE_KEY;
    const stripeSecret = process.env.STRIPE_SECRET_KEY;
    const paypalId = process.env.PAYPAL_CLIENT_ID;
    const paypalSecret = process.env.PAYPAL_SECRET_KEY;

    if (!stripeKey || !stripeSecret) throw new Error("Stripe credentials missing in env");
    if (!paypalId || !paypalSecret) throw new Error("PayPal credentials missing in env");

    // 1. Add Stripe
    await prisma.pSPConnection.create({
        data: {
            merchantId,
            pspType: "STRIPE",
            name: "Stripe Master",
            isLive: false,
            credentials: {
                publishable_key: await encrypt(stripeKey),
                secret_key: await encrypt(stripeSecret)
            } as any
        }
    });

    // 2. Add PayPal
    await prisma.pSPConnection.create({
        data: {
            merchantId,
            pspType: "PAYPAL",
            name: "PayPal Sandbox",
            isLive: false,
            credentials: {
                client_id: await encrypt(paypalId),
                secret_key: await encrypt(paypalSecret)
            } as any
        }
    });

    console.log('Seeded Stripe and PayPal connections for merchant:', merchantId);
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
