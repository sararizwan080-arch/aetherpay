# DigiCash Integration (Wrapped as AetherPay)

## Overview

This implementation integrates the **DigiCash** payment gateway while presenting it as **AetherPay** to merchants. This approach:

- ✅ Hides DigiCash complexity from merchants
- ✅ Presents a single unified AetherPay interface
- ✅ Allows seamless backend switching
- ✅ Maintains all DigiCash functionality with AetherPay branding

## Architecture

```
┌─────────────┐
│  Merchant   │
│  Frontend   │
└──────┬──────┘
       │ (AetherPay API)
       ▼
┌──────────────────────────────────┐
│  AetherPay Routes                │
│  (/api/aetherpay/payment)        │
│  (/api/aetherpay/webhook)        │
└──────┬───────────────────────────┘
       │ (Internal)
       ▼
┌──────────────────────────────────┐
│  DigiCash Service                │
│  (createPayment, parseWebhook)   │
└──────┬───────────────────────────┘
       │ (HTTPS)
       ▼
┌──────────────────────────────────┐
│  DigiCash Gateway                │
│  https://gateway.digicash.cloud  │
└──────────────────────────────────┘
```

## Configuration

### Environment Variables

Configure DigiCash credentials in `.env`:

```bash
# DigiCash Payment Gateway
DIGICASH_API_URL="https://gateway.digicash.cloud/api/transaction/apm"
DIGICASH_PUBLIC_KEY="your_digicash_public_key"
DIGICASH_PRIVATE_KEY="your_digicash_private_key"

# Backend URLs
BACKEND_URL="https://api.yourdomain.com"
```

## API Endpoints

### 1. Create Payment

**Endpoint:** `POST /api/aetherpay/payment`

**Request:**
```json
{
  "order_id": "ORDER_123",
  "merchant_reference": "REF_001",
  "amount": "99.99",
  "currency": "USD",
  "customer": {
    "first_name": "John",
    "last_name": "Doe",
    "email": "john@example.com",
    "phone": "+1234567890",
    "address": "123 Main St",
    "country": "US",
    "state": "CA",
    "city": "San Francisco",
    "postal_code": "94102",
    "ip": "192.168.1.1"
  },
  "success_url": "https://merchant.com/success",
  "cancel_url": "https://merchant.com/cancel"
}
```

**Response:**
```json
{
  "success": true,
  "payment": {
    "order_id": "ORDER_123",
    "reference_id": "5A743B9C",
    "checkout_url": "https://gateway.digicash.cloud/api/transaction/apm/redirect/5A743B9C",
    "status": "800",
    "amount": "99.99",
    "currency": "USD"
  }
}
```

### 2. Webhook (Notification)

**Endpoint:** `POST /api/aetherpay/webhook`

DigiCash sends payment status notifications to this endpoint.

**Payload:**
```json
{
  "transaction": {
    "uid": "5A743B9C",
    "merchant_reference_id": "ORDER_123",
    "amount": "99.99",
    "currency": "USD",
    "authorization_code": "AUTH_CODE",
    "status": {
      "code": "200",
      "text": "Approved"
    },
    "timestamp": "2026-05-28T12:00:00Z",
    "correlation_id": "CORR_123",
    "error": {
      "code": "000",
      "message": "Success"
    },
    "sign": "signature_hash"
  }
}
```

## Implementation Details

### Transaction Key Generation

DigiCash requires transaction keys computed as:

```
BASE64(SHA256(public_key + nonce + private_key))
```

This is handled in `digiCashService.buildTransactionKey()`:

```typescript
private buildTransactionKey(publicKey: string, nonce: string, privateKey: string): string {
    const rawKey = publicKey + nonce + privateKey;
    return crypto
        .createHash('sha256')
        .update(rawKey)
        .digest('base64');
}
```

### Webhook Signature Verification

Webhook signatures are verified using HMAC-SHA256:

```typescript
const computedSign = crypto
    .createHmac('sha256', DIGICASH_PRIVATE_KEY)
    .update(transactionJson)
    .digest('base64');

return computedSign === providedSign;
```

## Test Cards

Use these DigiCash test card numbers:

| Card Number | Result |
|---|---|
| `4242424242424242` | Approved |
| `4242424242424343` | Declined |
| `4311111111111111` | On Review |
| `4211111111111111` | Redirect |
| `9999999999999999` | Failed |

All test cards use:
- Expiry: Any future date
- CVV: Any 3 digits
- Name: Any name

## DigiCash Status Codes

| Code | Status |
|---|---|
| 001 | Processing |
| 002 | Holded |
| 100 | Stopped |
| 200 | Approved |
| 300 | Declined |
| 301 | Canceled |
| 400 | Timeout |
| 500 | Failed |
| 600 | On Review |
| 700 | Abandoned |
| 800 | Redirect |
| 900 | In Progress |
| 999 | Unknown |

## Error Codes

Common DigiCash error codes:

| Code | Meaning |
|---|---|
| 000 | Approved/Success |
| 101 | Blacklist |
| 107-111 | Amount/Limits exceeded |
| 112 | Country not allowed |
| 301-322 | Processing/3DS errors |
| 304-311 | Card validation errors |
| 500 | Failed |
| 501 | Parameter error |
| 701 | Potential fraud |

## Files Modified

### Core Implementation
- `payment-orchestrator/backend/src/adapters/DigiCashAdapter.ts` - PSP adapter for DigiCash
- `payment-orchestrator/backend/src/services/digiCashService.ts` - Business logic
- `payment-orchestrator/backend/src/routes/aetherpay.routes.ts` - API endpoints (now using DigiCash)
- `payment-orchestrator/backend/.env` - Configuration

### Configuration
- `payment-orchestrator/backend/src/adapters/index.ts` - Added DigiCashAdapter export

## Merchants' Perspective

Merchants always interact with the AetherPay API:

```bash
# From merchant's perspective - they see only AetherPay
curl -X POST https://api.yourdomain.com/api/aetherpay/payment \
  -H "Content-Type: application/json" \
  -d '{...merchant_data...}'
```

They are completely unaware that DigiCash is the underlying processor.

## Future Enhancements

1. **Routing Logic** - Route payments to DigiCash or other PSPs based on rules
2. **Merchant Dashboard** - Show AetherPay branding with DigiCash transactions
3. **Settlement** - Map DigiCash settlements to merchant payouts
4. **Reconciliation** - Sync DigiCash transaction status with internal database
5. **Multi-PSP** - Add more adapters (Stripe, PayPal, etc.) with unified routing

## Support

For issues with:
- **DigiCash integration**: See `DigiCashAdapter.ts`
- **Payment flow**: See `digiCashService.ts`
- **API endpoints**: See `aetherpay.routes.ts`
- **Configuration**: See `.env` and environment setup
