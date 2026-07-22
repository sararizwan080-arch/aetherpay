const { Client } = require('pg');
const crypto = require('crypto');

async function inject() {
    const client = new Client({ connectionString: 'postgresql://postgres:password@127.0.0.1:5433/payment_orchestrator?schema=public' });
    await client.connect();

    const rawKey = 'gpay_live_sk_verification_test_key_123456';
    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
    const merchantId = 'b22faf57-fb4b-4b68-99fe-a2cf97c52b91';

    await client.query(`
        INSERT INTO api_keys (id, "keyHash", prefix, name, "merchantId", "createdAt", "updatedAt")
        VALUES (gen_random_uuid(), $1, $2, $3, $4, NOW(), NOW())
        ON CONFLICT ("keyHash") DO NOTHING
    `, [keyHash, 'gpay_live_sk_veri', 'Verification Key', merchantId]);

    console.log('Injected Test Key:', rawKey);
    await client.end();
}

inject();
