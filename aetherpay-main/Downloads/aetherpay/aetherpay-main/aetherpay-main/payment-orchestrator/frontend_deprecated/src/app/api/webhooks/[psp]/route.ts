import { NextRequest, NextResponse } from 'next/server';
import { AdapterFactory } from '@/lib/adapters/factory';
import { updateTransactionFromWebhook, logWebhookEvent, WebhookData } from '@/lib/webhook-processor';

export async function POST(
    request: NextRequest,
    { params }: { params: { psp: string } }
) {
    try {
        const pspType = params.psp.toUpperCase();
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

        // Log the error
        await logWebhookEvent({
            pspType: params.psp.toUpperCase(),
            eventType: 'webhook_error',
            payload: { error: error.message },
            processed: false
        });

        // Still return 200 to prevent retries
        return NextResponse.json({ received: true, error: error.message });
    }
}

// GET endpoint for webhook verification (some PSPs ping the endpoint)
export async function GET(
    request: NextRequest,
    { params }: { params: { psp: string } }
) {
    return NextResponse.json({
        status: 'active',
        psp: params.psp,
        endpoint: `/api/webhooks/${params.psp}`
    });
}
