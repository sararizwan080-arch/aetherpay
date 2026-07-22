# AetherPay WooCommerce Plugin

Official WooCommerce payment gateway for AetherPay - intelligent payment orchestration with smart routing.

## Features

- ✅ Smart payment routing for higher success rates
- ✅ Real-time fraud prevention
- ✅ Multiple PSP failover
- ✅ Automatic retries
- ✅ WooCommerce Subscriptions support
- ✅ Refunds from admin panel
- ✅ Webhook integration

## Installation

### Via WordPress Admin

1. Download the plugin ZIP file
2. Go to **Plugins > Add New > Upload Plugin**
3. Upload the ZIP file and activate

### Manual Installation

1. Upload the `aetherpay-woocommerce` folder to `/wp-content/plugins/`
2. Activate via **Plugins** menu in WordPress

## Configuration

1. Go to **WooCommerce > Settings > Payments**
2. Click **AetherPay** to configure
3. Enter your API keys from [AetherPay Dashboard](https://dashboard.aetherpay.io)
4. Set Webhook URL in AetherPay Dashboard: `https://yoursite.com/wc-api/aetherpay_webhook/`

## API Keys

| Environment | Key Type |
|-------------|----------|
| Test Mode   | `sk_test_...` |
| Live Mode   | `sk_live_...` |

## Webhook Events

Configure these webhooks in AetherPay Dashboard:

- `payment.success` - Mark order as paid
- `payment.failed` - Mark order as failed
- `refund.success` - Confirm refund

## Requirements

- WordPress 5.8+
- WooCommerce 6.0+
- PHP 7.4+
- SSL Certificate (HTTPS)

## Support

- Documentation: https://docs.aetherpay.io/woocommerce
- Support: support@aetherpay.io
