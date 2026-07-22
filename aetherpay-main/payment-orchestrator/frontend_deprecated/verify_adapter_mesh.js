const crypto = require('crypto');

async function verifyAdapterMesh() {
    console.log('--- Universal Adapter Mesh Verification ---');

    // 1. Setup Test Key
    const rawKey = 'gpay_live_sk_mesh_test_123';
    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
    const merchantId = 'b22faf57-fb4b-4b68-99fe-a2cf97c52b91';

    const { Client } = require('pg');
    const client = new Client({ connectionString: 'postgresql://postgres:password@127.0.0.1:5433/payment_orchestrator?schema=public' });
    await client.connect();

    console.log('\nSTEP 1: Provisioning Mesh Access...');
    await client.query(`
        INSERT INTO api_keys (id, "keyHash", prefix, name, "merchantId", "createdAt", "updatedAt")
        VALUES (gen_random_uuid(), $1, $2, $3, $4, NOW(), NOW())
        ON CONFLICT ("keyHash") DO NOTHING
    `, [keyHash, 'gpay_live_sk_mesh', 'Mesh Test Key', merchantId]);

    // 2. Inject Checkout Connection
    console.log('STEP 2: Injecting Checkout node into mesh...');
    const ckoId = crypto.randomUUID();
    await client.query(`
        INSERT INTO psp_connections (id, "merchantId", "pspType", name, credentials, status, "isLive", priority)
        VALUES ($1, $2, 'CHECKOUT', 'Mesh Test Checkout', '{"api_key": "enc_sk_test_123"}', 'ACTIVE', true, 100)
        ON CONFLICT (id) DO NOTHING
    `, [ckoId, merchantId]);

    // 3. Test v1 API (Should hit Checkout due to high priority)
    console.log('\nSTEP 3: Testing checkout node execution...');
    try {
        const response = await fetch('http://localhost:3000/api/v1/payments', {
            method: 'POST',
            body: JSON.stringify({
                amount: 88.00,
                currency: 'USD',
                customerEmail: 'mesh@aetherpay.com'
            }),
            headers: {
                'Authorization': `Bearer ${rawKey}`,
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();
        console.log('Checkout Node Result:', JSON.stringify(data, null, 2));

        if (data.psp_reference?.startsWith('cko-')) {
            console.log('\n✅ CHECKOUT NODE VERIFIED: Adapter mesh successfully routed to Checkout.com.');
        }
    } catch (error) {
        console.error('Checkout Test Error:', error.message);
    }

    // 4. Test Stripe Fallback (Temporarily deactivate Checkout)
    console.log('\nSTEP 4: Testing Stripe fallback node...');
    await client.query(`UPDATE psp_connections SET status = 'INACTIVE' WHERE id = $1`, [ckoId]);

    try {
        const response = await fetch('http://localhost:3000/api/v1/payments', {
            method: 'POST',
            body: JSON.stringify({
                amount: 42.00,
                currency: 'EUR'
            }),
            headers: {
                'Authorization': `Bearer ${rawKey}`,
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();
        console.log('Stripe Node Result:', JSON.stringify(data, null, 2));

        if (data.psp_reference?.startsWith('pi_')) {
            console.log('\n✅ STRIPE NODE VERIFIED: Adapter mesh successfully fell back to Stripe.');
        }
    } catch (error) {
        console.error('Stripe Test Error:', error.message);
    } finally {
        // Cleanup
        await client.query('DELETE FROM api_keys WHERE "keyHash" = $1', [keyHash]);
        await client.query('DELETE FROM psp_connections WHERE id = $1', [ckoId]);
        await client.end();
    }
}

verifyAdapterMesh();
