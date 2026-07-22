const crypto = require('crypto');

async function verifyV1() {
    console.log('--- v1 Unified Payment API Verification ---');

    // 1. Setup Mock Identity Mesh
    const environment = 'live';
    const type = 'sk';
    const randomBytes = crypto.randomBytes(24).toString('hex');
    const rawKey = `gpay_${environment}_${type}_${randomBytes}`;
    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
    const prefix = `gpay_${environment}_${type}_${randomBytes.substring(0, 4)}`;

    const merchantId = 'b22faf57-fb4b-4b68-99fe-a2cf97c52b91';

    console.log('\nSTEP 1: Injecting Access Mesh Key...');
    const { Client } = require('pg');
    const client = new Client({ connectionString: 'postgresql://postgres:password@127.0.0.1:5433/payment_orchestrator?schema=public' });
    await client.connect();
    await client.query(`
        INSERT INTO api_keys (id, "keyHash", prefix, name, "merchantId", "createdAt", "updatedAt")
        VALUES (gen_random_uuid(), $1, $2, $3, $4, NOW(), NOW())
    `, [keyHash, prefix, 'v1 Verification Key', merchantId]);

    console.log('\nSTEP 2: Testing v1 API (Visa Card)...');
    try {
        const response = await fetch('http://localhost:3000/api/v1/payments', {
            method: 'POST',
            body: JSON.stringify({
                amount: 1500.00,
                currency: 'USD',
                customerEmail: 'v1-test@aetherpay.com',
                cardData: {
                    number: '4111111111111111' // Visa
                }
            }),
            headers: {
                'Authorization': `Bearer ${rawKey}`,
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();
        console.log('Response Status:', response.status);
        console.log('Response Data:', JSON.stringify(data, null, 2));

        if (data.success) {
            console.log('\n✅ VERIFICATION SUCCESSFUL: v1 API processed payment with intelligence.');
        } else {
            console.log('\n❌ VERIFICATION FAILED: API rejected the request.');
        }
    } catch (error) {
        console.error('\n❌ VERIFICATION ERROR:', error.message);
    }

    console.log('\nSTEP 3: Testing v1 API (Mastercard BIN)...');
    try {
        const response = await fetch('http://localhost:3000/api/v1/payments', {
            method: 'POST',
            body: JSON.stringify({
                amount: 250.00,
                currency: 'EUR',
                customerEmail: 'mc-test@aetherpay.com',
                cardData: {
                    number: '5555444433332222' // Mastercard
                }
            }),
            headers: {
                'Authorization': `Bearer ${rawKey}`,
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();
        console.log('Response Status:', response.status);
        console.log('Response Data:', JSON.stringify(data, null, 2));
    } catch (error) {
        console.error('\n❌ VERIFICATION ERROR (Step 3):', error.message);
    } finally {
        await client.query('DELETE FROM api_keys WHERE "keyHash" = $1', [keyHash]);
        await client.end();
    }
}

verifyV1();
