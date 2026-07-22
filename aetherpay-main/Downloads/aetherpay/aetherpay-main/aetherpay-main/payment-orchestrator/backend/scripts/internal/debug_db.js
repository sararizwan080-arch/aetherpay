const { Client } = require('pg');
const client = new Client({ connectionString: 'postgresql://postgres:password@127.0.0.1:5433/payment_orchestrator?schema=public' });

async function check() {
    await client.connect();
    const res = await client.query('SELECT name, email, "merchantId" FROM users');
    console.log('Users:', res.rows);

    const merchants = await client.query('SELECT id, name, plan FROM merchants');
    console.log('Merchants:', merchants.rows);

    await client.end();
}

check().catch(console.error);
