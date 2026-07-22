# AetherPay Payment Gateway Integration Guide

> **Complete whitelabel integration of AetherPay payment gateway with the AetherPay orchestration platform.**

## Overview

This document describes the AetherPay payment gateway integration within the AetherPay platform. The gateway is fully abstracted behind AetherPay's orchestration layer, keeping gateway operations completely invisible to merchants.

### Architecture

```
Merchant Application
        ↓
AetherPay API (Merchant-Facing)
        ↓
AetherPayAdapter + AetherPayService (Internal)
        ↓
AetherPay Gateway (gateway.aetherpay.co)
        ↓
Payment Networks (Visa, Mastercard, etc.)
```

---

## 1. Configuration

### Environment Variables

Add these to your `.env` file in the backend:

```env
# AetherPay Payment Gateway Configuration
AETHERPAY_API_URL="https://gateway.aetherpay.co"
AETHERPAY_BASE_URL="https://api.aetherpay.co"
AETHERPAY_PUBLIC_KEY="d6mPeXUDSvLz9Wlvi1"
AETHERPAY_PRIVATE_KEY="Mbofzuuaravpi149K1hqNhlvS5QeDhDR4uMdDBO25acw7D4p2Vonap2Ini"
```

### Merchant Credentials

Merchants can use these same credentials or provide their own. In production, credentials should be:
1. Stored encrypted in the database
2. Retrieved from PSP connection settings
3. Never exposed to client-side code

---

## 2. API Endpoints

### Create Payment Session

**Endpoint**: `POST /api/aetherpay/payment`

**Request**:
```json
{
  "order_id": "ORD_12345",
  "merchant_reference": "MERCHANT_REF_001",
  "amount": "99.99",
  "currency": "USD",
  "customer": {
    "first_name": "John",
    "last_name": "Doe",
    "email": "john@example.com",
    "phone": "+1234567890",
    "address": "123 Main St",
    "country": "US",
    "state": "NY",
    "city": "New York",
    "postal_code": "10001",
    "ip": "192.168.1.1"
  },
  "success_url": "https://merchant.com/success",
  "cancel_url": "https://merchant.com/cancel",
  "public_key": "d6mPeXUDSvLz9Wlvi1",
  "private_key": "Mbofzuuaravpi149K1hqNhlvS5QeDhDR4uMdDBO25acw7D4p2Vonap2Ini"
}
```

**Response**:
```json
{
  "success": true,
  "payment": {
    "order_id": "ORD_12345",
    "reference_id": "5A743B9C",
    "checkout_url": "https://gateway.aetherpay.co/api/transaction/apm/redirect/5A743B9C",
    "status": "800",
    "amount": "99.99",
    "currency": "USD"
  }
}
```

### Payment Return Flow

After customer completes payment on AetherPay's hosted page, they are redirected to:
`https://api.aetherpay.co/api/aetherpay/return/{order_id}`

This endpoint:
1. Verifies the order exists
2. Retrieves the merchant's success/cancel URL
3. Redirects the customer back to merchant site

### Webhook Notification

**Endpoint**: `POST /api/aetherpay/webhook`

AetherPay gateway posts final payment results to this endpoint:

```json
{
  "transaction": {
    "uid": "5A743B9C",
    "merchant_reference_id": "ORD_12345",
    "currency": "USD",
    "authorization_code": "9e233435-73c3-4108-a4e2-ed9412368c0a",
    "status": {
      "code": "200",
      "text": "Approved"
    },
    "amount": "99.99",
    "descriptor": "AetherPay Purchase",
    "timestamp": "2025-01-15T16:31:08+00:00",
    "correlation_id": "63f9a16347d45",
    "error": {
      "code": "000",
      "message": "Approve transaction"
    },
    "sign": "2l5rViNNSkicIC4/zXK2L+hljGBhRL+2bweMvX+5R8s="
  }
}
```

---

## 3. Transaction Key Building

AetherPay uses HMAC-SHA256 for transaction signing:

```
transaction_key = BASE64( SHA256( public_key + nonce + private_key ) )
```

**Example (Node.js)**:
```typescript
import crypto from 'crypto';

function buildTransactionKey(publicKey: string, nonce: string, privateKey: string): string {
    const rawKey = publicKey + nonce + privateKey;
    return crypto
        .createHash('sha256')
        .update(rawKey)
        .digest('base64');
}

// Usage
const nonce = Math.floor(Date.now() / 1000).toString();
const key = buildTransactionKey(
    'your_public_key',
    nonce,
    'your_private_key'
);
```

---

## 4. Status Codes

### Payment Status Codes

| Code | Status | Description |
|------|--------|-------------|
| 001 | Processing | Transaction is being processed |
| 002 | Held | Transaction on hold |
| 100 | Stopped | Transaction stopped |
| 200 | Approved | Payment successful ✓ |
| 300 | Declined | Payment declined |
| 301 | Canceled | Merchant canceled |
| 400 | Timeout | Request timeout |
| 500 | Failed | Payment failed |
| 600 | On Review | Under review |
| 700 | Abandoned | Customer abandoned |
| 800 | Redirect | Redirect to payment page |
| 900 | In Progress | In progress |
| 999 | Unknown | Unknown status |

### Error Codes

| Code | Description |
|------|-------------|
| 000 | Approved transaction |
| 001 | In progress |
| 012 | Transaction canceled |
| 101 | Blacklist |
| 200+ | Various decline reasons |
| 500 | Failed |
| 701 | Potential fraud |

---

## 5. Test Cards

Use these card numbers in the sandbox environment:

| Card Number | Status | Error Code |
|-------------|--------|-----------|
| 4242424242424242 | Approved | 000 |
| 4242424242424343 | Declined | 304 |
| 4311111111111111 | On Review | 600 |
| 4211111111111111 | Redirect | 800 |
| 9999999999999999 | Failed | 500 |

---

## 6. Security Considerations

### 1. Signature Verification
Always verify webhook signatures before processing:

```typescript
function verifyWebhookSignature(
    payload: any,
    providedSignature: string,
    privateKey: string
): boolean {
    const txnJson = JSON.stringify({
        uid: payload.transaction.uid,
        merchant_reference_id: payload.transaction.merchant_reference_id,
        amount: payload.transaction.amount,
        currency: payload.transaction.currency,
        // ... other fields
    });

    const computed = crypto
        .createHmac('sha256', privateKey)
        .update(txnJson)
        .digest('base64');

    return computed === providedSignature;
}
```

### 2. Idempotency
Always include an idempotency key to prevent duplicate charges:

```typescript
const idempotencyKey = `${orderId}-${timestamp}`;
// Store and check before processing
```

### 3. PCI Compliance
- Never log full card numbers
- Always use HTTPS for all communication
- Store payment method tokens instead of raw card data
- Encrypt sensitive data at rest

---

## 7. Error Handling

### Common Error Scenarios

**Authentication Error (code 002)**:
```
Invalid credentials provided. Check AETHERPAY_PUBLIC_KEY and AETHERPAY_PRIVATE_KEY
```

**Missing Checkout URL**:
```
AetherPay did not return a checkout URL. Verify merchant credentials and test cards.
```

**Webhook Signature Mismatch**:
```
Invalid webhook signature. Verify AETHERPAY_PRIVATE_KEY matches gateway settings.
```

### Retry Strategy
- Webhook retries: Let AetherPay handle retries
- Payment failures: Use exponential backoff for 5xx errors
- Rate limits: Implement rate limiting on merchant endpoints

---

## 8. Merchant Integration Flow

### Step 1: Create Payment Session
```
Merchant → AetherPay API → Create Payment → Get checkout_url
```

### Step 2: Redirect Customer
```
Customer → checkout_url (AetherPay hosted page)
```

### Step 3: Customer Completes Payment
```
Customer → Payment → AetherPay processes → Redirects to success_url
```

### Step 4: Webhook Notification
```
AetherPay → POST /api/aetherpay/webhook → Process result
```

### Step 5: Merchant Confirms Order
```
Merchant queries Order Status → Final confirmation
```

---

## 9. Production Deployment

### Pre-Launch Checklist

- [ ] Environment variables set in Railway/Cloud provider
- [ ] Database backed up
- [ ] Error logging configured (Sentry/DataDog)
- [ ] Monitoring enabled
- [ ] Rate limiting configured
- [ ] Webhook retry logic verified
- [ ] Test payment executed
- [ ] Signature verification tested
- [ ] SSL/HTTPS enforced
- [ ] CORS properly configured

### Monitoring

Monitor these metrics:
1. **Payment Success Rate**: Target >95%
2. **Response Time**: Target <2s
3. **Webhook Latency**: Target <500ms
4. **Error Rate**: Target <1%

---

## 10. Support & Resources

- **API Documentation**: See routes in `src/routes/aetherpay.routes.ts`
- **Service Logic**: See `src/services/aetherPayService.ts`
- **Adapter Implementation**: See `src/adapters/AetherPayAdapter.ts`
- **Test File**: See examples in `scratch/` directory

---

## Version History

- **v1.0** (2025-01-27): Initial AetherPay payment gateway integration
- **v1.1** (2025-02-XX): Add support for subscriptions and recurring payments

---

**Last Updated**: 2025-01-27  
**Maintained By**: AetherPay Platform Team
