async function run() {
    const API_URL = 'http://localhost:8888/api';
    console.log('🚀 Starting System Verification...\n');

    // 1. Health
    try {
        console.log('1️⃣  Checking Health...');
        const h = await fetch('http://localhost:8888/health');
        const hData = await h.json();
        console.log('   ✅ Health OK:', hData);
    } catch (e: any) {
        console.error('   ❌ Health Failed:', e.message);
        return;
    }

    // 2. Payment
    let txId = '';
    const mId = '23f9b5a2-78ed-4f6b-93d6-ed5c56382157';
    try {
        console.log('\n2️⃣  Creating Payment...');
        const p = await fetch(`${API_URL}/payments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                merchantId: mId,
                amount: 100,
                currency: 'USD',
                paymentMethod: 'card'
            })
        });
        const pData: any = await p.json();
        if (p.ok) {
            console.log('   ✅ Payment Success! ID:', pData.id);
            txId = pData.id;
        } else {
            console.error('   ❌ Payment Failed:', JSON.stringify(pData));
        }
    } catch (e: any) {
        console.error('   ❌ Payment Error:', e.message);
    }

    // 3. Idempotency
    try {
        console.log('\n3️⃣  Testing Idempotency...');
        const key = `ik_${Date.now()}`;
        const body = JSON.stringify({ merchantId: mId, amount: 10, currency: 'USD', paymentMethod: 'card', idempotencyKey: key });

        const pay1 = await fetch(`${API_URL}/payments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body
        });
        const d1: any = await pay1.json();

        const pay2 = await fetch(`${API_URL}/payments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body
        });
        const d2: any = await pay2.json();

        if (d1.id === d2.id) {
            console.log('   ✅ Idempotency Verified (Matching IDs)');
        } else {
            console.error('   ❌ Idempotency Failed (Different IDs)');
        }
    } catch (e: any) {
        console.error('   ❌ Idempotency Error:', e.message);
    }

    console.log('\n✨ Verification Finished!');
}

run().catch(console.error);
