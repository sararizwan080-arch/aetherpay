import { NextRequest, NextResponse } from 'next/server';
import { AdapterFactory } from '@/lib/adapters/factory';
import { updateTransactionFromWebhook, logWebhookEvent, WebhookData } from '@/lib/webhook-processor';

export const dynamic = 'force-dynamic';

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ psp: string }> }
) {
    try {
        const { psp } = await params;
        const pspType = psp.toUpperCase();
        console.log(`Webhook received for PSP: ${pspType}`);

        // Get signature from headers (different PSPs use different header names)
        const signature =
            request.headers.get('stripe-signature') ||
            request.headers.get('cko-signature') ||
            request.headers.get('x-adyen-signature') ||
            '';

        const payload = await request.json();

        // Log the webhook attempt
        await logWebhookEvent({
            pspType,
            eventType: 'webhook_received',
            payload,
            processed: false
        });

        // Get adapter instance (with empty credentials for webhook handling)
        let adapter;
        try {
            adapter = AdapterFactory.getAdapter(pspType, {});
        } catch (error) {
            console.error(`Unsupported PSP for webhooks: ${pspType}`);
            return NextResponse.json(
                { error: 'Unsupported PSP type' },
                { status: 400 }
            );
        }

        // Check if adapter supports webhooks
        if (!adapter.handleWebhook) {
            console.error(`PSP ${pspType} does not support webhooks`);
            return NextResponse.json(
                { error: 'Webhooks not supported for this PSP' },
                { status: 400 }
            );
        }

        // Process webhook through adapter
        const webhookData = await adapter.handleWebhook(payload, signature) as WebhookData;

        // Update transaction in database
        const result = await updateTransactionFromWebhook(webhookData);

        // Log successful processing
        await logWebhookEvent({
            pspType,
            eventType: webhookData.eventType,
            pspReference: webhookData.pspReference,
            payload,
            processed: result.success
        });

        if (!result.success) {
            console.warn(`Webhook processing failed: ${result.reason}`);
        }

        // Always return 200 to PSP (even if we couldn't process it)
        // This prevents PSP from retrying unnecessarily
        return NextResponse.json({ received: true });

    } catch (error: any) {
        console.error('Webhook error:', error);

        // Use default psp usage if available or safe fallback log
        // Re-read params promise in catch block might be redundant if we failed before await
        // so we access via closure if possible, but let's just use generic error handling

        // Log the error
        try {
            // Try to get psp safely if params promise resolved
            const pspSafe = (await params).psp.toUpperCase();
            await logWebhookEvent({
                pspType: pspSafe,
                eventType: 'webhook_error',
                payload: { error: error.message },
                processed: false
            });
        } catch (e) {
            // Params failed to resolve or logging failed
            console.error('Failed to log webhook error event', e);
        }

        // Still return 200 to prevent retries
        return NextResponse.json({ received: true, error: error.message });
    }
}

// GET endpoint for webhook verification (some PSPs ping the endpoint)
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ psp: string }> }
) {
    const { psp } = await params;
    return NextResponse.json({
        status: 'active',
        psp: psp,
        endpoint: `/api/webhooks/${psp}`
    });
}
