const { Client } = require('pg');

async function checkDatabase() {
    const client = new Client({
        connectionString: 'postgresql://postgres:password@127.0.0.1:5433/payment_orchestrator?schema=public'
    });
    await client.connect();

    // Get the most recent transaction
    const result = await client.query(`
        SELECT 
            id,
            amount,
            currency,
            status,
            "pspReference",
            "cardBrand",
            "paymentMethod",
            "createdAt",
            "processedAt"
        FROM transactions 
        ORDER BY "createdAt" DESC 
        LIMIT 5
    `);

    console.log('\n=== Recent Transactions ===\n');
    result.rows.forEach((row, idx) => {
        console.log(`Transaction ${idx + 1}:`);
        console.log(`  ID: ${row.id}`);
        console.log(`  Amount: ${row.amount} ${row.currency}`);
        console.log(`  Status: ${row.status}`);
        console.log(`  PSP Ref: ${row.pspReference}`);
        console.log(`  Method: ${row.paymentMethod} (${row.cardBrand})`);
        console.log(`  Created: ${row.createdAt}`);
        console.log(`  Processed: ${row.processedAt}`);
        console.log('');
    });

    await client.end();
}

checkDatabase().catch(console.error);
