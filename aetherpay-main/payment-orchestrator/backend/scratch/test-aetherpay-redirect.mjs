#!/usr/bin/env node
/**
 * AetherPay API Redirect Testing
 * 
 * This script tests if the AetherPay API is properly redirecting to DigiCash
 * and returning the correct nextAction redirect URL
 */

import crypto from 'crypto';
import https from 'https';

// Configuration
const PUBLIC_KEY = 'd6mPeXUDSvLz9Wlvi1';
const PRIVATE_KEY = 'Mbofzuuaravpi149K1hqNhlvS5QeDhDR4uMdDBO25acw7D4p2Vonap2Ini';
const API_URL = 'https://api.aetherpay.co/api/payments';
const GATEWAY_URL = 'https://gateway.aetherpay.co/api/transaction/apm';

function buildTransactionKey(publicKey, nonce, privateKey) {
    const rawKey = publicKey + nonce + privateKey;
    return crypto
        .createHash('sha256')
        .update(rawKey)
        .digest('base64');
}

function makeHttpsRequest(urlString, method, payload) {
    return new Promise((resolve, reject) => {
        try {
            const url = new URL(urlString);
            const requestOptions = {
                hostname: url.hostname,
                port: 443,
                path: url.pathname + url.search,
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'AetherPay-Integration-Test/1.0'
                }
            };

            console.log(`📡 Making ${method} request to: ${url.hostname}${url.pathname}`);

            const req = https.request(requestOptions, (res) => {
                let data = '';
                
                console.log(`📊 Response Status: ${res.statusCode}`);
                console.log(`📋 Response Headers:`, JSON.stringify(res.headers, null, 2));

                res.on('data', (chunk) => {
                    data += chunk;
                });

                res.on('end', () => {
                    try {
                        const parsed = JSON.parse(data);
                        resolve({
                            statusCode: res.statusCode,
                            headers: res.headers,
                            body: parsed
                        });
                    } catch (e) {
                        resolve({
                            statusCode: res.statusCode,
                            headers: res.headers,
                            body: data
                        });
                    }
                });
            });

            req.on('error', (err) => {
                console.error(`❌ Request Error: ${err.message}`);
                reject(err);
            });

            req.setTimeout(5000, () => {
                req.destroy();
                reject(new Error('Request timeout'));
            });

            const payloadString = JSON.stringify(payload);
            console.log(`📤 Payload Size: ${payloadString.length} bytes`);
            req.write(payloadString);
            req.end();
        } catch (err) {
            reject(err);
        }
    });
}

async function testApiRedirect() {
    console.log('\n═══════════════════════════════════════════════════════════════');
    console.log('🔄 Testing AetherPay API Redirect to DigiCash');
    console.log('═══════════════════════════════════════════════════════════════\n');

    try {
        // Test 1: Direct API Endpoint (AetherPay Documentation Flow)
        console.log('Test 1: Testing Direct AetherPay API Endpoint');
        console.log('─────────────────────────────────────────────────────────────');
        
        const orderId = 'TEST_REDIRECT_' + Date.now();
        const payload1 = {
            amount: 15.00,
            currency: "USD",
            paymentMethod: "CARD",
            customerEmail: "test@aetherpay.com",
            orderId: orderId,
            metadata: {
                firstName: "John",
                lastName: "Doe",
                phone: "5551234567",
                address: "123 Main St",
                country: "US",
                state: "TX",
                city: "Austin",
                postalCode: "78701",
                customerIp: "192.168.1.1",
                redirectUrl: "https://your-site.com/checkout/success",
                notificationUrl: "https://api.your-site.com/webhooks/aetherpay"
            }
        };

        console.log('Endpoint:', API_URL);
        const response1 = await makeHttpsRequest(API_URL, 'POST', payload1);
        
        console.log('\n✅ Response received');
        console.log('Status:', response1.statusCode);
        
        if (response1.body.metadata?.nextAction?.url) {
            console.log('✅ REDIRECT URL FOUND:', response1.body.metadata.nextAction.url);
            if (response1.body.metadata.nextAction.url.includes('pay.aetherpay.co')) {
                console.log('✅ Redirect points to AetherPay Hosted Checkout');
            }
        } else {
            console.log('⚠️ No redirect URL in response');
        }
        console.log('Full Response:', JSON.stringify(response1.body, null, 2));

        // Test 2: Gateway Endpoint (DigiCash Backend Flow)
        console.log('\n\nTest 2: Testing DigiCash Gateway Endpoint');
        console.log('─────────────────────────────────────────────────────────────');
        
        const nonce = Math.floor(Date.now() / 1000).toString();
        const transactionKey = buildTransactionKey(PUBLIC_KEY, nonce, PRIVATE_KEY);

        const payload2 = {
            transaction: {
                auth: {
                    public_key: PUBLIC_KEY,
                    transaction_key: transactionKey,
                    nonce
                },
                amount: '15.00',
                currency: 'USD',
                merchant_reference_id: orderId,
                customer: {
                    first_name: 'John',
                    last_name: 'Doe',
                    phone: '+15551234567',
                    email: 'test@aetherpay.com',
                    address: '123 Main St',
                    country: 'US',
                    state: 'TX',
                    city: 'Austin',
                    postal_code: '78701',
                    ip: '192.168.1.1'
                },
                redirect_url: 'https://your-site.com/checkout/success',
                notification_url: 'https://api.your-site.com/webhooks/aetherpay',
                return_url: '-'
            }
        };

        console.log('Endpoint:', GATEWAY_URL);
        const response2 = await makeHttpsRequest(GATEWAY_URL, 'POST', payload2);
        
        console.log('\n✅ Response received');
        console.log('Status:', response2.statusCode);
        
        if (response2.body.transaction?.auth_response?.redirect_url) {
            console.log('✅ REDIRECT URL FOUND:', response2.body.transaction.auth_response.redirect_url);
            if (response2.body.transaction.auth_response.redirect_url.includes('digicash')) {
                console.log('✅ Redirect points to DigiCash');
            }
        } else {
            console.log('⚠️ Checking alternate response paths...');
        }
        console.log('Full Response:', JSON.stringify(response2.body, null, 2));

        // Summary
        console.log('\n═══════════════════════════════════════════════════════════════');
        console.log('📊 Test Summary');
        console.log('═══════════════════════════════════════════════════════════════');
        console.log('✅ API connectivity verified');
        console.log('Order ID:', orderId);
        console.log('Transaction Key:', transactionKey.substring(0, 20) + '...');

    } catch (error) {
        console.error('\n❌ Test Failed:', error.message);
        console.error('Stack:', error.stack);
        process.exit(1);
    }
}

// Run the test
testApiRedirect().catch((error) => {
    console.error('❌ Unhandled Error:', error);
    process.exit(1);
});
