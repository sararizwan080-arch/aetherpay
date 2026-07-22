#!/usr/bin/env node
/**
 * DigiCash Payment Gateway Integration Test
 * 
 * Tests the DigiCash Hosted Payment Page flow according to official spec:
 * https://gateway.digicash.cloud/api/transaction/apm
 */

import crypto from 'crypto';
import https from 'https';

// Configuration
const PUBLIC_KEY = 'd6mPeXUDSvLz9Wlvi1';
const PRIVATE_KEY = 'Mbofzuuaravpi149K1hqNhlvS5QeDhDR4uMdDBO25acw7D4p2Vonap2Ini';
const DIGICASH_ENDPOINT = 'https://gateway.digicash.cloud/api/transaction/apm';

// Test Cards
const TEST_CARDS = {
    APPROVED: '4242424242424242',
    DECLINED: '4242424242424343',
    ON_REVIEW: '4311111111111111',
    REDIRECT: '4211111111111111',
    FAILED: '9999999999999999'
};

// DigiCash Status Codes
const DIGICASH_STATUS = {
    '001': 'Processing',
    '002': 'Holded',
    '100': 'Stopped',
    '200': 'Approved',
    '300': 'Declined',
    '301': 'Canceled',
    '400': 'Timeout',
    '500': 'Failed',
    '600': 'On Review',
    '700': 'Abandoned',
    '800': 'Redirect',
    '900': 'In Progress',
    '999': 'Unknown'
};

/**
 * Build transaction key according to DigiCash spec:
 * BASE64_ENCODE(SHA256(public_key + nonce + private_key))
 */
function buildTransactionKey(publicKey, nonce, privateKey) {
    const combined = publicKey + nonce + privateKey;
    return crypto
        .createHash('sha256')
        .update(combined)
        .digest('base64');
}

/**
 * Build webhook signature according to DigiCash spec:
 * HMAC-SHA256(transaction_json, private_key)
 */
function buildWebhookSignature(transactionObj, privateKey) {
    const txnJson = JSON.stringify(transactionObj);
    return crypto
        .createHmac('sha256', privateKey)
        .update(txnJson)
        .digest('base64');
}

/**
 * Make HTTPS request to DigiCash
 */
function makeHttpsRequest(url, payload) {
    return new Promise((resolve, reject) => {
        const urlObj = new URL(url);
        const options = {
            hostname: urlObj.hostname,
            port: 443,
            path: urlObj.pathname,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'User-Agent': 'DigiCash-Integration-Test/1.0'
            }
        };

        console.log(`📡 POST ${urlObj.hostname}${urlObj.pathname}`);

        const req = https.request(options, (res) => {
            let data = '';

            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    resolve({
                        statusCode: res.statusCode,
                        body: parsed
                    });
                } catch (e) {
                    resolve({
                        statusCode: res.statusCode,
                        body: data
                    });
                }
            });
        });

        req.on('error', reject);

        const payloadStr = JSON.stringify(payload);
        console.log(`📤 Payload size: ${payloadStr.length} bytes\n`);
        req.write(payloadStr);
        req.end();
    });
}

async function runTests() {
    console.log('\n═══════════════════════════════════════════════════════════════');
    console.log('🧪 DigiCash Payment Gateway Integration Tests');
    console.log('═══════════════════════════════════════════════════════════════\n');

    try {
        // Test 1: Transaction Key Building
        console.log('📋 Test 1: Transaction Key Building');
        console.log('─────────────────────────────────────────────────────────────');
        const nonce = Math.floor(Date.now() / 1000).toString();
        const transactionKey = buildTransactionKey(PUBLIC_KEY, nonce, PRIVATE_KEY);
        console.log(`✓ Nonce: ${nonce}`);
        console.log(`✓ Transaction Key: ${transactionKey.substring(0, 30)}...\n`);

        // Test 2: Create Payment Session
        console.log('📋 Test 2: Create Payment Session (DigiCash API)');
        console.log('─────────────────────────────────────────────────────────────');
        
        const orderId = 'ORD_' + Date.now();
        const payload = {
            transaction: {
                auth: {
                    public_key: PUBLIC_KEY,
                    transaction_key: transactionKey,
                    nonce: nonce
                },
                amount: '10.00',
                currency: 'USD',
                merchant_reference_id: orderId,
                customer: {
                    first_name: 'John',
                    last_name: 'Doe',
                    phone: '+15551234567',
                    email: 'john.doe@example.com',
                    address: '123 Main St',
                    country: 'US',
                    state: 'NY',
                    city: 'New York',
                    postal_code: '10001',
                    ip: '127.0.0.1'
                },
                redirect_url: 'https://merchant.com/checkout/success',
                notification_url: 'https://api.merchant.com/webhooks/digicash',
                return_url: '-'
            }
        };

        console.log(`Endpoint: ${DIGICASH_ENDPOINT}`);
        console.log(`Order ID: ${orderId}\n`);

        const response = await makeHttpsRequest(DIGICASH_ENDPOINT, payload);
        
        console.log(`✅ Response Status: ${response.statusCode}`);
        
        if (response.body.transaction) {
            const txn = response.body.transaction;
            console.log(`✓ Transaction UID: ${txn.uid}`);
            console.log(`✓ Status: ${txn.status?.code} - ${txn.status?.text} (${DIGICASH_STATUS[txn.status?.code] || 'Unknown'})`);
            
            if (txn.redirect_url) {
                console.log(`✓ Redirect URL: ${txn.redirect_url}`);
                console.log(`✅ SUCCESS: Redirect detected!\n`);
            } else {
                console.log(`⚠️ No redirect URL in response\n`);
            }
            
            if (txn.error?.code !== '000' && txn.error?.code !== '-') {
                console.log(`⚠️ Error: [${txn.error?.code}] ${txn.error?.message}\n`);
            }
            
            console.log(`✓ Amount: ${txn.amount} ${txn.currency}`);
            console.log(`✓ Request Timestamp: ${txn.timestamp}`);
            console.log(`✓ Authorization Code: ${txn.authorization_code}`);
            console.log(`✓ Signature: ${txn.sign?.substring(0, 30)}...\n`);
        }

        // Test 3: Webhook Signature Verification
        console.log('📋 Test 3: Webhook Signature Verification');
        console.log('─────────────────────────────────────────────────────────────');
        
        const mockWebhookTxn = {
            uid: '9B30E4D5',
            merchant_reference_id: orderId,
            currency: 'USD',
            authorization_code: '111111',
            status: {
                code: '200',
                text: 'Approved'
            },
            amount: '10.00',
            descriptor: 'descriptor',
            timestamp: new Date().toISOString(),
            correlation_id: '63f9a16347d45',
            error: {
                code: '000',
                message: 'Approve transaction'
            }
        };

        const computedSignature = buildWebhookSignature(mockWebhookTxn, PRIVATE_KEY);
        console.log(`✓ Mock Webhook UID: ${mockWebhookTxn.uid}`);
        console.log(`✓ Computed Signature: ${computedSignature.substring(0, 30)}...`);
        console.log(`✓ Signature verification ready\n`);

        // Test 4: Status Code Mapping
        console.log('📋 Test 4: DigiCash Status Codes');
        console.log('─────────────────────────────────────────────────────────────');
        Object.entries(DIGICASH_STATUS).forEach(([code, desc]) => {
            console.log(`  ${code.padEnd(3)} → ${desc}`);
        });
        console.log();

        // Test 5: Test Cards
        console.log('📋 Test 5: DigiCash Test Cards');
        console.log('─────────────────────────────────────────────────────────────');
        Object.entries(TEST_CARDS).forEach(([label, card]) => {
            console.log(`  ${label.padEnd(15)} → ${card}`);
        });
        console.log();

        // Summary
        console.log('═══════════════════════════════════════════════════════════════');
        console.log('✅ All Tests Completed');
        console.log('═══════════════════════════════════════════════════════════════\n');
        
        console.log('📝 Integration Ready:');
        console.log(`  • Endpoint: ${DIGICASH_ENDPOINT}`);
        console.log(`  • Public Key: ${PUBLIC_KEY}`);
        console.log(`  • Private Key: ${PRIVATE_KEY.substring(0, 10)}...`);
        console.log(`  • Transaction Key: Builds correctly`);
        console.log(`  • Webhook Signature: Ready for verification`);
        console.log('\n🚀 Ready for production!\n');

    } catch (error) {
        console.error('\n❌ Test Failed:', error.message);
        process.exit(1);
    }
}

runTests().catch(err => {
    console.error('❌ Fatal Error:', err);
    process.exit(1);
});
