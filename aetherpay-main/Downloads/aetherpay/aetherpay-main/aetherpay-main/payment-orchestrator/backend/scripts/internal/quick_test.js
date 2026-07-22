const crypto = require('crypto');
const { Client } = require('pg');
const fs = require('fs');

async function quickTest() {
    const client = new Client({
        connectionString: 'postgresql://postgres:password@127.0.0.1:5433/payment_orchestrator?schema=public'
    });
    await client.connect();

    const merchantId = crypto.randomUUID();
    const rawKey = `gpay_live_sk_${crypto.randomBytes(12).toString('hex')}`;
    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');

    await client.query(`
        INSERT INTO merchants (id, name, email, status, plan, "createdAt", "updatedAt")
        VALUES ($1, 'Test', 'test@test.com', 'active', 'PRO', NOW(), NOW())
    `, [merchantId]);

    await client.query(`
        INSERT INTO api_keys (id, "keyHash", prefix, name, "merchantId", "createdAt")
        VALUES (gen_random_uuid(), $1, 'gpay_sk', 'Test', $2, NOW())
    `, [keyHash, merchantId]);

    await client.query(`
        INSERT INTO psp_connections (id, "merchantId", "pspType", name, credentials, "isLive", priority, "createdAt", "updatedAt")
        VALUES (gen_random_uuid(), $1, 'CHECKOUT', 'Test', '{"api_key": "test"}', true, 100, NOW(), NOW())
    `, [merchantId]);

    console.log('Testing with key:', rawKey.substring(0, 25) + '...');

    const response = await fetch('http://localhost:3000/api/v1/payments', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${rawKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            amount: 100,
            currency: 'USD'
        })
    });

    const data = await response.json();

    const result = {
        status: response.status,
        success: data.success,
        transaction_id: data.transaction_id,
        psp_reference: data.psp_reference,
        amount: data.amount,
        currency: data.currency,
        full_response: data
    };

    fs.writeFileSync('test_result.json', JSON.stringify(result, null, 2));
    console.log('\n✅ RESULT:', JSON.stringify(result, null, 2));

    // Cleanup
    await client.query('DELETE FROM transactions WHERE "merchantId" = $1', [merchantId]);
    await client.query('DELETE FROM api_keys WHERE "merchantId" = $1', [merchantId]);
    await client.query('DELETE FROM psp_connections WHERE "merchantId" = $1', [merchantId]);
    await client.query('DELETE FROM merchants WHERE id = $1', [merchantId]);
    await client.end();
}

quickTest().catch(console.error);
