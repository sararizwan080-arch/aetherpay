import { NextRequest } from 'next/server';
import { eventBus, EVENTS } from '@/lib/event-bus';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
    const encoder = new TextEncoder();

    // Create a streaming response
    const stream = new ReadableStream({
        start(controller) {
            const sendEvent = (data: any) => {
                const message = `data: ${JSON.stringify(data)}\n\n`;
                controller.enqueue(encoder.encode(message));
            };

            // Send initial connection message
            sendEvent({ type: 'CONNECTED', timestamp: new Date() });

            // Event Listeners
            const onPaymentProcessed = (data: any) => sendEvent({ type: 'PAYMENT_PROCESSED', data });
            const onPaymentFailed = (data: any) => sendEvent({ type: 'PAYMENT_FAILED', data });

            eventBus.on(EVENTS.PAYMENT_PROCESSED, onPaymentProcessed);
            eventBus.on(EVENTS.PAYMENT_FAILED, onPaymentFailed);

            // Keep connection alive (heartbeat)
            const heartbeat = setInterval(() => {
                controller.enqueue(encoder.encode(': heartbeat\n\n'));
            }, 15000);

            // Cleanup on close
            req.signal.addEventListener('abort', () => {
                clearInterval(heartbeat);
                eventBus.off(EVENTS.PAYMENT_PROCESSED, onPaymentProcessed);
                eventBus.off(EVENTS.PAYMENT_FAILED, onPaymentFailed);
            });
        }
    });

    return new Response(stream, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache, no-transform',
            'Connection': 'keep-alive',
        },
    });
}
