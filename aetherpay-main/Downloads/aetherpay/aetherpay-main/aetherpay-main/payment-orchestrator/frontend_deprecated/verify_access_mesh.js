const axios = require('axios');
const crypto = require('crypto');

async function verify() {
    console.log('--- Access Mesh Verification ---');

    // 1. In a real scenario, the merchant gets this from the dashboard
    // We'll mimic the generation here just to test the logic
    const environment = 'live';
    const type = 'sk';
    const randomBytes = crypto.randomBytes(24).toString('hex');
    const rawKey = `gpay_${environment}_${type}_${randomBytes}`;
    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
    const prefix = `gpay_${environment}_${type}_${randomBytes.substring(0, 4)}`;

    console.log('Simulated Raw Key:', rawKey);
    console.log('Simulated Key Hash:', keyHash);

    // 2. We need a real merchant ID from the DB to test a "real" request
    const merchantId = 'b22faf57-fb4b-4b68-99fe-a2cf97c52b91';

    console.log('\nSTEP 1: Injecting key into DB...');
    // We use raw SQL to inject the key for testing
    const { Client } = require('pg');
    const client = new Client({ connectionString: 'postgresql://postgres:password@127.0.0.1:5433/payment_orchestrator?schema=public' });
    await client.connect();
    await client.query(`
        INSERT INTO api_keys (id, "keyHash", prefix, name, "merchantId", "createdAt", "updatedAt")
        VALUES (gen_random_uuid(), $1, $2, $3, $4, NOW(), NOW())
    `, [keyHash, prefix, 'Verification Test Key', merchantId]);
    console.log('Key injected.');

    console.log('\nSTEP 2: Making authenticated request to /api/payments/process...');
    try {
        const response = await axios.post('http://localhost:3000/api/payments/process', {
            amount: 75.50,
            currency: 'EUR',
            customerEmail: 'verify@aetherpay.com',
            paymentMethod: 'CARD'
        }, {
            headers: {
                'Authorization': `Bearer ${rawKey}`,
                'Content-Type': 'application/json'
            }
        });

        console.log('Response Status:', response.status);
        console.log('Response Data:', response.data);

        if (response.data.success) {
            console.log('\n✅ VERIFICATION SUCCESSFUL: API Key authenticated and transaction processed!');
        } else {
            console.log('\n❌ VERIFICATION FAILED: Request returned failure.');
        }
    } catch (error) {
        console.error('\n❌ VERIFICATION ERROR:', error.response?.data || error.message);
    } finally {
        // Cleanup
        await client.query('DELETE FROM api_keys WHERE "keyHash" = $1', [keyHash]);
        await client.end();
    }
}

verify();
