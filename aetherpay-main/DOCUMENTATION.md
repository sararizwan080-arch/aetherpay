# Aetherpay Local Test Gateway and Integration

## Overview
This backend provides a local Aetherpay test gateway that mimics the public Aetherpay payment endpoint and forwards transaction requests to the Digicash gateway.

## Local Aetherpay Test Gateway
Use the local gateway endpoint:
- `http://localhost:3001/api/transaction/apm`

To test using an Aetherpay-style URL, add a local hosts entry:
- `127.0.0.1 aetherpay.co`

Then call:
- `http://aetherpay.co:3001/api/transaction/apm`

> Note: for local development, the server uses HTTP on port `3001`. If you need HTTPS for `aetherpay.co`, create a local certificate and proxy accordingly.

## Transaction Key Build
Build the transaction key using:
- `transaction_key = BASE64_ENCODE( SHA256( public_key + nonce + private_key ) )`

Where:
- `public_key` is your merchant public key
- `private_key` is your merchant private key
- `nonce` is the current Unix timestamp in seconds

## Payload Structure
Send a `POST` request to the Aetherpay endpoint with JSON payload:

```json
{
  "transaction": {
    "auth": {
      "public_key": "<public_key>",
      "nonce": "<unix_timestamp>",
      "transaction_key": "<base64_sha256_signature>"
    },
    "amount": "10.00",
    "currency": "USD",
    "merchant_reference_id": "151511",
    "customer": {
      "first_name": "John",
      "last_name": "Doe",
      "phone": "1234567890",
      "email": "john@example.com",
      "address": "123 Main St",
      "country": "US",
      "state": "CA",
      "city": "San Francisco",
      "postal_code": "94107",
      "ip": "127.0.0.1"
    },
    "redirect_url": "https://yourapp.example.com/return",
    "notification_url": "https://yourapp.example.com/notify",
    "return_url": "-"
  }
}
```

### Field details
- `transaction.auth.public_key` — merchant public key
- `transaction.auth.nonce` — Unix timestamp in seconds
- `transaction.auth.transaction_key` — signature from `public_key + nonce + private_key`
- `transaction.amount` — decimal string with `.` separator
- `transaction.currency` — ISO 4217 code
- `transaction.merchant_reference_id` — merchant order / transaction reference
- `transaction.customer.first_name` — customer first name
- `transaction.customer.last_name` — customer last name
- `transaction.customer.phone` — customer phone number
- `transaction.customer.email` — customer email
- `transaction.customer.address` — customer address
- `transaction.customer.country` — ISO 3166-1 alpha-2 country code
- `transaction.customer.state` — customer state
- `transaction.customer.city` — customer city
- `transaction.customer.postal_code` — customer zip code
- `transaction.customer.ip` — customer IP address
- `transaction.redirect_url` — customer redirect URL after payment
- `transaction.notification_url` — Digicash webhook callback URL
- `transaction.return_url` — send `"-"` when unused

## Example Response
```json
{
  "transaction": {
    "uid": "5A743B9C",
    "merchant_reference_id": "151511",
    "currency": "USD",
    "authorization_code": "9e233435-73c3-4108-a4e2-ed9412368c0a",
    "status": {
      "code": "800",
      "text": "Redirect"
    },
    "amount": "10.00",
    "redirect_url": "https://gateway.digicash.cloud/api/transaction/apm/redirect/5A743B9C",
    "descriptor": "",
    "timestamp": "2023-01-15T16:31:08+00:00",
    "error": {
      "code": "-",
      "message": "-"
    },
    "sign": "2l5rViNNSkicIC4/zXK2L+hljGBhRL+2bweMvX+5R8s="
  }
}
```

## Response Fields
- `transaction.uid` — transaction identifier
- `transaction.merchant_reference_id` — merchant order reference
- `transaction.amount` — transaction amount
- `transaction.currency` — currency code
- `transaction.authorization_code` — bank authorization code
- `transaction.status.code` — Digicash status code
- `transaction.status.text` — status text
- `transaction.redirect_url` — redirect URL for customers
- `transaction.descriptor` — display text for statement
- `transaction.timestamp` — UTC timestamp
- `transaction.error.code` — Digicash error code
- `transaction.error.message` — Digicash error message
- `transaction.sign` — transaction signature

## Notification Payload
Digicash posts a notification JSON payload with the same `transaction` structure. Example:

```json
{
  "transaction": {
    "uid": "9B30E4D5",
    "merchant_reference_id": "151511",
    "currency": "USD",
    "authorization_code": "111111",
    "status": {
      "code": "200",
      "text": "Approved"
    },
    "amount": "10.00",
    "descriptor": "descriptor",
    "timestamp": "2023-01-15T23:49:23-06:00",
    "correlation_id": "63f9a16347d45",
    "error": {
      "code": "000",
      "message": "Approve transaction"
    },
    "sign": "k+6yg0GwCSWc2yFzRPx89DoFS6k26p+VyeqFnZjLl3U="
  }
}
```

## Transaction Status Codes
- `001` Processing
- `002` Holded
- `100` Stopped
- `200` Approved
- `300` Declined
- `301` Canceled
- `400` Timeout
- `500` Failed
- `600` On Review
- `700` Abandoned
- `800` Redirect
- `900` In Progress
- `999` UNKNOWN

## Transaction Error Codes
- `000` Approved transaction
- `001` In Progress
- `012` Transaction Canceled
- `101` Blacklist
- `107` Reached amount allowed
- `108` Reached amount allowed
- `109` Reached attempt limits
- `110` Reached amount allowed
- `111` Reached merchant amount allowed
- `112` Country not allowed
- `301` Processing Error
- `302` Currency not supported
- `303` Purchase not supported
- `304` Declined by the issuer
- `305` Insufficient Funds
- `306` Issuer not available
- `307` Incorrect number
- `308` Authentication required
- `309` Incorrect address
- `310` Incorrect zip
- `311` Incorrect CVV
- `312` Invalid amount
- `313` Could not authorize transaction
- `314` Stolen or Lost card
- `315` Declined - Do Not Honour
- `316` Invalid Card Number
- `317` No such issuer
- `318` 3DS requested by the issuer
- `319` 3DS - Failed
- `320` 3DS - Authentication Failed
- `321` 3DS - Card not enrolled
- `322` Restricted Card
- `500` Failed
- `501` Parameter error
- `600` Withdrawal failed
- `701` Potential Fraud
- `800` Redirect

## Test Card Status Values
- `4242424242424242` Approved
- `4242424242424343` Declined
- `4311111111111111` On Review
- `4211111111111111` Redirect
- `9999999999999999` Failed

## Local Test Instructions
1. Start the local backend test server:
   - `node run_test_server.js`
2. Open the browser gateway page:
   - `http://localhost:3001/test-gateway`
3. To use `aetherpay.co` locally, add this hosts entry:
   - `127.0.0.1 aetherpay.co`
4. Open the test gateway via the local Aetherpay host:
   - `http://aetherpay.co:3001/test-gateway`
5. Enter card and transaction details on the form and press `Send Transaction`.
6. The page will display the request payload, response, and recent backend logs.

## Live Production Masking
For production, set the gateway to masked mode:
- `NODE_ENV=production`
- `LIVE_MODE=true`
- `PSP_PUBLIC_KEY=<merchant_public_key>`
- `PSP_PRIVATE_KEY=<merchant_private_key>`
- `DIGICASH_GATEWAY_URL=https://gateway.digicash.cloud/api/transaction/apm`
- `PSP_GATEWAY_URL=https://aetherpay.co/api/transaction/apm`

In live mode:
- merchants only communicate with the masked endpoint (`/api/transaction/apm`)
- Digicash is hidden behind the backend proxy
- browser testing pages and `/logs` are disabled
- the backend forwards the merchant payload to Digicash and returns the upstream response

## Notes
- The local gateway page is available at `/test-gateway` and is only intended for non-production testing.
- The raw transaction endpoint still accepts `POST` at `/api/transaction/apm`.
- Logs are viewable from the browser page and via `GET /logs` in local mode only.
- The local gateway forwards transaction requests to the Digicash backend URL.
- The test server logs request data to `./logs/transactions.log`.
