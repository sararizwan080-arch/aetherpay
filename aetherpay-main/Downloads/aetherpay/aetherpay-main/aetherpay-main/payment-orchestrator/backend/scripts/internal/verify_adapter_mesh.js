const crypto = require('crypto');
const { Client } = require('pg');

async function verifyAdapterMesh() {
    console.log('=== AetherPay Universal Adapter Mesh Verification ===\n');

    const client = new Client({
        connectionString: 'postgresql://postgres:password@127.0.0.1:5433/payment_orchestrator?schema=public'
    });
    await client.connect();

    // Step 1: Create test merchant and API key
    console.log('Step 1: Setting up test merchant...');
    const merchantId = crypto.randomUUID();
    const rawKey = `gpay_live_sk_${crypto.randomBytes(12).toString('hex')}`;
    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');

    await client.query(`
        INSERT INTO merchants (id, name, email, status, plan, "createdAt", "updatedAt")
        VALUES ($1, 'Test Merchant', 'test@aetherpay.com', 'active', 'PRO', NOW(), NOW())
    `, [merchantId]);

    await client.query(`
        INSERT INTO api_keys (id, "keyHash", prefix, name, "merchantId", "createdAt")
        VALUES (gen_random_uuid(), $1, $2, 'Test Key', $3, NOW())
    `, [keyHash, 'gpay_sk_test', merchantId]);

    console.log(`✓ Merchant created: ${merchantId}`);
    console.log(`✓ API Key: ${rawKey.substring(0, 20)}...`);

    // Step 2: Add Checkout.com PSP connection
    console.log('\nStep 2: Adding Checkout.com PSP connection...');
    const pspId = crypto.randomUUID();
    await client.query(`
        INSERT INTO psp_connections (id, "merchantId", "pspType", name, credentials, "isLive", priority, "createdAt", "updatedAt")
        VALUES ($1, $2, 'CHECKOUT', 'Test Checkout', '{"api_key": "test_key_123"}', true, 100, NOW(), NOW())
    `, [pspId, merchantId]);

    console.log(`✓ PSP Connection created: ${pspId}`);

    // Step 3: Wait for server to be ready
    console.log('\nStep 3: Waiting for Next.js server...');
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Step 4: Test payment processing
    console.log('\nStep 4: Testing payment processing...');
    try {
        const response = await fetch('http://localhost:3000/api/v1/payments', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${rawKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                amount: 150.00,
                currency: 'USD',
                customerEmail: 'customer@example.com'
            })
        });

        const contentType = response.headers.get('content-type');
        console.log(`Response Status: ${response.status}`);
        console.log(`Content-Type: ${contentType}`);

        if (contentType && contentType.includes('application/json')) {
            const data = await response.json();
            console.log('\n✅ SUCCESS! Payment API Response:');
            console.log(JSON.stringify(data, null, 2));

            if (data.success && data.psp_reference) {
                console.log('\n🎉 ADAPTER MESH VERIFIED!');
                console.log(`   Transaction ID: ${data.transaction_id}`);
                console.log(`   PSP Reference: ${data.psp_reference}`);
                console.log(`   Amount: ${data.amount} ${data.currency}`);
            }
        } else {
            const text = await response.text();
            console.log('\n❌ ERROR: Received HTML instead of JSON');
            console.log('First 500 chars:', text.substring(0, 500));
        }

    } catch (error) {
        console.error('\n❌ Request failed:', error.message);
    }

    // Cleanup
    console.log('\nCleaning up test data...');
    await client.query('DELETE FROM api_keys WHERE "merchantId" = $1', [merchantId]);
    await client.query('DELETE FROM psp_connections WHERE "merchantId" = $1', [merchantId]);
    await client.query('DELETE FROM transactions WHERE "merchantId" = $1', [merchantId]);
    await client.query('DELETE FROM merchants WHERE id = $1', [merchantId]);

    await client.end();
    console.log('✓ Cleanup complete\n');
}

verifyAdapterMesh().catch(err => {
    console.error('Verification failed:', err);
    process.exit(1);
});
