# AetherPay Payment Gateway - API Reference

**Version:** 1.0  
**Last Updated:** May 28, 2026

Welcome to AetherPay - A fully responsive, merchant-friendly payment gateway. Process payments securely with our modern API.

---

## API Overview

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/aetherpay/payment` | POST | Create payment session & get checkout URL |
| `/api/aetherpay/webhook` | POST | Receive payment notifications |
| `/api/aetherpay/transaction/{uid}` | GET | Query transaction status |
| `/api/aetherpay/refund` | POST | Initiate refund |

**Base URL:** `https://api.aetherpay.co`

**Protocol:** REST with JSON payloads  
**Authentication:** HMAC-SHA256 transaction key  
**Response Format:** JSON

---

## Getting Started

### 1. Register & Get Credentials

1. Sign up at [merchant.aetherpay.co](https://merchant.aetherpay.co)
2. Navigate to **Settings → API Keys**
3. Copy your **Public Key** and **Private Key**

Store these securely:
```env
AETHERPAY_PUBLIC_KEY=d6mPeXUDSvLz9Wlvi1
AETHERPAY_PRIVATE_KEY=Mbofzuuaravpi149K1hqNhlvS5QeDhDR4uMdDBO25acw7D4p2Vonap2Ini
```

**⚠️ Never commit private keys to version control**

### 2. Generate Transaction Key

All API requests require authentication via a transaction key:

```
transaction_key = BASE64_ENCODE(SHA256(public_key + nonce + private_key))
```

**Parameters:**
- `public_key` - Your merchant public key
- `nonce` - Unix timestamp in seconds
- `private_key` - Your merchant private key

**Example:**
```javascript
const crypto = require('crypto');

function generateTransactionKey(publicKey, privateKey) {
  const nonce = Math.floor(Date.now() / 1000).toString();
  const combined = publicKey + nonce + privateKey;
  const hash = crypto.createHash('sha256').update(combined).digest();
  const key = hash.toString('base64');
  return { key, nonce };
}

const { key, nonce } = generateTransactionKey(publicKey, privateKey);
console.log(`transaction_key: ${key}`);
console.log(`nonce: ${nonce}`);
```

---

## API Endpoints

### 1. Create Payment Session

**Request:**
```http
POST https://api.aetherpay.co/api/aetherpay/payment
Content-Type: application/json
```

**Body:**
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

**Response:**
```json
{
  "success": true,
  "transaction": {
    "uid": "5A743B9C",
    "merchant_reference_id": "ORD_12345",
    "currency": "USD",
    "status": {
      "code": "800",
      "text": "Redirect"
    },
    "amount": "10.00",
    "redirect_url": "https://checkout.aetherpay.co/5A743B9C",
    "authorization_code": "9e233435-73c3-4108-a4e2-ed9412368c0a",
    "timestamp": "2026-05-28T16:31:08+00:00",
    "error": {
      "code": "-",
      "message": "-"
    },
    "sign": "2l5rViNNSkicIC4/zXK2L+hljGBhRL+2bweMvX+5R8s="
  }
}
```

**Response Fields:**
- `uid` - Unique transaction ID from AetherPay
- `redirect_url` - **Redirect customer here to complete payment**
- `status.code` - Current transaction status
- `sign` - Signature for verification
- `timestamp` - RFC3339 timestamp

**Next Step:** Redirect customer to `redirect_url`

```javascript
window.location.href = response.transaction.redirect_url;
```

---

### 2. Query Transaction Status

Get current status of any transaction:

**Request:**
```http
GET https://api.aetherpay.co/api/aetherpay/transaction/5A743B9C?public_key=YOUR_PUBLIC_KEY&transaction_key=BASE64_KEY&nonce=TIMESTAMP
```

**Response:**
```json
{
  "success": true,
  "transaction": {
    "uid": "5A743B9C",
    "merchant_reference_id": "ORD_12345",
    "status": {
      "code": "200",
      "text": "Approved"
    },
    "amount": "10.00",
    "currency": "USD",
    "authorization_code": "111111",
    "timestamp": "2026-05-28T23:49:23-06:00",
    "sign": "k+6yg0GwCSWc2yFzRPx89DoFS6k26p+VyeqFnZjLl3U="
  }
}
```

---

### 3. Initiate Refund

**Request:**
```http
POST https://api.aetherpay.co/api/aetherpay/refund
Content-Type: application/json
```

**Body:**
```json
{
  "transaction": {
    "auth": {
      "public_key": "d6mPeXUDSvLz9Wlvi1",
      "transaction_key": "BASE64_KEY",
      "nonce": "1779940198"
    },
    "uid": "5A743B9C",
    "amount": "10.00",
    "reason": "Customer requested refund"
  }
}
```

**Response:**
```json
{
  "success": true,
  "refund": {
    "refund_id": "REF_5A743B9C_001",
    "transaction_uid": "5A743B9C",
    "amount": "10.00",
    "currency": "USD",
    "status": "processing",
    "timestamp": "2026-05-28T17:00:00+00:00"
  }
}
```

---

### 4. Receive Webhook Notification

After payment completion, AetherPay POSTs to your `notification_url`:

**Webhook Request:**
```http
POST https://yourstore.com/api/webhooks/aetherpay
Content-Type: application/json
```

**Body:**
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

**⚠️ CRITICAL:** Always verify the signature:

```javascript
const crypto = require('crypto');

function verifyWebhook(payload, privateKey) {
  const transaction = {
    uid: payload.transaction.uid,
    merchant_reference_id: payload.transaction.merchant_reference_id,
    amount: payload.transaction.amount,
    currency: payload.transaction.currency,
    authorization_code: payload.transaction.authorization_code,
    status: payload.transaction.status,
    descriptor: payload.transaction.descriptor,
    timestamp: payload.transaction.timestamp,
    correlation_id: payload.transaction.correlation_id,
    error: payload.transaction.error
  };
  
  const jsonStr = JSON.stringify(transaction);
  const computed = crypto
    .createHmac('sha256', privateKey)
    .update(jsonStr)
    .digest('base64');
  
  if (computed !== payload.transaction.sign) {
    throw new Error('Invalid webhook signature');
  }
  
  return true;
}
```

**Webhook Response (your endpoint):**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "success": true,
  "message": "Webhook received and processed"
}
```

Always return **HTTP 200** to acknowledge receipt. AetherPay will retry failed webhooks.

---

## Request & Response Fields

### Request Payload Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `auth.public_key` | String | YES | Your merchant public key |
| `auth.transaction_key` | String | YES | BASE64_ENCODE(SHA256(public+nonce+private)) |
| `auth.nonce` | String | YES | Unix timestamp in seconds |
| `amount` | String | YES | Amount with decimal: "10.00" |
| `currency` | String | YES | ISO 4217: USD, EUR, MXN, CAD, GBP |
| `merchant_reference_id` | String | YES | Your internal order ID |
| `customer.first_name` | String | YES | Customer first name |
| `customer.last_name` | String | YES | Customer last name |
| `customer.email` | String | YES | Customer email |
| `customer.phone` | String | YES | Customer phone |
| `customer.address` | String | YES | Street address |
| `customer.country` | String | YES | ISO 3166-2: US, MX, BR, CA |
| `customer.state` | String | YES | State/province code |
| `customer.city` | String | YES | City name |
| `customer.postal_code` | String | YES | ZIP/postal code |
| `customer.ip` | String | YES | Customer IP address |
| `redirect_url` | String | YES | URL for customer after payment |
| `notification_url` | String | YES | Your webhook endpoint |
| `return_url` | String | YES | Must be "-" (reserved) |

### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `uid` | String | Unique AetherPay transaction ID |
| `merchant_reference_id` | String | Echo of your order ID |
| `status.code` | String | Status code (200, 300, 800, etc.) |
| `status.text` | String | Human-readable status |
| `amount` | String | Transaction amount |
| `currency` | String | Currency code |
| `authorization_code` | String | Bank authorization code |
| `redirect_url` | String | Checkout page URL |
| `descriptor` | String | Card statement descriptor |
| `timestamp` | String | RFC3339 timestamp |
| `error.code` | String | Error code (if failed) |
| `error.message` | String | Error message (if failed) |
| `sign` | String | HMAC-SHA256 signature |

---

## Payment Status Codes

| **001** | Processing | Processing in progress | Wait |
| **002** | Holded | Held for review | Wait |
| **100** | Stopped | Transaction stopped | Retry or contact support |
| **200** | ✅ Approved | **Payment successful** | **Fulfill order** |
| **300** | ❌ Declined | Payment declined | Ask customer to retry |
| **301** | Canceled | Customer canceled | Inform customer |
| **400** | Timeout | Request timed out | Retry |
| **500** | Failed | Processing error | Retry or contact support |
| **600** | On Review | Fraud review | Wait for final status |
| **700** | Abandoned | Customer left checkout | Follow up |
| **800** | ↪️ Redirect | Awaiting checkout | Customer on HPP |
| **900** | In Progress | Still processing | Wait |
| **999** | Unknown | Unknown status | Contact support |

---

## Error Codes

| Code | Message | Resolution |
|------|---------|-----------|
| 000 | Approved transaction | No error |
| 001 | In Progress | Awaiting completion |
| 012 | Transaction Canceled | Customer canceled |
| 101 | Blacklist | Customer flagged - contact support |
| 107 | Amount limit exceeded | Daily limit exceeded |
| 108 | Amount limit exceeded | Transaction limit exceeded |
| 109 | Attempt limit exceeded | Too many attempts |
| 110 | Amount limit exceeded | Merchant limit exceeded |
| 111 | Merchant amount limit | Monthly limit exceeded |
| 112 | Country not allowed | Country restriction |
| 301 | Processing Error | Internal error |
| 302 | Currency not supported | Use USD, EUR, or MXN |
| 303 | Purchase not supported | Merchant category issue |
| 304 | Declined by issuer | Bank declined |
| 305 | Insufficient Funds | Card has no funds |
| 306 | Issuer unavailable | Bank temporarily down |
| 307 | Incorrect number | Invalid card number |
| 308 | Authentication required | 3D Secure needed |
| 309 | Incorrect address | Address mismatch |
| 310 | Incorrect zip | ZIP mismatch |
| 311 | Incorrect CVV | CVV mismatch |
| 312 | Invalid amount | Amount out of range |
| 313 | Authorization failed | Could not authorize |
| 314 | Stolen/Lost card | Card reported missing |
| 315 | Do not honor | Bank declined - no retry |
| 316 | Invalid card number | Card validation failed |
| 317 | No such issuer | Issuer not found |
| 318 | 3DS required | 3D Secure authentication |
| 319 | 3DS Failed | 3DS verification failed |
| 320 | 3DS Failed | Card not enrolled |
| 321 | Card not enrolled | 3DS not available |
| 322 | Restricted Card | Card has restrictions |
| 500 | Failed | Processing failed |
| 501 | Parameter error | Invalid request parameter |
| 600 | Withdrawal failed | Refund failed |
| 701 | Potential Fraud | Fraud detected |
| 800 | Redirect | Normal checkout flow |

---

## Test Cards

| Card | Scenario | Expected Result |
|------|----------|-----------------|
| **4242424242424242** | Normal | Approved (200) |
| **4242424242424343** | Declined | Declined (300) |
| **4311111111111111** | Review | On Review (600) |
| **4211111111111111** | Redirect | Redirect (800) |
| **9999999999999999** | Failed | Failed (500) |

**Test Details:**
- Use any future expiration date (MM/YY format)
- Use any 3-digit CVV
- Works in sandbox/development environment

---

## HTTP Status Codes

| HTTP Status | Meaning | Action |
|-------------|---------|--------|
| **200** | OK | Request successful |
| **400** | Bad Request | Invalid payload - check fields |
| **401** | Unauthorized | Invalid credentials |
| **403** | Forbidden | Account/API key issue |
| **404** | Not Found | Invalid endpoint |
| **429** | Too Many Requests | Rate limit - wait and retry |
| **500** | Server Error | AetherPay issue - retry later |
| **503** | Service Unavailable | Maintenance - retry later |

---

## Error Handling & Best Practices

### Timeout Protection

Set request timeout to **minimum 5 seconds**:

```javascript
const response = await fetch('https://api.aetherpay.co/api/aetherpay/payment', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
  timeout: 5000  // 5 seconds
});
```

### Error Response Example

```json
{
  "success": false,
  "error": {
    "code": "401",
    "message": "Invalid transaction key",
    "details": "Signature verification failed"
  }
}
```

### Retry Logic

```javascript
async function createPaymentWithRetry(payload, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch('https://api.aetherpay.co/api/aetherpay/payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        timeout: 5000
      });
      
      if (response.status === 429) {
        // Rate limited - wait exponential backoff
        const wait = Math.pow(2, i) * 1000;
        await new Promise(r => setTimeout(r, wait));
        continue;
      }
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error.message);
      }
      
      return await response.json();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(r => setTimeout(r, 1000));
    }
  }
}
```

---

## Security Checklist

- [ ] Private keys stored in environment variables
- [ ] Private keys never logged or exposed
- [ ] Webhook signatures always verified
- [ ] HTTPS only for all API calls
- [ ] Request timeout configured (5+ seconds)
- [ ] Transaction keys generated fresh for each request
- [ ] Nonce is Unix timestamp in seconds (not milliseconds)
- [ ] Request payloads validated before sending
- [ ] Webhook endpoints return HTTP 200
- [ ] Database records transaction uid, not customer data
- [ ] Customer data encrypted at rest
- [ ] All errors logged appropriately
- [ ] Rate limiting implemented
- [ ] Webhook replay protection considered

---

## Integration Checklist

Before going live, verify:

- [ ] Transaction key built: `BASE64_ENCODE(SHA256(public_key + nonce + private_key))`
- [ ] Nonce is Unix seconds (not milliseconds)
- [ ] Amount formatted with decimal: "10.00"
- [ ] Currency is ISO 4217: USD, EUR, MXN, CAD, GBP
- [ ] Country code is ISO 3166-2: US, MX, BR, CA
- [ ] All customer fields populated
- [ ] `return_url` set to "-"
- [ ] `notification_url` properly configured
- [ ] Webhook signature verification implemented
- [ ] Status codes properly mapped
- [ ] Error handling implemented
- [ ] Request timeout set (5+ seconds)
- [ ] Private keys in environment variables only
- [ ] All 5 test cards tested
- [ ] Full payment flow tested end-to-end
- [ ] Webhook endpoint returns HTTP 200

---

## Support & Resources

**Having issues?** We're here to help:

- 📧 **Email Support:** support@aetherpay.co
- 💬 **Live Chat:** Available in [Merchant Dashboard](https://merchant.aetherpay.co)
- 📞 **Phone:** +1-844-AETHER-PAY
- 📖 **Documentation:** [docs.aetherpay.co](https://docs.aetherpay.co)
- 🔗 **Status Page:** [status.aetherpay.co](https://status.aetherpay.co)

**Need SDK examples?**
- Node.js / Express
- Python / Django
- PHP / Laravel
- Java / Spring
- Ruby on Rails
- Go

Request your language in support chat.

---

## SDKs & Libraries

**Official SDKs:**
- `npm install aetherpay-sdk` - Node.js
- `pip install aetherpay-sdk` - Python
- `composer require aetherpay-sdk` - PHP
- `go get github.com/aetherpay/sdk-go` - Go

**Community Libraries:**
Check [GitHub](https://github.com/aetherpay) for community-maintained libraries.

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | May 28, 2026 | Initial release |

---

## FAQ

**Q: How long does checkout take?**  
A: Typically 30-60 seconds. Timeout is set to 300 seconds (5 minutes) for network delays.

**Q: Can I save customer cards?**  
A: Contact support regarding tokenization and vaults.

**Q: What currencies do you support?**  
A: USD, EUR, MXN, CAD, GBP, and more. Check dashboard for full list.

**Q: Do you support 3D Secure?**  
A: Yes, 3D Secure is supported when required by the issuer (status code 318).

**Q: How do I handle declined payments?**  
A: Check error code in response. Common: 305 (insufficient funds), 311 (CVV mismatch), 309 (address mismatch). Customer should contact their bank.

**Q: Can I refund partial amounts?**  
A: Yes, use the refund endpoint with the desired amount.

**Q: How are webhooks retried?**  
A: Failed webhooks retry with exponential backoff: 1 min, 5 min, 10 min, 30 min, 1 hour, 3 hours, 6 hours.

**Q: Do you support subscriptions?**  
A: Not yet. Follow our roadmap or contact sales for future plans.

---

## Security

- ✅ **PCI DSS Level 1** Compliant
- ✅ **Encryption:** TLS 1.2+
- ✅ **Signatures:** HMAC-SHA256
- ✅ **Rate Limiting:** 1000 requests/minute per API key
- ✅ **DDoS Protection:** Cloudflare enterprise
- ✅ **Fraud Detection:** Machine learning powered
- ✅ **Data:** Encrypted at rest & in transit

Never expose your private key. Never log customer data. Always verify webhooks.

---

## Getting Help

1. **Check the docs first** - [docs.aetherpay.co](https://docs.aetherpay.co)
2. **Review FAQ** - Most common questions answered above
3. **Check status page** - Is AetherPay experiencing issues? [status.aetherpay.co](https://status.aetherpay.co)
4. **Search GitHub issues** - Other merchants may have same problem
5. **Contact support** - support@aetherpay.co with order ID and error details
