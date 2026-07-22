<?php
/**
 * AetherPay Payment Gateway Class
 *
 * @package AetherPay_WooCommerce
 */

if (!defined('ABSPATH')) {
    exit;
}

/**
 * WC_Gateway_AetherPay class
 *
 * @extends WC_Payment_Gateway
 */
class WC_Gateway_AetherPay extends WC_Payment_Gateway {

    /**
     * API endpoint
     */
    protected $api_endpoint;

    /**
     * Constructor
     */
    public function __construct() {
        $this->id                 = 'aetherpay';
        $this->icon               = AETHERPAY_PLUGIN_URL . 'assets/images/aetherpay-logo.svg';
        $this->has_fields         = true;
        $this->method_title       = __('AetherPay', 'aetherpay-woocommerce');
        $this->method_description = __('Accept payments with intelligent routing for higher success rates.', 'aetherpay-woocommerce');
        $this->supports           = array(
            'products',
            'refunds',
            'tokenization',
            'subscriptions',
            'subscription_cancellation',
            'subscription_suspension',
            'subscription_reactivation',
        );

        // Load settings
        $this->init_form_fields();
        $this->init_settings();

        $this->title           = $this->get_option('title');
        $this->description     = $this->get_option('description');
        $this->enabled         = $this->get_option('enabled');
        $this->testmode        = 'yes' === $this->get_option('testmode');
        $this->api_key         = $this->testmode ? $this->get_option('test_api_key') : $this->get_option('live_api_key');
        $this->webhook_secret  = $this->get_option('webhook_secret');
        $this->api_endpoint    = $this->testmode ? 'https://api.sandbox.aetherpay.io' : 'https://api.aetherpay.io';

        // Hooks
        add_action('woocommerce_update_options_payment_gateways_' . $this->id, array($this, 'process_admin_options'));
        add_action('woocommerce_receipt_' . $this->id, array($this, 'receipt_page'));
    }

    /**
     * Initialize form fields
     */
    public function init_form_fields() {
        $this->form_fields = array(
            'enabled' => array(
                'title'   => __('Enable/Disable', 'aetherpay-woocommerce'),
                'type'    => 'checkbox',
                'label'   => __('Enable AetherPay Payment Gateway', 'aetherpay-woocommerce'),
                'default' => 'no',
            ),
            'title' => array(
                'title'       => __('Title', 'aetherpay-woocommerce'),
                'type'        => 'text',
                'description' => __('Payment method title shown at checkout.', 'aetherpay-woocommerce'),
                'default'     => __('Credit Card', 'aetherpay-woocommerce'),
                'desc_tip'    => true,
            ),
            'description' => array(
                'title'       => __('Description', 'aetherpay-woocommerce'),
                'type'        => 'textarea',
                'description' => __('Payment method description shown at checkout.', 'aetherpay-woocommerce'),
                'default'     => __('Pay securely with your credit card.', 'aetherpay-woocommerce'),
                'desc_tip'    => true,
            ),
            'testmode' => array(
                'title'       => __('Test Mode', 'aetherpay-woocommerce'),
                'type'        => 'checkbox',
                'label'       => __('Enable test mode', 'aetherpay-woocommerce'),
                'description' => __('Use sandbox API for testing.', 'aetherpay-woocommerce'),
                'default'     => 'yes',
                'desc_tip'    => true,
            ),
            'test_api_key' => array(
                'title'       => __('Test API Key', 'aetherpay-woocommerce'),
                'type'        => 'password',
                'description' => __('Your AetherPay test API key.', 'aetherpay-woocommerce'),
                'desc_tip'    => true,
            ),
            'live_api_key' => array(
                'title'       => __('Live API Key', 'aetherpay-woocommerce'),
                'type'        => 'password',
                'description' => __('Your AetherPay live API key.', 'aetherpay-woocommerce'),
                'desc_tip'    => true,
            ),
            'webhook_secret' => array(
                'title'       => __('Webhook Secret', 'aetherpay-woocommerce'),
                'type'        => 'password',
                'description' => sprintf(
                    __('Webhook URL: %s', 'aetherpay-woocommerce'),
                    '<code>' . home_url('/wc-api/aetherpay_webhook/') . '</code>'
                ),
            ),
        );
    }

    /**
     * Output payment fields
     */
    public function payment_fields() {
        if ($this->description) {
            echo wpautop(wptexturize($this->description));
        }

        ?>
        <div id="aetherpay-card-element">
            <!-- AetherPay Checkout SDK will inject card form here -->
            <div id="aetherpay-card-container"></div>
            <input type="hidden" name="aetherpay_payment_token" id="aetherpay_payment_token" />
        </div>
        <script>
            document.addEventListener('DOMContentLoaded', function() {
                if (window.AetherPay) {
                    // Initialize card element
                    console.log('AetherPay SDK ready');
                }
            });
        </script>
        <?php
    }

    /**
     * Process payment
     */
    public function process_payment($order_id) {
        $order = wc_get_order($order_id);

        try {
            $response = $this->create_payment($order);

            if (isset($response['error'])) {
                throw new Exception($response['error']['message']);
            }

            if ($response['status'] === 'success' || $response['status'] === 'captured') {
                $order->payment_complete($response['transactionId']);
                $order->add_order_note(
                    sprintf(__('AetherPay payment successful (Transaction ID: %s)', 'aetherpay-woocommerce'), $response['transactionId'])
                );

                WC()->cart->empty_cart();

                return array(
                    'result'   => 'success',
                    'redirect' => $this->get_return_url($order),
                );
            }

            if ($response['status'] === 'requires_action' && isset($response['redirectUrl'])) {
                return array(
                    'result'   => 'success',
                    'redirect' => $response['redirectUrl'],
                );
            }

            throw new Exception(__('Payment failed. Please try again.', 'aetherpay-woocommerce'));

        } catch (Exception $e) {
            wc_add_notice($e->getMessage(), 'error');
            return array('result' => 'failure');
        }
    }

    /**
     * Create payment via API
     */
    protected function create_payment($order) {
        $body = array(
            'amount'      => intval($order->get_total() * 100),
            'currency'    => $order->get_currency(),
            'orderId'     => $order->get_id(),
            'description' => sprintf(__('Order #%s', 'aetherpay-woocommerce'), $order->get_order_number()),
            'customer'    => array(
                'email'     => $order->get_billing_email(),
                'firstName' => $order->get_billing_first_name(),
                'lastName'  => $order->get_billing_last_name(),
                'phone'     => $order->get_billing_phone(),
            ),
            'billing'     => array(
                'address1' => $order->get_billing_address_1(),
                'address2' => $order->get_billing_address_2(),
                'city'     => $order->get_billing_city(),
                'state'    => $order->get_billing_state(),
                'country'  => $order->get_billing_country(),
                'zip'      => $order->get_billing_postcode(),
            ),
            'metadata'    => array(
                'woocommerce_order_id' => $order->get_id(),
                'source'               => 'woocommerce',
            ),
            'returnUrl'   => $this->get_return_url($order),
            'webhookUrl'  => home_url('/wc-api/aetherpay_webhook/'),
        );

        // Add card token if provided
        if (isset($_POST['aetherpay_payment_token'])) {
            $body['paymentMethod'] = array(
                'type'  => 'token',
                'token' => sanitize_text_field($_POST['aetherpay_payment_token']),
            );
        }

        $response = wp_remote_post($this->api_endpoint . '/v1/payments', array(
            'headers' => array(
                'Authorization' => 'Bearer ' . $this->api_key,
                'Content-Type'  => 'application/json',
            ),
            'body'    => json_encode($body),
            'timeout' => 60,
        ));

        if (is_wp_error($response)) {
            throw new Exception($response->get_error_message());
        }

        return json_decode(wp_remote_retrieve_body($response), true);
    }

    /**
     * Process refund
     */
    public function process_refund($order_id, $amount = null, $reason = '') {
        $order = wc_get_order($order_id);
        $transaction_id = $order->get_transaction_id();

        if (!$transaction_id) {
            return new WP_Error('no_transaction', __('No transaction ID found.', 'aetherpay-woocommerce'));
        }

        $response = wp_remote_post($this->api_endpoint . '/v1/payments/' . $transaction_id . '/refund', array(
            'headers' => array(
                'Authorization' => 'Bearer ' . $this->api_key,
                'Content-Type'  => 'application/json',
            ),
            'body'    => json_encode(array(
                'amount' => intval($amount * 100),
                'reason' => $reason,
            )),
            'timeout' => 60,
        ));

        if (is_wp_error($response)) {
            return $response;
        }

        $result = json_decode(wp_remote_retrieve_body($response), true);

        if (isset($result['error'])) {
            return new WP_Error('refund_failed', $result['error']['message']);
        }

        $order->add_order_note(
            sprintf(__('Refunded %s via AetherPay (Refund ID: %s)', 'aetherpay-woocommerce'), 
                wc_price($amount), 
                $result['refundId']
            )
        );

        return true;
    }

    /**
     * Handle webhook
     */
    public function handle_webhook($payload, $headers) {
        $signature = isset($headers['X-AetherPay-Signature']) ? $headers['X-AetherPay-Signature'] : '';
        
        // Verify signature
        $expected = hash_hmac('sha256', $payload, $this->webhook_secret);
        if (!hash_equals($expected, $signature)) {
            status_header(401);
            exit('Invalid signature');
        }

        $event = json_decode($payload, true);

        switch ($event['type']) {
            case 'payment.success':
                $this->handle_payment_success($event['data']);
                break;
            case 'payment.failed':
                $this->handle_payment_failed($event['data']);
                break;
            case 'refund.success':
                $this->handle_refund_success($event['data']);
                break;
        }

        status_header(200);
        exit('OK');
    }

    /**
     * Handle payment success webhook
     */
    protected function handle_payment_success($data) {
        $order_id = isset($data['metadata']['woocommerce_order_id']) ? $data['metadata']['woocommerce_order_id'] : null;
        if (!$order_id) return;

        $order = wc_get_order($order_id);
        if (!$order) return;

        if (!$order->is_paid()) {
            $order->payment_complete($data['transactionId']);
            $order->add_order_note(__('Payment confirmed via webhook.', 'aetherpay-woocommerce'));
        }
    }

    /**
     * Handle payment failed webhook
     */
    protected function handle_payment_failed($data) {
        $order_id = isset($data['metadata']['woocommerce_order_id']) ? $data['metadata']['woocommerce_order_id'] : null;
        if (!$order_id) return;

        $order = wc_get_order($order_id);
        if (!$order) return;

        $order->update_status('failed', __('Payment failed: ', 'aetherpay-woocommerce') . $data['failureReason']);
    }

    /**
     * Handle refund success webhook
     */
    protected function handle_refund_success($data) {
        $order_id = isset($data['metadata']['woocommerce_order_id']) ? $data['metadata']['woocommerce_order_id'] : null;
        if (!$order_id) return;

        $order = wc_get_order($order_id);
        if (!$order) return;

        $order->add_order_note(
            sprintf(__('Refund confirmed via webhook (Refund ID: %s)', 'aetherpay-woocommerce'), $data['refundId'])
        );
    }
}
