import * as http from 'http';

const PORT = 8899;
const MERCHANT_ID = '23f9b5a2-78ed-4f6b-93d6-ed5c56382157';
const TOTAL_REQUESTS = 1000;
const CONCURRENCY = 50;

async function runTest() {
    console.log(`\n🚀 Starting AetherPay Load Test`);
    console.log(`-----------------------------------`);
    console.log(`Target: http://localhost:${PORT}/api/payments`);
    console.log(`Total Requests: ${TOTAL_REQUESTS}`);
    console.log(`Concurrency: ${CONCURRENCY}`);
    console.log(`Merchant ID: ${MERCHANT_ID}`);
    console.log(`-----------------------------------\n`);

    const start = Date.now();
    let completed = 0;
    let failed = 0;
    const latencies: number[] = [];

    const sendRequest = (index: number): Promise<void> => {
        return new Promise((resolve) => {
            const reqStart = Date.now();
            const data = JSON.stringify({
                merchantId: MERCHANT_ID,
                amount: Math.floor(Math.random() * 100) + 1,
                currency: 'EUR',
                paymentMethod: 'AUTO',
                orderId: `LOAD_${Date.now()}_${index}_${Math.random().toString(36).substring(2, 7)}`,
                metadata: { country: 'MOCK' }
            });

            const req = http.request({
                hostname: 'localhost',
                port: PORT,
                path: '/api/payments',
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(data)
                }
            }, (res) => {
                let body = '';
                res.on('data', (chunk) => body += chunk);
                res.on('end', () => {
                    const latency = Date.now() - reqStart;
                    latencies.push(latency);
                    if (res.statusCode === 201) {
                        completed++;
                        process.stdout.write('✅');
                    } else {
                        failed++;
                        process.stdout.write('❌');
                        console.log(`\n[ERROR] Request failed with status ${res.statusCode}: ${body.substring(0, 100)}`);
                    }
                    if ((completed + failed) % 10 === 0) process.stdout.write(` ${completed + failed}\n`);
                    resolve();
                });
            });

            req.on('error', () => {
                failed++;
                process.stdout.write('🚨');
                resolve();
            });

            req.write(data);
            req.end();
        });
    };

    // Use a pool of workers instead of simple batches for smoother load
    let currentRequest = 0;
    const workers = new Array(CONCURRENCY).fill(null).map(async () => {
        while (currentRequest < TOTAL_REQUESTS) {
            const id = currentRequest++;
            await sendRequest(id);
        }
    });

    await Promise.all(workers);

    const end = Date.now();
    const duration = (end - start) / 1000;
    const avgLatency = latencies.length > 0
        ? latencies.reduce((a, b) => a + b, 0) / latencies.length
        : 0;
    const sortedLatencies = [...latencies].sort((a, b) => a - b);
    const p95 = sortedLatencies.length > 0 ? sortedLatencies[Math.floor(sortedLatencies.length * 0.95)] : 0;
    const p99 = sortedLatencies.length > 0 ? sortedLatencies[Math.floor(sortedLatencies.length * 0.99)] : 0;

    console.log(`\n\n--- 📊 Results ---`);
    console.log(`Total Time:     ${duration.toFixed(2)}s`);
    console.log(`Throughput:     ${(completed / (duration || 1)).toFixed(2)} req/s`);
    console.log(`Success Rate:   ${((completed / TOTAL_REQUESTS) * 100).toFixed(1)}%`);
    console.log(`Avg Latency:    ${avgLatency.toFixed(1)}ms`);
    console.log(`P95 Latency:    ${p95.toFixed(1)}ms`);
    console.log(`P99 Latency:    ${p99.toFixed(1)}ms`);
    console.log(`-----------------------------------\n`);
}

// Check if server is up before starting
const checkServer = () => {
    const req = http.get(`http://localhost:${PORT}/health`, (res) => {
        if (res.statusCode === 200) {
            runTest().catch(console.error);
        } else {
            console.error(`Server is up but returned ${res.statusCode}. Check backend logs.`);
        }
    });
    req.on('error', () => {
        console.error(`Could not connect to server on port ${PORT}. Please start the backend server first.`);
    });
};

checkServer();
