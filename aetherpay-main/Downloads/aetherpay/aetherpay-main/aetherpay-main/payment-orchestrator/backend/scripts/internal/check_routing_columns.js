const { Client } = require('pg');
async function run() {
    const client = new Client({ connectionString: 'postgresql://postgres:password@127.0.0.1:5433/payment_orchestrator?schema=public' });
    await client.connect();

    console.log('--- routing_rules columns ---');
    const res = await client.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'routing_rules'");
    res.rows.forEach(r => console.log(r.column_name));

    await client.end();
}
run();
