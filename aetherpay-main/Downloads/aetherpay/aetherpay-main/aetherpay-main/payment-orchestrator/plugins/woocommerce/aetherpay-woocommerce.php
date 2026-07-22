<?php
/**
 * Plugin Name: AetherPay Payment Gateway
 * Plugin URI: https://aetherpay.io/plugins/woocommerce
 * Description: Accept payments via AetherPay's intelligent payment orchestration platform with smart routing and enhanced success rates.
 * Version: 1.0.0
 * Author: AetherPay
 * Author URI: https://aetherpay.io
 * License: GPL v2 or later
 * Text Domain: aetherpay-woocommerce
 * Domain Path: /languages
 * Requires at least: 5.8
 * Requires PHP: 7.4
 * WC requires at least: 6.0
 * WC tested up to: 8.0
 */

if (!defined('ABSPATH')) {
    exit; // Exit if accessed directly
}

define('AETHERPAY_VERSION', '1.0.0');
define('AETHERPAY_PLUGIN_PATH', plugin_dir_path(__FILE__));
define('AETHERPAY_PLUGIN_URL', plugin_dir_url(__FILE__));

/**
 * Initialize the AetherPay payment gateway
 */
function aetherpay_init_gateway() {
    if (!class_exists('WC_Payment_Gateway')) {
        return;
    }
    
    require_once AETHERPAY_PLUGIN_PATH . 'includes/class-wc-gateway-aetherpay.php';
    
    add_filter('woocommerce_payment_gateways', function($gateways) {
        $gateways[] = 'WC_Gateway_AetherPay';
        return $gateways;
    });
}
add_action('plugins_loaded', 'aetherpay_init_gateway', 11);

/**
 * Add settings link on plugin page
 */
function aetherpay_plugin_action_links($links) {
    $settings_link = '<a href="' . admin_url('admin.php?page=wc-settings&tab=checkout&section=aetherpay') . '">' . 
        __('Settings', 'aetherpay-woocommerce') . '</a>';
    array_unshift($links, $settings_link);
    return $links;
}
add_filter('plugin_action_links_' . plugin_basename(__FILE__), 'aetherpay_plugin_action_links');

/**
 * Declare HPOS compatibility
 */
add_action('before_woocommerce_init', function() {
    if (class_exists(\Automattic\WooCommerce\Utilities\FeaturesUtil::class)) {
        \Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility('custom_order_tables', __FILE__, true);
    }
});

/**
 * Enqueue checkout scripts
 */
function aetherpay_enqueue_scripts() {
    if (!is_checkout()) {
        return;
    }
    
    $gateway_settings = get_option('woocommerce_aetherpay_settings', array());
    $testMode = isset($gateway_settings['testmode']) && $gateway_settings['testmode'] === 'yes';
    
    wp_enqueue_script(
        'aetherpay-checkout',
        'https://js.aetherpay.io/v1/checkout.js',
        array(),
        AETHERPAY_VERSION,
        true
    );
    
    wp_enqueue_script(
        'aetherpay-wc',
        AETHERPAY_PLUGIN_URL . 'assets/js/checkout.js',
        array('jquery', 'aetherpay-checkout'),
        AETHERPAY_VERSION,
        true
    );
    
    wp_localize_script('aetherpay-wc', 'aetherpay_params', array(
        'ajax_url' => admin_url('admin-ajax.php'),
        'nonce' => wp_create_nonce('aetherpay-checkout'),
        'test_mode' => $testMode,
    ));
}
add_action('wp_enqueue_scripts', 'aetherpay_enqueue_scripts');

/**
 * Handle webhooks
 */
add_action('woocommerce_api_aetherpay_webhook', function() {
    $payload = file_get_contents('php://input');
    $headers = getallheaders();
    
    $gateway = new WC_Gateway_AetherPay();
    $gateway->handle_webhook($payload, $headers);
});
