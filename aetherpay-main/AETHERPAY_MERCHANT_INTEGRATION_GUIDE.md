# AetherPay Merchant Integration Guide

**Version:** 1.0  
**Last Updated:** May 28, 2026  
**Environment:** Production

---

## Overview

Welcome to AetherPay! This guide provides everything you need to integrate our payment gateway into your application. AetherPay processes payments securely using industry-standard encryption and authentication.

---

## Quick Start

1. Get your credentials from the [AetherPay Merchant Dashboard](https://merchant.aetherpay.co)
2. Implement the payment endpoint integration
3. Configure webhook notifications
4. Test with provided test cards
5. Go live

---

## Getting Your Credentials

Log in to the [AetherPay Merchant Dashboard](https://merchant.aetherpay.co) and navigate to **Settings → API Keys**.

You'll receive two credentials:
- **Public Key** - Safe to include in client-side code
- **Private Key** - **KEEP SECRET** - Never share or commit to version control

**Example Credentials:**
```
Public Key:  d6mPeXUDSvLz9Wlvi1
Private Key: Mbofzuuaravpi149K1hqNhlvS5QeDhDR4uMdDBO25acw7D4p2Vonap2Ini
```

---

## API Endpoint

### Hosted Payment Page

Start a payment session by posting to the AetherPay API:

```
POST https://api.aetherpay.co/api/aetherpay/payment
Content-Type: application/json
```

This endpoint initiates a secure payment session and returns a redirect URL to our hosted checkout page.

---

## Transaction Authentication

All requests must include a transaction key for authentication. This key is generated using your credentials and a timestamp nonce.

### Building the Transaction Key

The transaction key is computed using HMAC-based cryptography:

```
transaction_key = BASE64_ENCODE(SHA256(public_key + nonce + private_key))
```

**Parameters:**
- **public_key** - Your merchant public key
- **nonce** - Current Unix timestamp in seconds (e.g., `1779940198`)
- **private_key** - Your merchant private key

### Example Calculation

```
Public Key:      d6mPeXUDSvLz9Wlvi1
Nonce:           1779940198
Private Key:     Mbofzuuaravpi149K1hqNhlvS5QeDhDR4uMdDBO25acw7D4p2Vonap2Ini

Concatenate:     d6mPeXUDSvLz9Wlvi11779940198Mbofzuuaravpi149K1hqNhlvS5QeDhDR4uMdDBO25acw7D4p2Vonap2Ini

SHA256 Hash:     [256-bit binary]

Base64 Encode:   rz0hyBW5DZmHnIM5bO+ZVJRAue+CzN...

Result:          transaction_key = "rz0hyBW5DZmHnIM5bO+ZVJRAue+CzN..."
```

### Pseudocode Example

```javascript
const crypto = require('crypto');

function buildTransactionKey(publicKey, nonce, privateKey) {
  // Concatenate all three values
  const combined = publicKey + nonce + privateKey;
  
  // Create SHA256 hash
  const hash = crypto.createHash('sha256').update(combined).digest();
  
  // Base64 encode
  const transactionKey = hash.toString('base64');
  
  return transactionKey;
}

// Usage
const publicKey = 'd6mPeXUDSvLz9Wlvi1';
const nonce = Math.floor(Date.now() / 1000).toString(); // Unix timestamp in seconds
const privateKey = 'Mbofzuuaravpi149K1hqNhlvS5QeDhDR4uMdDBO25acw7D4p2Vonap2Ini';

const transactionKey = buildTransactionKey(publicKey, nonce, privateKey);
console.log(transactionKey);
```

---

## Request Payload

### Create Payment Request

```json
{
  "transaction": {
    "auth": {
      "public_key": "d6mPeXUDSvLz9Wlvi1",
      "transaction_key": "rz0hyBW5DZmHnIM5bO+ZVJRAue+CzN...",
      "nonce": "1779940198"
    },
    "amount": "10.00",
    "currency": "USD",
    "merchant_reference_id": "ORD_12345",
    "customer": {
      "first_name": "John",
      "last_name": "Doe",
      "email": "john@example.com",
      "phone": "+15551234567",
      "address": "123 Main Street",
      "country": "US",
      "state": "NY",
      "city": "New York",
      "postal_code": "10001",
      "ip": "192.168.1.100"
    },
    "redirect_url": "https://yourstore.com/checkout/success",
    "notification_url": "https://yourstore.com/api/webhooks/aetherpay",
    "return_url": "-"
  }
}
```

### Request Field Reference

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| **Authentication** |
| `auth.public_key` | String | YES | Your merchant public key |
| `auth.transaction_key` | String | YES | Computed key: BASE64_ENCODE(SHA256(public+nonce+private)) |
| `auth.nonce` | String | YES | Unix timestamp in seconds (not milliseconds) |
| **Transaction Details** |
| `amount` | String | YES | Amount with decimal point (e.g., "10.00", "99.99") |
| `currency` | String | YES | ISO 4217 currency code (USD, EUR, MXN, CAD, etc.) |
| `merchant_reference_id` | String | YES | Your internal order ID or transaction reference |
| **Customer Information** |
| `customer.first_name` | String | YES | Customer's first name |
| `customer.last_name` | String | YES | Customer's last name |
| `customer.email` | String | YES | Customer's email address |
| `customer.phone` | String | YES | Customer's phone number |
| `customer.address` | String | YES | Customer's street address |
| `customer.country` | String | YES | Customer's country (ISO 3166-2: US, MX, BR, CA, etc.) |
| `customer.state` | String | YES | Customer's state/province |
| `customer.city` | String | YES | Customer's city |
| `customer.postal_code` | String | YES | Customer's ZIP/postal code |
| `customer.ip` | String | YES | Customer's IP address |
| **Callback URLs** |
| `redirect_url` | String | YES | URL to redirect customer after payment completion |
| `notification_url` | String | YES | Your webhook URL to receive payment notifications |
| `return_url` | String | YES | Reserved field - always send "-" (hyphen) |

---

## Response Payload

### Successful Payment Initiation Response

```json
{
  "transaction": {
    "uid": "5A743B9C",
    "merchant_reference_id": "ORD_12345",
    "currency": "USD",
    "authorization_code": "9e233435-73c3-4108-a4e2-ed9412368c0a",
    "status": {
      "code": "800",
      "text": "Redirect"
    },
    "amount": "10.00",
    "redirect_url": "https://api.aetherpay.co/checkout/5A743B9C",
    "descriptor": "AetherPay Purchase",
    "timestamp": "2026-05-28T16:31:08+00:00",
    "error": {
      "code": "-",
      "message": "-"
    },
    "sign": "2l5rViNNSkicIC4/zXK2L+hljGBhRL+2bweMvX+5R8s="
  }
}
```

### Response Field Reference

| Field | Type | Description |
|-------|------|-------------|
| `uid` | String | Unique AetherPay transaction ID |
| `merchant_reference_id` | String | Echo of your order ID |
| `currency` | String | Currency code (ISO 4217) |
| `authorization_code` | String | Bank authorization code |
| `status.code` | String | Transaction status code (200, 800, 300, etc.) |
| `status.text` | String | Human-readable status (Approved, Redirect, Declined, etc.) |
| `amount` | String | Transaction amount |
| `redirect_url` | String | **Redirect customer to this URL for checkout** |
| `descriptor` | String | How charge appears on customer's statement |
| `timestamp` | String | RFC3339 timestamp of transaction |
| `error.code` | String | Error code if applicable |
| `error.message` | String | Error message if applicable |
| `sign` | String | Signature for webhook verification |

### What to Do with the Response

1. Store the `uid` - you'll need it for webhook verification
2. Redirect the customer to `redirect_url`
3. Customer completes payment on secure AetherPay checkout page
4. Customer is redirected back to your `redirect_url`
5. Wait for webhook notification with final payment status

---

## Webhook Notifications

### Payment Completion Webhook

After the customer completes or exits the checkout, AetherPay sends a webhook to your `notification_url` with the final payment status.

### Webhook Payload

```json
{
  "transaction": {
    "uid": "9B30E4D5",
    "merchant_reference_id": "ORD_12345",
    "currency": "USD",
    "authorization_code": "111111",
    "status": {
      "code": "200",
      "text": "Approved"
    },
    "amount": "10.00",
    "descriptor": "AetherPay Purchase",
    "timestamp": "2026-05-28T23:49:23-06:00",
    "correlation_id": "63f9a16347d45",
    "error": {
      "code": "000",
      "message": "Approved transaction"
    },
    "sign": "k+6yg0GwCSWc2yFzRPx89DoFS6k26p+VyeqFnZjLl3U="
  }
}
```

### Webhook Security - Signature Verification

⚠️ **CRITICAL:** Always verify the webhook signature before processing. This ensures the webhook came from AetherPay and wasn't tampered with.

#### Verification Algorithm

```javascript
const crypto = require('crypto');

function verifyWebhookSignature(webhookPayload, privateKey) {
  // Extract the signature from webhook
  const providedSignature = webhookPayload.transaction.sign;
  
  // Reconstruct the exact transaction object
  const transaction = {
    uid: webhookPayload.transaction.uid,
    merchant_reference_id: webhookPayload.transaction.merchant_reference_id,
    amount: webhookPayload.transaction.amount,
    currency: webhookPayload.transaction.currency,
    authorization_code: webhookPayload.transaction.authorization_code,
    status: webhookPayload.transaction.status,
    descriptor: webhookPayload.transaction.descriptor,
    timestamp: webhookPayload.transaction.timestamp,
    correlation_id: webhookPayload.transaction.correlation_id,
    error: webhookPayload.transaction.error
  };
  
  // Convert to JSON string
  const jsonString = JSON.stringify(transaction);
  
  // Compute HMAC-SHA256
  const computedSignature = crypto
    .createHmac('sha256', privateKey)
    .update(jsonString)
    .digest('base64');
  
  // Compare signatures
  if (computedSignature === providedSignature) {
    console.log('✅ Webhook signature verified - safe to process');
    return true;
  } else {
    console.log('❌ Webhook signature invalid - reject webhook');
    return false;
  }
}

// Usage
const isValid = verifyWebhookSignature(webhookPayload, privateKey);
if (isValid) {
  // Process the payment
}
```

---

## Payment Status Codes

AetherPay uses standardized status codes to indicate payment state:

| Code | Status | Meaning | Action |
|------|--------|---------|--------|
| **001** | Processing | Payment is being processed | Wait for final status |
| **002** | Holded | Payment held for review | Contact support |
| **100** | Stopped | Payment was stopped | Retry or contact support |
| **200** | ✅ Approved | **Payment successful** | **Fulfill order** |
| **300** | ❌ Declined | Payment declined by bank | Ask customer to retry |
| **301** | Canceled | Customer canceled payment | Inform customer |
| **400** | Timeout | Payment request timed out | Retry or contact support |
| **500** | Failed | Processing error | Investigate and retry |
| **600** | On Review | Under fraud review | Wait for final status |
| **700** | Abandoned | Customer abandoned checkout | Follow up with customer |
| **800** | ↪️ Redirect | Customer redirected to checkout | Normal flow - wait for webhook |
| **900** | In Progress | Still processing | Wait for final status |
| **999** | Unknown | Unknown status | Contact support |

---

## Error Codes

If a payment fails, check the error code for details:

| Code | Message | Solution |
|------|---------|----------|
| 000 | Approved transaction | No error - payment approved |
| **101** | **Blacklist** | **Customer on fraud blacklist - contact support** |
| **107** | **Amount limit exceeded** | **Amount exceeds daily/monthly limit** |
| **108** | **Amount limit exceeded** | **Amount exceeds transaction limit** |
| **109** | **Attempt limit exceeded** | **Too many failed attempts** |
| **112** | **Country not allowed** | **Customer's country not permitted** |
| **301** | **Processing error** | **Internal error - retry or contact support** |
| **302** | **Currency not supported** | **Currency not supported - use USD, EUR, or MXN** |
| **303** | **Purchase not supported** | **Merchant category not supported** |
| **304** | **Declined by issuer** | **Bank declined - ask customer to retry** |
| **305** | **Insufficient funds** | **Card has insufficient funds** |
| **306** | **Issuer unavailable** | **Bank temporarily unavailable - retry later** |
| **307** | **Invalid card number** | **Card number is invalid** |
| **308** | **3D Secure required** | **3DS authentication required** |
| **309** | **Address mismatch** | **Billing address doesn't match** |
| **310** | **ZIP code mismatch** | **ZIP code verification failed** |
| **311** | **CVV mismatch** | **CVV/CVC verification failed** |
| **312** | **Invalid amount** | **Amount invalid or out of range** |
| **313** | **Authorization failed** | **Could not authorize transaction** |
| **314** | **Stolen/Lost card** | **Card reported as stolen or lost** |
| **315** | **Do not honor** | **Bank declined - do not retry** |
| **316** | **Invalid card number** | **Card number failed validation** |
| **317** | **No such issuer** | **Card issuer not found** |
| **318** | **3DS required** | **3D Secure authentication required** |
| **319** | **3DS authentication failed** | **3D Secure verification failed** |
| **320** | **3DS authentication failed** | **Card not enrolled in 3D Secure** |
| **321** | **Card not enrolled** | **Card not enrolled in 3D Secure** |
| **322** | **Restricted card** | **Card has restrictions** |
| **500** | Failed | Processing failed |
| **501** | Parameter error | Invalid parameter in request |
| **600** | Withdrawal failed | Refund/withdrawal failed |
| **701** | Potential fraud | Transaction flagged as fraud |
| **800** | Redirect | Normal redirect to checkout |

---

## Testing

### Test Environment

Use the following test card numbers in your development environment:

| Card Number | Test Scenario | Expected Result |
|-------------|---------------|-----------------|
| **4242424242424242** | Normal approval | Status: 200 (Approved) |
| **4242424242424343** | Declined payment | Status: 300 (Declined) |
| **4311111111111111** | Fraud review | Status: 600 (On Review) |
| **4211111111111111** | Redirect required | Status: 800 (Redirect) |
| **9999999999999999** | Processing failure | Status: 500 (Failed) |

For all test cards:
- Use any expiration date in the future (MM/YY format)
- Use any 3-digit CVV

### Test Workflow

1. Create a test order on your site
2. Start a payment session with `POST /api/aetherpay/payment`
3. Redirect customer to the `redirect_url`
4. Use one of the test cards above
5. Complete the payment
6. Verify webhook received at your `notification_url`
7. Check webhook signature verification passes
8. Verify payment status in your database

---

## Integration Checklist

Before going live, verify:

- [ ] Transaction key built correctly: `BASE64_ENCODE(SHA256(public+nonce+private))`
- [ ] Nonce is Unix timestamp in **seconds** (not milliseconds)
- [ ] Amount includes decimal point: "10.00" (not "10")
- [ ] Currency is ISO 4217 code: USD, EUR, MXN, CAD, GBP, etc.
- [ ] Country code is ISO 3166-2: US, MX, BR, CA, etc.
- [ ] All customer fields populated (first_name, last_name, email, etc.)
- [ ] `return_url` is "-" (hyphen)
- [ ] `notification_url` endpoint properly configured and accessible
- [ ] Webhook signatures verified with HMAC-SHA256
- [ ] Status codes properly mapped (200→success, 300→failed, 800→pending)
- [ ] Error codes handled appropriately
- [ ] Request timeout set to at least 5 seconds
- [ ] Logging implemented for debugging
- [ ] Private keys stored securely (environment variables, not in code)
- [ ] Tested all 5 test card scenarios
- [ ] Webhook endpoint returns HTTP 200 to acknowledge receipt
- [ ] Refund/dispute handling implemented
- [ ] Customer support process documented

---

## HTTP Status Codes

| HTTP Status | Meaning | Action |
|-------------|---------|--------|
| **200** | OK | Request successful, check `transaction.status` |
| **400** | Bad Request | Check request payload format and fields |
| **401** | Unauthorized | Invalid or missing credentials |
| **403** | Forbidden | Account or API key issue |
| **404** | Not Found | Invalid endpoint |
| **429** | Too Many Requests | Rate limit exceeded - wait and retry |
| **500** | Server Error | AetherPay service issue - retry later |
| **503** | Service Unavailable | Maintenance - retry later |

---

## Error Handling Best Practices

```javascript
// Example error handling
async function createPayment(orderData) {
  try {
    const response = await fetch('https://api.aetherpay.co/api/aetherpay/payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderData),
      timeout: 5000
    });
    
    if (!response.ok) {
      // Handle HTTP errors
      const errorData = await response.json();
      console.error(`HTTP ${response.status}:`, errorData);
      throw new Error(`Payment API error: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    if (data.transaction.error.code !== '-') {
      // Handle business logic errors
      console.error('Payment error:', data.transaction.error);
      throw new Error(`Payment failed: ${data.transaction.error.message}`);
    }
    
    // Success - redirect customer
    window.location.href = data.transaction.redirect_url;
    
  } catch (error) {
    console.error('Payment creation failed:', error);
    // Show error to user and prompt to retry
  }
}
```

---

## Support

**Issue?** Contact our merchant support team:

- 📧 **Email:** support@aetherpay.co
- 💬 **Chat:** Available in merchant dashboard
- 📞 **Phone:** +1-844-AETHER-PAY

**Dashboard:** [merchant.aetherpay.co](https://merchant.aetherpay.co)

---

## Security & Compliance

- ✅ PCI DSS Level 1 Compliant
- ✅ End-to-end encryption
- ✅ Webhook signature verification
- ✅ Rate limiting & DDoS protection
- ✅ Fraud detection & prevention
- ✅ Bank-grade security standards

**Never:**
- ❌ Commit private keys to version control
- ❌ Log private keys or sensitive data
- ❌ Pass private keys through unencrypted channels
- ❌ Skip webhook signature verification
- ❌ Trust webhook data without verification

---

## Appendix: Full Request Example

```json
{
  "transaction": {
    "auth": {
      "public_key": "d6mPeXUDSvLz9Wlvi1",
      "transaction_key": "rz0hyBW5DZmHnIM5bO+ZVJRAue+CzN+X7fqHgF2vxY8=",
      "nonce": "1748512345"
    },
    "amount": "99.99",
    "currency": "USD",
    "merchant_reference_id": "ORDER_20260528_001",
    "customer": {
      "first_name": "Jane",
      "last_name": "Smith",
      "email": "jane.smith@example.com",
      "phone": "+1-555-987-6543",
      "address": "456 Oak Avenue, Suite 200",
      "country": "US",
      "state": "CA",
      "city": "San Francisco",
      "postal_code": "94102",
      "ip": "203.0.113.45"
    },
    "redirect_url": "https://shop.example.com/checkout/success",
    "notification_url": "https://shop.example.com/api/webhooks/aetherpay",
    "return_url": "-"
  }
}
```

---

**Ready to integrate?** Start building with [AetherPay API Documentation](https://docs.aetherpay.co) or contact our developer support team.

Happy payments! 🎉
