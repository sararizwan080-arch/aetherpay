const { Client } = require('pg');

async function createWebhookEventsTable() {
    const client = new Client({
        connectionString: 'postgresql://postgres:password@127.0.0.1:5433/payment_orchestrator?schema=public'
    });
    await client.connect();

    try {
        console.log('Creating webhook_events table specifically...');
        await client.query(`
            CREATE TABLE IF NOT EXISTS "webhook_events" (
                "id" TEXT NOT NULL,
                "pspType" TEXT NOT NULL,
                "eventType" TEXT NOT NULL,
                "pspReference" TEXT,
                "payload" JSONB NOT NULL,
                "processed" BOOLEAN NOT NULL DEFAULT false,
                "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

                CONSTRAINT "webhook_events_pkey" PRIMARY KEY ("id")
            );
        `);
        console.log('Table created or already exists.');

        console.log('Creating indices...');
        await client.query(`CREATE INDEX IF NOT EXISTS "webhook_events_pspType_processed_idx" ON "webhook_events"("pspType", "processed")`);
        await client.query(`CREATE INDEX IF NOT EXISTS "webhook_events_pspReference_idx" ON "webhook_events"("pspReference")`);
        console.log('Indices created.');

    } catch (err) {
        console.error('Error creating table:', err);
    } finally {
        await client.end();
    }
}

createWebhookEventsTable();
