# DigiCash Payment Gateway API Reference
## Wrapped as AetherPay

> **Note:** This documentation covers the DigiCash payment gateway integration. All API calls are made through the AetherPay interface at `/api/aetherpay/*` endpoints. DigiCash backend details are abstracted from merchants.

---

## Table of Contents

1. [Authentication & Transaction Keys](#authentication--transaction-keys)
2. [Request Payload Structure](#request-payload-structure)
3. [Response Payload Structure](#response-payload-structure)
4. [Webhook Notifications](#webhook-notifications)
5. [Transaction Statuses](#transaction-statuses)
6. [Transaction Error Codes](#transaction-error-codes)
7. [Test Cards](#test-cards)
8. [API Endpoints](#api-endpoints)
9. [Examples](#examples)

---

## Authentication & Transaction Keys

### Transaction Key Generation

The DigiCash payment gateway requires secure transaction authentication using **HMAC-SHA256** signatures.

#### Key Building Formula

```
BASE64 ( SHA256 ( public_key + nonce + private_key ) )
```

#### Parameters

- **public_key** - Merchant's public API key (from DigiCash merchant dashboard)
- **nonce** - Unix timestamp (seconds since January 1, 1970 UTC)
- **private_key** - Merchant's private API key (from DigiCash merchant dashboard)

#### Example

```javascript
const crypto = require('crypto');

const publicKey = 'your_public_key_here';
const privateKey = 'your_private_key_here';
const nonce = Math.floor(Date.now() / 1000).toString(); // Unix timestamp

// Concatenate: public_key + nonce + private_key
const rawKey = publicKey + nonce + privateKey;

// Hash with SHA256
const hash = crypto.createHash('sha256').update(rawKey).digest();

// Encode to Base64
const transactionKey = hash.toString('base64');

console.log(transactionKey);
// Output: "base64_encoded_transaction_key"
```

#### Implementation (Node.js)

```typescript
import crypto from 'crypto';

function buildTransactionKey(publicKey: string, nonce: string, privateKey: string): string {
    const rawKey = publicKey + nonce + privateKey;
    return crypto
        .createHash('sha256')
        .update(rawKey)
        .digest('base64');
}

const transactionKey = buildTransactionKey(
    'public_key_abc123',
    '1641016800',
    'private_key_xyz789'
);
```

---

## Request Payload Structure

### Endpoint

```
POST https://gateway.digicash.cloud/api/transaction/apm
Content-Type: application/json
```

### Request Body

```json
{
  "transaction": {
    "auth": {
      "public_key": "string",
      "transaction_key": "string",
      "nonce": "string"
    },
    "amount": "string",
    "currency": "string",
    "merchant_reference_id": "string",
    "customer": {
      "first_name": "string",
      "last_name": "string",
      "phone": "string",
      "email": "string",
      "address": "string",
      "country": "string",
      "state": "string",
      "city": "string",
      "postal_code": "string",
      "ip": "string"
    },
    "redirect_url": "string",
    "notification_url": "string",
    "return_url": "string"
  }
}
```

### Request Payload Attributes

| Attribute | Type | Required | Description |
|-----------|------|----------|-------------|
| **transaction** | OBJECT | YES | Transaction wrapper object |
| **transaction.auth** | OBJECT | YES | Authentication credentials |
| **transaction.auth.public_key** | String | YES | Merchant's public key (from merchant dashboard) |
| **transaction.auth.transaction_key** | String | YES | Generated SHA256 signature |
| **transaction.auth.nonce** | String | YES | Unix timestamp (seconds since 1970-01-01 UTC) |
| **transaction.amount** | String | YES | Transaction amount with decimal point (e.g., "10.00", "99.99") |
| **transaction.currency** | String | YES | ISO 4217 currency code (e.g., "USD", "EUR", "MXN") |
| **transaction.merchant_reference_id** | String | YES | Unique transaction ID from merchant system |
| **transaction.customer** | OBJECT | YES | Customer information object |
| **transaction.customer.first_name** | String | YES | Customer's first name |
| **transaction.customer.last_name** | String | YES | Customer's last name |
| **transaction.customer.phone** | String | YES | Customer's phone number (use "-" if unavailable) |
| **transaction.customer.email** | String | YES | Customer's email address |
| **transaction.customer.address** | String | YES | Customer's street address (use "-" if unavailable) |
| **transaction.customer.country** | String | YES | ISO 3166-1 country code (e.g., "US", "MX", "BR") |
| **transaction.customer.state** | String | YES | State/province code per ISO 3166-2 (use "-" if unavailable) |
| **transaction.customer.city** | String | YES | Customer's city (use "-" if unavailable) |
| **transaction.customer.postal_code** | String | YES | Customer's postal/zip code (use "-" if unavailable) |
| **transaction.customer.ip** | String | YES | Customer's IP address (for fraud detection) |
| **transaction.redirect_url** | String | YES | URL to redirect customer after payment completion |
| **transaction.notification_url** | String | YES | Webhook URL for server-to-server notifications |
| **transaction.return_url** | String | YES | Reserved field - send "-" (hyphen) |

#### Example Request

```json
{
  "transaction": {
    "auth": {
      "public_key": "d6mPeXUDSvLz9Wlvi1",
      "transaction_key": "k+6yg0GwCSWc2yFzRPx89DoFS6k26p+VyeqFnZjLl3U=",
      "nonce": "1641016800"
    },
    "amount": "99.99",
    "currency": "USD",
    "merchant_reference_id": "ORDER_12345",
    "customer": {
      "first_name": "John",
      "last_name": "Doe",
      "phone": "+12125551234",
      "email": "john.doe@example.com",
      "address": "123 Main Street",
      "country": "US",
      "state": "NY",
      "city": "New York",
      "postal_code": "10001",
      "ip": "192.0.2.1"
    },
    "redirect_url": "https://merchant.example.com/success",
    "notification_url": "https://api.merchant.example.com/webhook/digicash",
    "return_url": "-"
  }
}
```

---

## Response Payload Structure

### HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success - Transaction created |
| 400 | Bad request - Invalid payload |
| 401 | Unauthorized - Invalid credentials |
| 500 | Server error |

### Success Response (200)

```json
{
  "transaction": {
    "uid": "5A743B9C",
    "merchant_reference_id": "ORDER_12345",
    "currency": "USD",
    "authorization_code": "9e233435-73c3-4108-a4e2-ed9412368c0a",
    "status": {
      "code": "800",
      "text": "Redirect"
    },
    "amount": "99.99",
    "redirect_url": "https://gateway.digicash.cloud/api/transaction/apm/redirect/5A743B9C",
    "descriptor": "MERCHANT.COM",
    "timestamp": "2026-05-28T12:30:45+00:00",
    "error": {
      "code": "-",
      "message": "-"
    },
    "sign": "2l5rViNNSkicIC4/zXK2L+hljGBhRL+2bweMvX+5R8s="
  }
}
```

### Response Payload Attributes

| Attribute | Type | Description |
|-----------|------|-------------|
| **transaction** | OBJECT | Transaction response wrapper |
| **transaction.uid** | String | Unique DigiCash transaction identifier |
| **transaction.merchant_reference_id** | String | Your transaction ID (from request) |
| **transaction.amount** | String | Transaction amount with decimal point |
| **transaction.currency** | String | ISO 4217 currency code |
| **transaction.authorization_code** | String | Bank authorization code for approved transactions |
| **transaction.status** | OBJECT | Transaction status object |
| **transaction.status.code** | String | Status code (see Transaction Statuses table) |
| **transaction.status.text** | String | Human-readable status text |
| **transaction.redirect_url** | String | **IMPORTANT:** URL to redirect customer for payment |
| **transaction.descriptor** | String | How charge appears on cardholder statement |
| **transaction.timestamp** | String | Transaction creation timestamp (ISO 8601 UTC) |
| **transaction.error** | OBJECT | Error information (if applicable) |
| **transaction.error.code** | String | Error code (use "-" if no error) |
| **transaction.error.message** | String | Error message (use "-" if no error) |
| **transaction.sign** | String | HMAC-SHA256 signature for webhook verification |

### Expected Flow

1. **Receive response** with status code `"800"` (Redirect)
2. **Extract redirect_url** from response
3. **Redirect customer** to the provided URL
4. **Customer completes payment** on DigiCash hosted page
5. **Receive webhook notification** with final status
6. **Verify signature** using HMAC-SHA256

---

## Webhook Notifications

### Notification Endpoint

DigiCash sends POST requests to your `notification_url` with payment status updates.

### Headers

```
POST /webhook/digicash HTTP/1.1
Content-Type: application/json
```

### Notification Payload

```json
{
  "transaction": {
    "uid": "9B30E4D5",
    "merchant_reference_id": "ORDER_12345",
    "currency": "USD",
    "authorization_code": "111111",
    "status": {
      "code": "200",
      "text": "Approved"
    },
    "amount": "99.99",
    "descriptor": "MERCHANT.COM",
    "timestamp": "2026-05-28T12:35:22-06:00",
    "correlation_id": "63f9a16347d45",
    "error": {
      "code": "000",
      "message": "Approved transaction"
    },
    "sign": "k+6yg0GwCSWc2yFzRPx89DoFS6k26p+VyeqFnZjLl3U="
  }
}
```

### Notification Attributes

| Attribute | Type | Description |
|-----------|------|-------------|
| **transaction.uid** | String | Unique DigiCash transaction ID |
| **transaction.merchant_reference_id** | String | Your transaction ID |
| **transaction.amount** | String | Transaction amount |
| **transaction.currency** | String | ISO 4217 currency code |
| **transaction.authorization_code** | String | Bank authorization code |
| **transaction.status.code** | String | Final transaction status code |
| **transaction.status.text** | String | Human-readable status |
| **transaction.timestamp** | String | Transaction timestamp (ISO 8601) |
| **transaction.correlation_id** | String | Internal DigiCash identifier |
| **transaction.error.code** | String | Error code (if failed) |
| **transaction.error.message** | String | Error message (if failed) |
| **transaction.sign** | String | HMAC-SHA256 signature |

### Signature Verification

Verify the webhook signature using HMAC-SHA256:

```typescript
import crypto from 'crypto';

function verifyWebhookSignature(payload: any, signature: string, privateKey: string): boolean {
    const txnJson = JSON.stringify({
        uid: payload.uid,
        merchant_reference_id: payload.merchant_reference_id,
        amount: payload.amount,
        currency: payload.currency,
        authorization_code: payload.authorization_code,
        status: payload.status,
        descriptor: payload.descriptor,
        timestamp: payload.timestamp,
        correlation_id: payload.correlation_id,
        error: payload.error
    });

    const computedSign = crypto
        .createHmac('sha256', privateKey)
        .update(txnJson)
        .digest('base64');

    return computedSign === signature;
}

// Usage
const isVerified = verifyWebhookSignature(
    transaction,
    transaction.sign,
    'your_private_key'
);
```

### Webhook Best Practices

1. **Always verify signature** before processing
2. **Return HTTP 200** immediately (don't process synchronously)
3. **Idempotency:** Handle duplicate notifications gracefully
4. **Logging:** Log all notifications for reconciliation
5. **Timeouts:** Implement request timeout (5-10 seconds)

---

## Transaction Statuses

| Code | Status | Description |
|------|--------|-------------|
| **001** | Processing | Transaction is being processed |
| **002** | Holded | Transaction is on hold pending review |
| **100** | Stopped | Transaction was stopped |
| **200** | Approved | ✅ Payment approved by issuer |
| **300** | Declined | ❌ Payment declined by issuer |
| **301** | Canceled | ❌ Transaction canceled by customer |
| **400** | Timeout | ⏱️ Transaction timeout (no response from issuer) |
| **500** | Failed | ❌ Transaction failed |
| **600** | On Review | 🔍 Transaction pending manual review |
| **700** | Abandoned | ❌ Customer abandoned transaction |
| **800** | Redirect | ➡️ Customer should be redirected to payment page |
| **900** | In Progress | ⏳ Transaction in progress |
| **999** | Unknown | ❓ Unknown status |

### Status Flow

```
Initial Request
       ↓
    [800] Redirect → Customer Payment Page
       ↓
Customer completes payment
       ↓
[001] Processing / [900] In Progress
       ↓
   Final decision
       ↙           ↓           ↘
  [200] ✅        [600] 🔍     [300/301/400/500] ❌
 Approved      On Review      Declined/Failed/Timeout
```

---

## Transaction Error Codes

### Success Codes

| Code | Message | Description |
|------|---------|-------------|
| **000** | Approved transaction | Transaction successful |

### Processing Errors (001-099)

| Code | Message |
|------|---------|
| **001** | In Progress | Transaction still processing |

### Cancellation & Fraud (100-199)

| Code | Message |
|------|---------|
| **012** | Transaction Canceled | Customer canceled transaction |
| **101** | Blacklist | Customer on blacklist |
| **107** | Reached amount allowed | Amount exceeds customer limit |
| **108** | Reached amount allowed | Amount exceeds daily limit |
| **109** | Reached attempt limits | Too many failed attempts |
| **110** | Reached amount allowed | Cumulative amount exceeded |
| **111** | Reached merchant amount allowed | Merchant limit exceeded |
| **112** | Country not allowed | Transaction from restricted country |

### Processing & Validation Errors (300-399)

| Code | Message |
|------|---------|
| **301** | Processing Error | General processing error |
| **302** | Currency not supported | Currency not supported by issuer |
| **303** | Purchase not supported | Purchase type not supported |
| **304** | Declined by the issuer | Issuer declined transaction |
| **305** | Insufficient Funds | Cardholder insufficient funds |
| **306** | Issuer not available | Issuer temporarily unavailable |
| **307** | Incorrect number | Invalid card number |
| **308** | Authentication required | 3DS authentication required |
| **309** | Incorrect address | Address verification failed |
| **310** | Incorrect zip | ZIP code verification failed |
| **311** | Incorrect CVV | CVV verification failed |
| **312** | Invalid amount | Invalid transaction amount |
| **313** | Could not authorize transaction | Authorization failure |
| **314** | Stolen or Lost card | Card flagged as stolen/lost |
| **315** | Declined - Do Not Honour | Issuer declined - do not honour |
| **316** | Invalid Card Number | Card number invalid |
| **317** | No such issuer | Card issuer not found |
| **318** | 3DS requested by the issuer | Issuer requires 3DS |
| **319** | 3DS - Failed | 3DS authentication failed |
| **320** | 3DS - Authentication Failed | 3DS authentication failure |
| **321** | 3DS - Card not enrolled | Card not enrolled in 3DS |
| **322** | Restricted Card | Card type restricted |

### System Errors (500-699)

| Code | Message |
|------|---------|
| **500** | Failed | General system failure |
| **501** | Parameter error | Invalid request parameters |
| **600** | Withdrawal failed | Withdrawal operation failed |

### Fraud & Gateway (700-899)

| Code | Message |
|------|---------|
| **701** | Potential Fraud | Fraud detection triggered |
| **800** | Redirect | Redirect to payment page |

---

## Test Cards

Use these test card numbers for development and testing:

| Card Number | Expected Result | Status Code | Description |
|---|---|---|---|
| **4242424242424242** | ✅ Approved | 200 | Standard approval |
| **4242424242424343** | ❌ Declined | 300 | Generic decline |
| **4311111111111111** | 🔍 On Review | 600 | Manual review required |
| **4211111111111111** | ➡️ Redirect | 800 | Hosted page redirect |
| **9999999999999999** | 💥 Failed | 500 | System failure |

### Test Card Details

All test cards accept:
- **Expiry:** Any future date (MM/YY format)
- **CVV:** Any 3 digits
- **Cardholder Name:** Any name
- **Amount:** Any amount (must use decimal point, e.g., "10.00")

### Testing Workflow

```bash
# 1. Create payment with test card
curl -X POST https://gateway.digicash.cloud/api/transaction/apm \
  -H "Content-Type: application/json" \
  -d '{
    "transaction": {
      "auth": {...},
      "amount": "10.00",
      "customer": {card: "4242424242424242"}
    }
  }'

# 2. Receive redirect_url in response
# → https://gateway.digicash.cloud/api/transaction/apm/redirect/5A743B9C

# 3. Redirect customer to that URL

# 4. Complete payment on DigiCash page

# 5. Receive webhook notification with final status
```

---

## API Endpoints

### Payment Endpoint

```
POST /api/aetherpay/payment
```

**Wrapper:** Creates DigiCash payment session via AetherPay interface

**Request:**
```json
{
  "order_id": "ORDER_12345",
  "amount": "99.99",
  "currency": "USD",
  "customer": {
    "first_name": "John",
    "last_name": "Doe",
    "email": "john@example.com",
    "phone": "+12125551234",
    "country": "US"
  },
  "success_url": "https://merchant.com/success"
}
```

**Response:**
```json
{
  "success": true,
  "payment": {
    "order_id": "ORDER_12345",
    "reference_id": "5A743B9C",
    "checkout_url": "https://gateway.digicash.cloud/api/transaction/apm/redirect/5A743B9C",
    "status": "800",
    "amount": "99.99",
    "currency": "USD"
  }
}
```

### Webhook Endpoint

```
POST /api/aetherpay/webhook
```

**Receives:** DigiCash payment notifications

**Returns:** Always HTTP 200 OK

### Return Handler

```
GET /api/aetherpay/return/:orderId
```

**Purpose:** Handles customer return from payment page

**Returns:** Redirect to merchant success/cancel URL

### Status Endpoint

```
GET /api/aetherpay/status/:orderId
```

**Purpose:** Poll transaction status (optional, use webhooks for real-time)

**Returns:** Transaction status and details

---

## Examples

### Complete Payment Flow

#### Step 1: Generate Transaction Key

```typescript
import crypto from 'crypto';

const publicKey = 'd6mPeXUDSvLz9Wlvi1';
const privateKey = 'Mbofzuuaravpi149K1hqNhlvS5QeDhDR4uMdDBO25acw7D4p2Vonap2Ini';
const nonce = Math.floor(Date.now() / 1000).toString();

const rawKey = publicKey + nonce + privateKey;
const transactionKey = crypto
    .createHash('sha256')
    .update(rawKey)
    .digest('base64');

console.log('Transaction Key:', transactionKey);
```

#### Step 2: Create Payment Request

```typescript
const paymentRequest = {
  transaction: {
    auth: {
      public_key: publicKey,
      transaction_key: transactionKey,
      nonce: nonce
    },
    amount: '99.99',
    currency: 'USD',
    merchant_reference_id: 'ORDER_12345',
    customer: {
      first_name: 'John',
      last_name: 'Doe',
      phone: '+12125551234',
      email: 'john@example.com',
      address: '123 Main Street',
      country: 'US',
      state: 'NY',
      city: 'New York',
      postal_code: '10001',
      ip: '192.0.2.1'
    },
    redirect_url: 'https://merchant.com/success',
    notification_url: 'https://api.merchant.com/webhook/digicash',
    return_url: '-'
  }
};
```

#### Step 3: Send to DigiCash (via AetherPay)

```typescript
const response = await fetch('https://api.yourdomain.com/api/aetherpay/payment', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(paymentRequest)
});

const result = await response.json();
const redirectUrl = result.payment.checkout_url;
```

#### Step 4: Redirect Customer

```typescript
// In your server or frontend
window.location.href = redirectUrl;
// → Redirects to DigiCash hosted payment page
```

#### Step 5: Receive Webhook Notification

```typescript
// POST /api/aetherpay/webhook
app.post('/api/aetherpay/webhook', (req, res) => {
  const { transaction } = req.body;
  
  // Verify signature
  const isValid = verifySignature(
    transaction,
    transaction.sign,
    'your_private_key'
  );
  
  if (!isValid) {
    console.error('Invalid signature');
    return res.status(400).json({ error: 'Invalid signature' });
  }
  
  // Process transaction
  console.log('Payment Status:', transaction.status.code);
  console.log('Amount:', transaction.amount);
  console.log('Authorization Code:', transaction.authorization_code);
  
  // Update your database
  if (transaction.status.code === '200') {
    console.log('✅ Payment Approved!');
  } else {
    console.log('❌ Payment ' + transaction.status.text);
  }
  
  // Always return 200 OK
  res.status(200).json({ status: 'received' });
});
```

---

## Support & Resources

- **DigiCash Dashboard:** https://merchant.digicash.cloud
- **API Base URL:** https://gateway.digicash.cloud
- **Webhook Format:** JSON
- **Signature Algorithm:** HMAC-SHA256 with Base64 encoding
- **Response Format:** JSON

---

## Changelog

### v1.0 (2026-05-28)
- Initial DigiCash integration wrapped as AetherPay
- Full payment flow documentation
- Webhook signature verification
- Test card support
- Status and error code reference
