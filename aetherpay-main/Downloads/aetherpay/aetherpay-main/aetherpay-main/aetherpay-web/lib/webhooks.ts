import crypto from "crypto";
import { prisma } from "./prisma";

export async function dispatchWebhook(merchantId: string, event: string, data: any) {
    try {
        const merchant = await prisma.merchant.findUnique({
            where: { id: merchantId },
            select: { webhookUrl: true, webhookSecret: true }
        });

        if (!merchant?.webhookUrl) {
            console.log(`No webhook URL configured for merchant ${merchantId}`);
            return;
        }

        const payload = JSON.stringify({
            id: crypto.randomUUID(),
            event,
            created: new Date().toISOString(),
            data
        });

        const signature = merchant.webhookSecret
            ? crypto.createHmac("sha256", merchant.webhookSecret).update(payload).digest("hex")
            : null;

        const headers: Record<string, string> = {
            "Content-Type": "application/json",
            "X-AetherPay-Event": event,
        };

        if (signature) {
            headers["X-AetherPay-Signature"] = signature;
        }

        console.log(`Dispatching webhook ${event} to ${merchant.webhookUrl}`);

        let responseCode = 0;
        let responseBody = "";
        let success = false;

        try {
            const response = await fetch(merchant.webhookUrl, {
                method: "POST",
                headers,
                body: payload,
            });

            responseCode = response.status;
            responseBody = await response.text();
            success = response.ok;
        } catch (err: any) {
            console.error(`Webhook dispatch error for ${merchant.webhookUrl}:`, err.message);
            responseBody = err.message;
        }

        // Log the attempt
        await prisma.webhookLog.create({
            data: {
                merchantId,
                event,
                payload: JSON.parse(payload),
                responseCode,
                responseBody: responseBody.substring(0, 1000), // Limit size
                success,
                idempotencyKey: crypto.randomUUID(),
            }
        });

        return success;

    } catch (error) {
        console.error("Critical error in dispatchWebhook:", error);
    }
}
