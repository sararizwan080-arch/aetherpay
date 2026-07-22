# AetherPay API Reference
## Complete Payment Gateway Integration Guide

**Version:** 1.0.0  
**Last Updated:** May 28, 2026  
**Status:** Production Ready

---

## Table of Contents
1. [Overview](#overview)
2. [Authentication](#authentication)
3. [Transaction Key Generation](#transaction-key-generation)
4. [API Endpoints](#api-endpoints)
5. [Request/Response Formats](#requestresponse-formats)
6. [Transaction Statuses](#transaction-statuses)
7. [Error Codes & Resolution](#error-codes--resolution)
8. [Test Cards](#test-cards)
9. [Webhook Notifications](#webhook-notifications)
10. [Security Guidelines](#security-guidelines)
11. [Integration Checklist](#integration-checklist)
12. [FAQs](#faqs)
13. [Support](#support)

---

## Overview

AetherPay is a hosted payment page solution designed to securely process payments with minimal PCI compliance burden. Your customers are redirected to AetherPay's secure checkout page, process their payment, and are returned to your application.

### Key Features
- ✅ Hosted Payment Page (no card data on your servers)
- ✅ Multiple payment methods support
- ✅ Real-time transaction notifications via webhooks
- ✅ PCI DSS Level 1 compliant
- ✅ Global reach with multi-currency support
- ✅ Advanced fraud detection
- ✅ Mobile-optimized checkout experience

### Payment Flow
1. Merchant creates payment session (POST `/api/aetherpay/payment`)
2. Merchant redirects customer to AetherPay checkout URL
3. Customer enters payment details and completes payment
4. AetherPay processes payment and redirects customer back to merchant
5. Merchant receives webhook notification with final status
6. Merchant can query transaction status at any time

---

## Authentication

All API requests require two forms of authentication:

### 1. API Credentials
Every merchant receives:
- **Public Key** - Used for identifying your merchant account
- **Private Key** - Used for signing requests and verifying webhooks (keep secret!)

Retrieve your credentials from your merchant dashboard under **Settings → API Keys**.

### 2. Request Signing
Every request payload must include a `transaction_key` that proves you own the credentials. This prevents unauthorized payment submissions.

### 3. Webhook Verification
Every webhook notification from AetherPay is signed with your private key. Verify the signature to ensure the notification is authentic.

---

## Transaction Key Generation

The transaction key is a cryptographic signature that authenticates your API requests.

### Algorithm

```
transaction_key = BASE64_ENCODE(SHA256(public_key + nonce + private_key))
```

### Step-by-Step Guide

**Step 1: Generate Nonce**
```
nonce = Current Unix timestamp in seconds
Example: 1641016800
```
⚠️ **Important:** Use Unix timestamp in **seconds**, NOT milliseconds.

**Step 2: Concatenate Components**
```
combined_string = public_key + nonce + private_key
Example: "d6mPeXUDSvLz9Wlvi1" + "1641016800" + "Mbofzuuaravpi149K1hqNhlvS5QeDhDR4uMdDBO25acw7D4p2Vonap2Ini"
```

**Step 3: SHA256 Hash**
```
hash = SHA256(combined_string)
```

**Step 4: Base64 Encode**
```
transaction_key = BASE64_ENCODE(hash)
Example: "2l5rViNNSkicIC4/zXK2L+hljGBhRL+2bweMvX+5R8s="
```

### Code Examples

#### JavaScript
```javascript
const crypto = require('crypto');

function generateTransactionKey(publicKey, privateKey) {
  const nonce = Math.floor(Date.now() / 1000).toString();
  const combined = publicKey + nonce + privateKey;
  const hash = crypto.createHash('sha256').update(combined).digest();
  const transactionKey = hash.toString('base64');
  
  return {
    nonce,
    transactionKey
  };
}

// Usage
const { nonce, transactionKey } = generateTransactionKey(
  "d6mPeXUDSvLz9Wlvi1",
  "Mbofzuuaravpi149K1hqNhlvS5QeDhDR4uMdDBO25acw7D4p2Vonap2Ini"
);

console.log({ nonce, transactionKey });
```

#### Python
```python
import hashlib
import base64
import time

def generate_transaction_key(public_key, private_key):
    nonce = str(int(time.time()))
    combined = public_key + nonce + private_key
    hash_object = hashlib.sha256(combined.encode())
    hash_bytes = hash_object.digest()
    transaction_key = base64.b64encode(hash_bytes).decode()
    
    return {
        'nonce': nonce,
        'transactionKey': transaction_key
    }

# Usage
result = generate_transaction_key(
    "d6mPeXUDSvLz9Wlvi1",
    "Mbofzuuaravpi149K1hqNhlvS5QeDhDR4uMdDBO25acw7D4p2Vonap2Ini"
)

print(result)
```

#### PHP
```php
<?php
function generateTransactionKey($publicKey, $privateKey) {
    $nonce = (string)time();
    $combined = $publicKey . $nonce . $privateKey;
    $hash = hash('sha256', $combined, true);
    $transactionKey = base64_encode($hash);
    
    return [
        'nonce' => $nonce,
        'transactionKey' => $transactionKey
    ];
}

// Usage
$result = generateTransactionKey(
    "d6mPeXUDSvLz9Wlvi1",
    "Mbofzuuaravpi149K1hqNhlvS5QeDhDR4uMdDBO25acw7D4p2Vonap2Ini"
);

echo json_encode($result);
?>
```

#### cURL
```bash
# Generate nonce (Unix timestamp in seconds)
NONCE=$(date +%s)

# Your credentials
PUBLIC_KEY="d6mPeXUDSvLz9Wlvi1"
PRIVATE_KEY="Mbofzuuaravpi149K1hqNhlvS5QeDhDR4uMdDBO25acw7D4p2Vonap2Ini"

# Combine and hash
COMBINED="${PUBLIC_KEY}${NONCE}${PRIVATE_KEY}"
HASH=$(echo -n "$COMBINED" | sha256sum | awk '{print $1}')
TRANSACTION_KEY=$(echo -n "$HASH" | xxd -r -p | base64)

echo "Nonce: $NONCE"
echo "Transaction Key: $TRANSACTION_KEY"
```

---

## API Endpoints

### Base URL
```
https://api.aetherpay.co/api/aetherpay
```

### Available Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/payment` | Create a new payment session |
| GET | `/transaction/{uid}` | Query transaction status |
| POST | `/refund` | Initiate refund |
| POST | `/webhook` | Receive payment notifications |

---

## Request/Response Formats

### 1. Create Payment Session

**Endpoint:** `POST /api/aetherpay/payment`

**Description:** Initiates a payment transaction and returns a checkout URL where your customer completes payment.

#### Request Headers
```
Content-Type: application/json
```

#### Request Body

```json
{
  "transaction": {
    "auth": {
      "public_key": "d6mPeXUDSvLz9Wlvi1",
      "transaction_key": "2l5rViNNSkicIC4/zXK2L+hljGBhRL+2bweMvX+5R8s=",
      "nonce": "1641016800"
    },
    "amount": "99.99",
    "currency": "USD",
    "merchant_reference_id": "ORDER_12345",
    "descriptor": "Purchase from ACME Corp"
  },
  "customer": {
    "first_name": "John",
    "last_name": "Doe",
    "email": "john.doe@example.com",
    "phone": "+1-555-0123",
    "address": "123 Main Street, Suite 100",
    "country": "US",
    "state": "CA",
    "city": "San Francisco",
    "postal_code": "94105",
    "ip": "203.0.113.45"
  },
  "redirect_url": "https://merchant.example.com/payment/success",
  "notification_url": "https://merchant.example.com/webhooks/aetherpay"
}
```

#### Request Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| **transaction.auth.public_key** | String | ✅ | Your merchant public key |
| **transaction.auth.transaction_key** | String | ✅ | Generated per [Transaction Key](#transaction-key-generation) |
| **transaction.auth.nonce** | String | ✅ | Unix timestamp in seconds |
| **transaction.amount** | String | ✅ | Payment amount with decimal point (e.g., "99.99") |
| **transaction.currency** | String | ✅ | ISO 4217 currency code (e.g., "USD", "EUR") |
| **transaction.merchant_reference_id** | String | ✅ | Your unique transaction ID (max 50 chars) |
| **transaction.descriptor** | String | ❌ | How charge appears on card statement |
| **customer.first_name** | String | ✅ | Customer's first name |
| **customer.last_name** | String | ✅ | Customer's last name |
| **customer.email** | String | ✅ | Customer's email address |
| **customer.phone** | String | ✅ | Customer's phone number |
| **customer.address** | String | ✅ | Street address |
| **customer.country** | String | ✅ | ISO 3166-2 country code (2 letters, e.g., "US") |
| **customer.state** | String | ✅ | State or province |
| **customer.city** | String | ✅ | City |
| **customer.postal_code** | String | ✅ | Zip or postal code |
| **customer.ip** | String | ✅ | Customer's IP address (IPv4 or IPv6) |
| **redirect_url** | String | ✅ | URL to redirect after payment completion |
| **notification_url** | String | ✅ | URL for webhook notifications |

#### Success Response (HTTP 200)

```json
{
  "success": true,
  "transaction": {
    "uid": "5A743B9C",
    "merchant_reference_id": "ORDER_12345",
    "amount": "99.99",
    "currency": "USD",
    "status": {
      "code": "800",
      "text": "Redirect"
    },
    "checkout_url": "https://checkout.aetherpay.co/pay/5A743B9C",
    "timestamp": "2023-01-15T16:31:08+00:00"
  }
}
```

#### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| **success** | Boolean | Whether request was successful |
| **transaction.uid** | String | Unique transaction identifier (use for queries) |
| **transaction.merchant_reference_id** | String | Your reference ID (echoed back) |
| **transaction.amount** | String | Transaction amount |
| **transaction.currency** | String | Transaction currency |
| **transaction.status.code** | String | Current transaction status code |
| **transaction.status.text** | String | Human-readable status |
| **transaction.checkout_url** | String | **Redirect customer to this URL** |
| **transaction.timestamp** | String | Transaction creation timestamp (UTC) |

#### Error Response (HTTP 4xx/5xx)

```json
{
  "success": false,
  "error": {
    "code": "501",
    "message": "Parameter error: Invalid amount format. Must use decimal point.",
    "field": "transaction.amount"
  }
}
```

---

### 2. Query Transaction Status

**Endpoint:** `GET /api/aetherpay/transaction/{uid}`

**Description:** Retrieve current status of a transaction.

#### Request Headers
```
Content-Type: application/json
Authorization: Bearer YOUR_PUBLIC_KEY:TRANSACTION_KEY
```

#### URL Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| **uid** | String | ✅ | Transaction UID from payment creation |

#### Example Request
```bash
curl -X GET https://api.aetherpay.co/api/aetherpay/transaction/5A743B9C \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer d6mPeXUDSvLz9Wlvi1:2l5rViNNSkicIC4/zXK2L+hljGBhRL+2bweMvX+5R8s="
```

#### Success Response (HTTP 200)

```json
{
  "success": true,
  "transaction": {
    "uid": "5A743B9C",
    "merchant_reference_id": "ORDER_12345",
    "currency": "USD",
    "authorization_code": "9e233435-73c3-4108-a4e2-ed9412368c0a",
    "status": {
      "code": "200",
      "text": "Approved"
    },
    "amount": "99.99",
    "descriptor": "Purchase from ACME Corp",
    "timestamp": "2023-01-15T16:31:08+00:00",
    "error": {
      "code": "000",
      "message": "Transaction approved"
    }
  }
}
```

---

### 3. Initiate Refund

**Endpoint:** `POST /api/aetherpay/refund`

**Description:** Request a refund for a previously approved transaction.

#### Request Headers
```
Content-Type: application/json
```

#### Request Body

```json
{
  "transaction_uid": "5A743B9C",
  "amount": "99.99",
  "reason": "Customer requested refund",
  "auth": {
    "public_key": "d6mPeXUDSvLz9Wlvi1",
    "transaction_key": "2l5rViNNSkicIC4/zXK2L+hljGBhRL+2bweMvX+5R8s=",
    "nonce": "1641016800"
  }
}
```

#### Request Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| **transaction_uid** | String | ✅ | UID of transaction to refund |
| **amount** | String | ✅ | Refund amount (must be ≤ original amount) |
| **reason** | String | ❌ | Reason for refund |
| **auth.public_key** | String | ✅ | Your merchant public key |
| **auth.transaction_key** | String | ✅ | Generated transaction key |
| **auth.nonce** | String | ✅ | Unix timestamp in seconds |

#### Success Response (HTTP 200)

```json
{
  "success": true,
  "refund": {
    "uid": "REFUND_5A743B9C_1",
    "original_transaction_uid": "5A743B9C",
    "amount": "99.99",
    "status": "Pending",
    "timestamp": "2023-01-15T17:45:22+00:00"
  }
}
```

---

## Transaction Statuses

### Status Code Reference

| Code | Status | Description | Action Required |
|------|--------|-------------|-----------------|
| **001** | Processing | Payment is being processed | Wait for final status |
| **002** | Holded | Payment is on hold | Contact support if persists |
| **100** | Stopped | Payment was stopped | Investigate reason |
| **200** | Approved ✅ | Payment successful | Fulfill order |
| **300** | Declined ❌ | Payment rejected | Ask customer for different card |
| **301** | Canceled | Customer canceled payment | Contact customer |
| **400** | Timeout | Payment timed out | Retry or contact customer |
| **500** | Failed ❌ | Payment processing failed | Investigate or retry |
| **600** | On Review | Payment flagged for review | Wait for manual review |
| **700** | Abandoned | Customer abandoned checkout | Contact customer |
| **800** | Redirect | Customer redirected to checkout | Awaiting customer completion |
| **900** | In Progress | Payment in process | Wait for completion |
| **999** | Unknown | Status unknown | Contact support |

### Handling Different Statuses

**✅ On Approval (Code 200):**
- Fulfill the customer's order immediately
- Send order confirmation email
- Credit customer's account if applicable
- Do NOT process refund unless requested

**❌ On Decline/Failure (Code 300, 500, 999):**
- Do NOT fulfill the order
- Notify customer that payment failed
- Suggest alternative payment method
- Allow customer to retry

**⏳ On Hold/Review (Code 002, 600):**
- Do NOT fulfill immediately
- Wait for final status
- Contact customer if review takes > 24 hours

**⚠️ On Pending/In Progress (Code 001, 800, 900):**
- Do NOT fulfill yet
- Set up status polling (check every 30 seconds for 5 minutes)
- After 5 minutes, consider payment uncertain
- Use webhook as source of truth for final status

---

## Error Codes & Resolution

### HTTP Status Codes

| Code | Status | Meaning | Action |
|------|--------|---------|--------|
| 200 | OK | Request successful | Process response |
| 400 | Bad Request | Invalid request data | Validate request format |
| 401 | Unauthorized | Invalid credentials | Check API keys |
| 403 | Forbidden | Account not authorized | Contact support |
| 404 | Not Found | Resource not found | Verify UID |
| 429 | Too Many Requests | Rate limit exceeded | Implement backoff |
| 500 | Server Error | AetherPay error | Retry in few seconds |
| 503 | Service Unavailable | Temporary outage | Wait and retry |

### Transaction Error Codes

#### Error Code Reference

| Code | Error | Resolution |
|------|-------|-----------|
| **000** | Transaction Approved | No action needed |
| **001** | In Progress | Wait for final status |
| **012** | Transaction Canceled | Contact customer |
| **101** | Blacklist | Card/account blacklisted; use different card |
| **107** | Reached Amount Limit | Transaction exceeds limit; reduce amount |
| **108** | Reached Daily Limit | Daily limit reached; try tomorrow |
| **109** | Reached Attempt Limit | Too many failed attempts; wait before retrying |
| **110** | Reached Weekly Limit | Weekly limit reached; try next week |
| **111** | Merchant Amount Limit | Merchant transaction limit reached; contact support |
| **112** | Country Not Allowed | Country not supported for this card |
| **301** | Processing Error | Temporary error; retry transaction |
| **302** | Currency Not Supported | Currency not supported; use different currency |
| **303** | Purchase Not Supported | Payment type not supported; review transaction |
| **304** | Declined by Issuer | Card issuer declined; contact card provider |
| **305** | Insufficient Funds | Insufficient card balance; use different card |
| **306** | Issuer Not Available | Bank temporarily unavailable; retry later |
| **307** | Incorrect Card Number | Invalid card number; verify and retry |
| **308** | Authentication Required | 3D Secure authentication required |
| **309** | Incorrect Address | Billing address doesn't match; verify and retry |
| **310** | Incorrect Zip | Zip code doesn't match; verify and retry |
| **311** | Incorrect CVV | CVV incorrect; verify and retry |
| **312** | Invalid Amount | Amount format invalid; use decimal point |
| **313** | Cannot Authorize | Cannot authorize transaction; retry or use different method |
| **314** | Stolen or Lost Card | Card reported stolen/lost; use different card |
| **315** | Declined - Do Not Honour | Card issuer declined; contact card provider |
| **316** | Invalid Card Number | Card number invalid; verify format |
| **317** | No Such Issuer | Card issuer not recognized; verify card details |
| **318** | 3DS Requested | 3D Secure verification required |
| **319** | 3DS Failed | 3D Secure verification failed; retry |
| **320** | 3DS Auth Failed | 3D Secure authentication failed; use different card |
| **321** | 3DS Not Enrolled | Card not enrolled in 3D Secure |
| **322** | Restricted Card | Card usage restricted; contact card provider |
| **500** | Failed | General transaction failure; retry |
| **501** | Parameter Error | Invalid parameter in request; verify request format |
| **600** | Withdrawal Failed | Withdrawal error; contact support |
| **701** | Potential Fraud | Fraud detected; contact support |
| **800** | Redirect | Customer redirected to secure checkout |

### Common Issues & Solutions

**"Parameter error: Invalid amount format"**
- ✅ Use decimal point: "99.99" NOT "99,99" or "9999"
- ✅ Always send amount as string

**"Unauthorized: Invalid credentials"**
- ✅ Verify public_key and private_key are correct
- ✅ Check transaction_key was generated with correct algorithm
- ✅ Ensure nonce is Unix timestamp in SECONDS (not milliseconds)

**"Country not allowed"**
- ✅ Card country doesn't support transaction currency
- ✅ Try different currency
- ✅ Use card from supported country

**"3DS required" (Error 308)**
- ✅ Card issuer requires 3D Secure authentication
- ✅ Customer will see verification screen
- ✅ Allow customer to complete verification

**"Declined by issuer" (Error 304)**
- ✅ Card issuer rejected payment
- ✅ Not a technical issue; customer's bank declined
- ✅ Suggest customer contact their bank or use different card

---

## Test Cards

Use these test cards to validate your integration **in development/sandbox only**.

### Test Card Table

| Card Number | Status | Description | Use Case |
|-------------|--------|-------------|----------|
| `4242424242424242` | ✅ Approved | Standard test card | Test successful payments |
| `4242424242424343` | ❌ Declined | Card declined | Test decline handling |
| `4311111111111111` | ⏳ On Review | Review required | Test fraud review flow |
| `4211111111111111` | 🔄 Redirect | Redirect to checkout | Test redirect flow |
| `9999999999999999` | ❌ Failed | Transaction failed | Test failure handling |

### How to Use Test Cards

1. **Create a test payment** with any of the test card numbers above
2. **CVV:** Any 3-4 digits
3. **Expiry:** Any future date (e.g., 12/25)
4. **Name:** Any value
5. AetherPay will process with the predetermined status
6. **Monitor the status** to verify your integration handles each case

### Example Test Flow

```bash
# Create payment with approved test card
curl -X POST https://api.aetherpay.co/api/aetherpay/payment \
  -H "Content-Type: application/json" \
  -d '{
    "transaction": {
      "auth": {
        "public_key": "d6mPeXUDSvLz9Wlvi1",
        "transaction_key": "...",
        "nonce": "1641016800"
      },
      "amount": "10.00",
      "currency": "USD",
      "merchant_reference_id": "TEST_001"
    },
    "customer": {
      "first_name": "Test",
      "last_name": "User",
      "email": "test@example.com",
      "phone": "+1-555-0000",
      "address": "123 Test St",
      "country": "US",
      "state": "CA",
      "city": "San Francisco",
      "postal_code": "94105",
      "ip": "203.0.113.1"
    },
    "redirect_url": "https://yoursite.com/success",
    "notification_url": "https://yoursite.com/webhook"
  }'

# Response will contain checkout URL
# Redirect customer to checkout URL
# They enter test card 4242424242424242
# Transaction marked as Approved (status 200)
```

⚠️ **Production Note:** Test cards only work in development. Production environment rejects test cards.

---

## Webhook Notifications

### Overview

AetherPay sends real-time notifications to your `notification_url` when transaction status changes. This is the **authoritative source** for payment status.

### Webhook Request

AetherPay will send an HTTPS POST request to your notification URL:

```
POST https://yourdomain.com/webhooks/aetherpay
Content-Type: application/json
```

### Webhook Payload

```json
{
  "transaction": {
    "uid": "9B30E4D5",
    "merchant_reference_id": "ORDER_12345",
    "currency": "USD",
    "authorization_code": "9e233435-73c3-4108-a4e2-ed9412368c0a",
    "status": {
      "code": "200",
      "text": "Approved"
    },
    "amount": "99.99",
    "descriptor": "Purchase from ACME Corp",
    "timestamp": "2023-01-15T23:49:23-06:00",
    "correlation_id": "63f9a16347d45",
    "error": {
      "code": "000",
      "message": "Transaction approved"
    },
    "sign": "k+6yg0GwCSWc2yFzRPx89DoFS6k26p+VyeqFnZjLl3U="
  }
}
```

### Webhook Signature Verification

**CRITICAL:** Always verify the webhook signature before processing. This prevents fraudulent notifications.

#### Algorithm

```
signature = BASE64_ENCODE(HMAC-SHA256(transaction_json, private_key))
```

#### Verification Steps

1. Extract the `sign` field from webhook payload
2. Reconstruct the transaction JSON (preserving field order and formatting)
3. Compute HMAC-SHA256 with your private key
4. Base64 encode the result
5. Compare with received signature

#### Code Examples

**JavaScript/Node.js**
```javascript
const crypto = require('crypto');

function verifyWebhookSignature(payload, privateKey) {
  // Extract and remove signature from payload
  const { sign: receivedSignature, ...transactionData } = payload;
  
  // Reconstruct exact JSON
  const expectedJson = JSON.stringify({ transaction: transactionData }, null, 0);
  
  // Compute HMAC-SHA256
  const hmac = crypto.createHmac('sha256', privateKey);
  hmac.update(expectedJson);
  const computedSignature = hmac.digest('base64');
  
  // Compare signatures
  return crypto.timingSafeEqual(
    Buffer.from(receivedSignature),
    Buffer.from(computedSignature)
  );
}

// Usage in webhook handler
app.post('/webhooks/aetherpay', (req, res) => {
  const payload = req.body.transaction;
  const privateKey = process.env.AETHERPAY_PRIVATE_KEY;
  
  if (!verifyWebhookSignature(payload, privateKey)) {
    console.error('Invalid webhook signature');
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  // Process webhook
  console.log(`Payment ${payload.uid} status: ${payload.status.code}`);
  
  // Always return 200 to acknowledge receipt
  res.status(200).json({ success: true });
});
```

**Python**
```python
import hmac
import hashlib
import base64
import json

def verify_webhook_signature(payload, private_key):
    # Extract signature
    received_signature = payload.get('sign')
    payload_copy = {k: v for k, v in payload.items() if k != 'sign'}
    
    # Reconstruct exact JSON
    expected_json = json.dumps({'transaction': payload_copy}, separators=(',', ':'))
    
    # Compute HMAC-SHA256
    computed_hmac = hmac.new(
        private_key.encode(),
        expected_json.encode(),
        hashlib.sha256
    ).digest()
    computed_signature = base64.b64encode(computed_hmac).decode()
    
    # Compare
    return hmac.compare_digest(received_signature, computed_signature)

# Usage in webhook handler
@app.route('/webhooks/aetherpay', methods=['POST'])
def handle_webhook():
    payload = request.json.get('transaction')
    private_key = os.getenv('AETHERPAY_PRIVATE_KEY')
    
    if not verify_webhook_signature(payload, private_key):
        return {'error': 'Unauthorized'}, 401
    
    # Process webhook
    print(f"Payment {payload['uid']} status: {payload['status']['code']}")
    
    return {'success': True}, 200
```

**PHP**
```php
<?php
function verifyWebhookSignature($payload, $privateKey) {
    $receivedSignature = $payload['sign'];
    unset($payload['sign']);
    
    $expectedJson = json_encode(['transaction' => $payload]);
    $computedHmac = hash_hmac('sha256', $expectedJson, $privateKey, true);
    $computedSignature = base64_encode($computedHmac);
    
    return hash_equals($receivedSignature, $computedSignature);
}

// Webhook handler
header('Content-Type: application/json');
$payload = json_decode(file_get_contents('php://input'), true)['transaction'];
$privateKey = getenv('AETHERPAY_PRIVATE_KEY');

if (!verifyWebhookSignature($payload, $privateKey)) {
    http_response_code(401);
    echo json_encode(['error' => 'Unauthorized']);
    exit;
}

// Process webhook
error_log("Payment {$payload['uid']} status: {$payload['status']['code']}");

http_response_code(200);
echo json_encode(['success' => true]);
?>
```

### Webhook Best Practices

✅ **DO:**
- Always verify signature before processing
- Return HTTP 200 immediately after verification (before database operations)
- Store webhook data and process asynchronously
- Implement idempotency checks (same UID processed only once)
- Log all webhooks for audit trail
- Handle timeouts with exponential backoff retry

❌ **DON'T:**
- Block webhook response with long-running operations
- Fail to return 200 (causes AetherPay to retry)
- Trust webhook data without signature verification
- Skip updating order status on approved payments
- Store sensitive data you don't need

### Webhook Retry Policy

If your endpoint doesn't return HTTP 200, AetherPay will retry:
- Immediately
- After 10 seconds
- After 1 minute
- After 5 minutes
- After 30 minutes
- After 2 hours
- After 24 hours

**Total attempts:** 7 retries over 24+ hours

---

## Security Guidelines

### 1. Protect Your Private Key

⚠️ **Your private key is sensitive. Treat it like a password.**

- ❌ Never commit to version control
- ❌ Never expose in client-side code
- ❌ Never share in emails or logs
- ✅ Store in environment variables
- ✅ Rotate regularly (at least annually)
- ✅ Use secrets management system (AWS Secrets Manager, HashiCorp Vault, etc.)

### 2. Use HTTPS Only

- All API calls must use HTTPS
- Never send credentials over HTTP
- Ensure TLS 1.2 or higher

### 3. Transaction Key Uniqueness

- Generate new transaction key for **every request**
- Use current Unix timestamp as nonce (prevents replay attacks)
- Nonce should increment with each request

### 4. Request Validation

Before sending to AetherPay:
- Validate email format
- Validate amount is numeric with decimal
- Validate currency is ISO 4217 code
- Validate country is ISO 3166-2 code
- Validate IP address format
- Check for SQL injection patterns

### 5. Response Validation

After receiving response:
- Verify status code is valid (001-999)
- Check timestamp is reasonable (within last hour)
- Validate amount matches request
- Verify merchant_reference_id matches

### 6. Webhook Security

- Verify HMAC-SHA256 signature on every webhook
- Use constant-time comparison (timing-safe)
- Whitelist webhook sender IP addresses (if known)
- Implement webhook endpoint rate limiting
- Log all webhook attempts

### 7. Error Messages

- Don't expose internal error details to customers
- Log full errors server-side for debugging
- Return generic messages to frontend
- Never log/display payment card details

### 8. Rate Limiting

Respect AetherPay rate limits:
- **Standard API:** 100 requests/minute per IP
- **Sensitive operations:** 10 requests/minute per IP
- **Payment attempts:** 50 attempts/hour per IP
- **Webhooks:** 1000 requests/minute per IP

Implement exponential backoff on 429 responses.

### 9. PCI Compliance

Since AetherPay is hosted payment page:
- ✅ You are **NOT** PCI Level 1 (we are)
- ✅ You do **NOT** handle card data
- ✅ You do **NOT** store card data
- ✅ You do **NOT** transmit card data
- Customer card details only touch AetherPay servers

You should still:
- Use HTTPS for all traffic
- Implement Web Application Firewall (WAF)
- Regular security audits
- Keep dependencies updated

### 10. Testing in Production

- Use real merchant credentials
- Use small amounts for testing (e.g., $0.01)
- Never use test cards in production
- Delete test transactions after validation

---

## Integration Checklist

Before going live, verify:

### 1. API Integration
- [ ] Payment creation endpoint implemented
- [ ] Transaction query endpoint implemented
- [ ] Refund endpoint implemented
- [ ] Error handling implemented
- [ ] Timeout handling (5 second minimum)

### 2. Checkout Flow
- [ ] Customers redirected to checkout URL
- [ ] Checkout page loads without errors
- [ ] Customer returns after payment
- [ ] Return URL redirects to correct page
- [ ] Multiple currency support tested

### 3. Webhooks
- [ ] Webhook endpoint implemented
- [ ] Webhook signature verification working
- [ ] Status updates stored in database
- [ ] Idempotency implemented (no duplicate processing)
- [ ] Logging of all webhooks

### 4. Security
- [ ] Private key stored in environment variable
- [ ] HTTPS enabled for all endpoints
- [ ] Request validation implemented
- [ ] Response validation implemented
- [ ] Error messages don't expose internals
- [ ] Rate limiting implemented
- [ ] SQL injection prevention verified

### 5. Testing
- [ ] Approved payment tested (status 200)
- [ ] Declined payment tested (status 300)
- [ ] Pending payment tested (status 901)
- [ ] Review status tested (status 600)
- [ ] Refund flow tested
- [ ] Error codes tested
- [ ] All test cards verified

### 6. User Experience
- [ ] Success page loads after approval
- [ ] Error messages helpful to customer
- [ ] Mobile checkout works
- [ ] Accessibility standards met
- [ ] Payment page load time < 3 seconds

### 7. Monitoring
- [ ] Logging configured
- [ ] Error alerts setup
- [ ] Performance monitoring enabled
- [ ] Uptime monitoring configured
- [ ] Transaction volume dashboard created

### 8. Documentation
- [ ] Developer guide documented
- [ ] Integration examples provided
- [ ] Support contact information added
- [ ] Known issues documented
- [ ] Runbook for common issues created

### 9. Compliance
- [ ] PCI compliance verified
- [ ] Data privacy policy updated
- [ ] Terms of service updated
- [ ] Refund policy documented
- [ ] SLA defined

### 10. Failover & Recovery
- [ ] Redundant API endpoint configured
- [ ] Circuit breaker pattern implemented
- [ ] Graceful degradation tested
- [ ] Fallback payment method available
- [ ] Disaster recovery plan documented

---

## FAQs

### General Questions

**Q: What payment methods does AetherPay support?**
A: AetherPay supports major credit/debit cards (Visa, Mastercard, American Express, Discover), digital wallets, and bank transfers depending on customer location and currency.

**Q: Which countries/currencies are supported?**
A: AetherPay supports 195+ countries and 140+ currencies. Specific coverage depends on local regulations. Contact support for country/currency verification.

**Q: Do you support recurring/subscription billing?**
A: Yes, via payment tokens. Transactions are submitted with a token instead of card number. Contact support for token setup.

**Q: What is the minimum and maximum transaction amount?**
A: Minimums vary by currency ($0.01 USD equivalent minimum). Maximums are based on currency, country, and merchant risk profile. Contact support for your specific limits.

### Integration Questions

**Q: What's the fastest way to integrate?**
A: Use a pre-built SDK (JavaScript, React, Python, PHP). All SDKs handle transaction key generation, signature verification, and error handling. Setup takes ~30 minutes.

**Q: Do I need to store transaction keys?**
A: No. Generate a fresh transaction key for every request using current Unix timestamp. Never store or cache transaction keys.

**Q: Can I process payments from my mobile app?**
A: Yes. Redirect to hosted checkout URL in WebView (iOS/Android) or system browser. Same payment flow as web.

**Q: What if my webhook endpoint is down?**
A: AetherPay retries for 24+ hours with exponential backoff. Your status query endpoint works independently. Always verify transaction status on important events.

**Q: How long do webhooks take?**
A: Usually < 1 second. Can take up to 5 seconds during high load. Your application shouldn't wait for webhook; process asynchronously.

### Security Questions

**Q: Is PCI-DSS compliance required?**
A: No, because you don't touch card data. AetherPay is PCI Level 1. You just need standard web security practices (HTTPS, password protection, access control).

**Q: Can I get the customer's card number?**
A: No, and we never send it. Card numbers only exist on AetherPay servers. You never handle PCI-sensitive data.

**Q: How often should I rotate my API key?**
A: At least annually. Rotate immediately if key is compromised. Previous keys continue working for 30 days to allow rollover.

**Q: Should I verify webhook signatures?**
A: Yes, absolutely. This ensures the notification came from AetherPay and wasn't forged by attacker. Use constant-time comparison.

### Troubleshooting Questions

**Q: Why do I get "Invalid currency not supported"?**
A: The currency code is invalid. Use ISO 4217 3-letter codes (USD, EUR, GBP, JPY, etc.). Verify your target currency is enabled in your account.

**Q: Why does "amount must have decimal point" error occur?**
A: Always send amount as string with decimal: "99.99" not 99.99 or "9999". Include cents even for whole dollars: "100.00" not "100".

**Q: Why is my webhook signature validation failing?**
A: Check:
1. Private key matches what AetherPay has
2. You're using exact JSON from webhook (character-by-character)
3. Using HMAC-SHA256 (not SHA256)
4. Base64 encoding the hash
5. Using constantTime comparison for final check

**Q: Why do transactions timeout?**
A: Possible causes:
- Customer internet disconnected
- Checkout page crashed
- 10+ minute idle time
- Browser session expired
Query transaction status to see final result.

**Q: Why is my refund request rejected?**
A: Check:
1. Transaction was approved (status 200)
2. Refund amount ≤ original amount
3. Original transaction not already fully refunded
4. Less than 365 days old

---

## Support

### Getting Help

**📧 Email Support**
- Available hours: Monday-Friday, 9 AM - 6 PM EST
- Response time: < 2 hours
- support@aetherpay.co

**💬 Live Chat**
- Available hours: Monday-Friday, 9 AM - 5 PM EST
- Response time: < 10 minutes
- Visit: https://dashboard.aetherpay.co/chat

**📞 Phone Support**
- Available hours: Monday-Friday, 10 AM - 4 PM EST
- Number: +1-855-AETHERPAY (1-855-238-4737)
- Extension 1 for technical support

**📚 Documentation & Resources**
- API Documentation: https://docs.aetherpay.co
- SDKs & Code Samples: https://github.com/aetherpay-developers
- Status Page: https://status.aetherpay.co
- Knowledge Base: https://help.aetherpay.co

**🐛 Report a Bug**
- Email: bugs@aetherpay.co
- Include: request ID, timestamp, detailed steps to reproduce

### Support SLAs

| Priority | Response Time | Resolution Time |
|----------|---------------|-----------------|
| Critical (down) | 15 minutes | 1 hour |
| High (broken feature) | 1 hour | 4 hours |
| Medium (degraded) | 4 hours | 24 hours |
| Low (question) | 24 hours | 72 hours |

---

## Changelog

### Version 1.0.0 (May 28, 2026)
- ✅ Initial release
- ✅ Payment creation, status query, refund APIs
- ✅ Webhook notification system
- ✅ HMAC-SHA256 signature verification
- ✅ Support for 195+ countries and 140+ currencies
- ✅ Complete documentation with code examples
- ✅ Test cards for development
- ✅ Comprehensive security guidelines

---

## Legal

**Service Agreement:** https://aetherpay.co/terms  
**Privacy Policy:** https://aetherpay.co/privacy  
**AUP:** https://aetherpay.co/aup  

For questions about terms or privacy: legal@aetherpay.co

---

**Last Updated:** May 28, 2026  
**Document Version:** 1.0.0  
**Status:** Production Ready

For the latest version, visit: https://docs.aetherpay.co/api-reference
