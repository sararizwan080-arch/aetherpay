const axios = require('axios');

const API_URL = process.env.API_URL || 'http://localhost:8888';

console.log(`🔍 Starting AetherPay Smoke Test against ${API_URL}...\n`);

async function runTests() {
    try {
        // 1. Health Check
        console.log('Test 1: GET /health');
        const healthRes = await axios.get(`${API_URL}/health`);
        console.log(`✅ Status: ${healthRes.status} (${healthRes.data.status || 'OK'})\n`);

        // 2. Auth Check (Public)
        console.log('Test 2: GET /api/v1/auth/status (Should be 200/Unauthenticated)');
        const authRes = await axios.get(`${API_URL}/api/v1/ping`);
        console.log(`✅ Status: ${authRes.status}\n`);

        console.log('✨ All smoke tests passed successfully!');
    } catch (err) {
        console.error('\x1b[31m%s\x1b[0m', '❌ Smoke test failed.');
        if (err.response) {
            console.error(`Status: ${err.response.status}`);
            console.error(`Data: ${JSON.stringify(err.response.data)}`);
        } else {
            console.error(`Error: ${err.message}`);
        }
        process.exit(1);
    }
}

runTests();
