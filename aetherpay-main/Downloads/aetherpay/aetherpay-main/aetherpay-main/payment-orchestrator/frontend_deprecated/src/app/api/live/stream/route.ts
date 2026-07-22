import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
        async start(controller) {
            const sendEvent = (data: any) => {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
            };

            // Simulate live transactions flowing through the mesh
            const interval = setInterval(() => {
                const psps = ["Stripe", "Adyen", "PayPal", "Checkout.com"];
                const psp = psps[Math.floor(Math.random() * psps.length)];
                const amount = (Math.random() * 500).toFixed(2);
                const status = Math.random() > 0.1 ? "SUCCESS" : "FAIL_RETRY";

                sendEvent({
                    id: Math.random().toString(36).substr(2, 9),
                    amount,
                    currency: "EUR",
                    psp,
                    status,
                    timestamp: new Date().toISOString(),
                    type: "PAYMENT_INTENT"
                });
            }, 3000); // Pulse every 3 seconds

            req.signal.onabort = () => {
                clearInterval(interval);
                controller.close();
            };
        },
    });

    return new Response(stream, {
        headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        },
    });
}
