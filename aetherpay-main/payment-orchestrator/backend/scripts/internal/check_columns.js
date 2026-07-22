const { Client } = require('pg');
async function run() {
    const client = new Client({ connectionString: 'postgresql://postgres:password@127.0.0.1:5433/payment_orchestrator?schema=public' });
    await client.connect();

    console.log('PSP_CONNECTIONS_START');
    const resPsp = await client.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'psp_connections'");
    resPsp.rows.forEach(r => console.log(r.column_name));
    console.log('PSP_CONNECTIONS_END');

    console.log('API_KEYS_START');
    const resKeys = await client.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'api_keys'");
    resKeys.rows.forEach(r => console.log(r.column_name));
    console.log('API_KEYS_END');

    await client.end();
}
run();
