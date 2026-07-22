import axios from "axios";
import crypto from "crypto";
import { eventBus, EVENTS, PaymentEventPayload } from "./event-bus";
import { prisma } from "./prisma";

export class WebhookDispatcher {
    static init() {
        console.log("AetherPay: Initializing Webhook Dispatcher mesh...");

        eventBus.on(EVENTS.PAYMENT_PROCESSED, (payload: PaymentEventPayload) => {
            this.dispatch(payload);
        });

        eventBus.on(EVENTS.PAYMENT_FAILED, (payload: PaymentEventPayload) => {
            this.dispatch(payload);
        });
    }

    private static async dispatch(payload: PaymentEventPayload, attempt: number = 1) {
        try {
            const merchant = await prisma.merchant.findUnique({
                where: { id: payload.merchantId },
                select: { webhookUrl: true, webhookSecret: true }
            });

            if (!merchant?.webhookUrl) return;

            const body = JSON.stringify({
                event: payload.status === 'SUCCESS' ? 'payment.succeeded' : 'payment.failed',
                data: {
                    id: payload.id,
                    amount: payload.amount,
                    currency: payload.currency,
                    status: payload.status,
                    psp: payload.psp,
                    processed_at: payload.timestamp
                }
            });

            const signature = merchant.webhookSecret
                ? crypto.createHmac('sha256', merchant.webhookSecret).update(body).digest('hex')
                : null;

            const response = await axios.post(merchant.webhookUrl, body, {
                headers: {
                    'Content-Type': 'application/json',
                    'X-AetherPay-Signature': signature || '',
                    'User-Agent': 'AetherPay-Webhook-Dispatcher/2.0'
                },
                timeout: 10000
            });

            // Log Success
            await (prisma as any).webhookLog.create({
                data: {
                    merchantId: payload.merchantId,
                    event: payload.status,
                    payload: JSON.parse(body),
                    responseCode: response.status,
                    responseBody: String(response.data).substring(0, 1000),
                    attempt,
                    success: true
                }
            });

            console.log(`Webhook Sent: ${payload.id} -> ${merchant.webhookUrl}`);

        } catch (err: any) {
            console.error(`Webhook Failure (Attempt ${attempt}): ${payload.id}`, err.message);

            // Exponential Backoff Retry (Max 3 attempts)
            if (attempt < 3) {
                const delay = Math.pow(2, attempt) * 1000;
                setTimeout(() => this.dispatch(payload, attempt + 1), delay);
            }

            // Log Failure
            await (prisma as any).webhookLog.create({
                data: {
                    merchantId: payload.merchantId,
                    event: payload.status,
                    payload: { error: err.message },
                    responseCode: err.response?.status || 500,
                    responseBody: String(err.response?.data || "Timeout/Network Error").substring(0, 1000),
                    attempt,
                    success: false
                }
            });
        }
    }
}
