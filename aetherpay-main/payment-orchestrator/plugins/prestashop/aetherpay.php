<?php
/**
 * AetherPay Payment Module for PrestaShop
 *
 * @author    AetherPay <support@aetherpay.io>
 * @copyright 2024 AetherPay
 * @license   MIT
 */

if (!defined('_PS_VERSION_')) {
    exit;
}

class AetherPay extends PaymentModule
{
    const API_URL = 'https://api.aetherpay.io';
    const SANDBOX_URL = 'https://api.sandbox.aetherpay.io';

    public function __construct()
    {
        $this->name = 'aetherpay';
        $this->tab = 'payments_gateways';
        $this->version = '1.0.0';
        $this->author = 'AetherPay';
        $this->need_instance = 0;
        $this->ps_versions_compliancy = ['min' => '1.7.0.0', 'max' => _PS_VERSION_];
        $this->bootstrap = true;

        parent::__construct();

        $this->displayName = $this->l('AetherPay');
        $this->description = $this->l('Accept payments with intelligent routing.');
        $this->confirmUninstall = $this->l('Are you sure you want to uninstall?');
    }

    public function install()
    {
        return parent::install()
            && $this->registerHook('paymentOptions')
            && $this->registerHook('paymentReturn')
            && $this->registerHook('displayPaymentReturn');
    }

    public function uninstall()
    {
        Configuration::deleteByName('AETHERPAY_API_KEY');
        Configuration::deleteByName('AETHERPAY_SANDBOX');
        return parent::uninstall();
    }

    public function getContent()
    {
        $output = '';

        if (Tools::isSubmit('submitAetherPayModule')) {
            $apiKey = Tools::getValue('AETHERPAY_API_KEY');
            $sandbox = Tools::getValue('AETHERPAY_SANDBOX');

            Configuration::updateValue('AETHERPAY_API_KEY', $apiKey);
            Configuration::updateValue('AETHERPAY_SANDBOX', $sandbox);

            $output .= $this->displayConfirmation($this->l('Settings saved.'));
        }

        return $output . $this->renderForm();
    }

    protected function renderForm()
    {
        $fields_form = [
            'form' => [
                'legend' => [
                    'title' => $this->l('AetherPay Settings'),
                    'icon' => 'icon-cogs',
                ],
                'input' => [
                    [
                        'type' => 'text',
                        'label' => $this->l('API Key'),
                        'name' => 'AETHERPAY_API_KEY',
                        'required' => true,
                    ],
                    [
                        'type' => 'switch',
                        'label' => $this->l('Sandbox Mode'),
                        'name' => 'AETHERPAY_SANDBOX',
                        'values' => [
                            ['id' => 'on', 'value' => 1, 'label' => $this->l('Yes')],
                            ['id' => 'off', 'value' => 0, 'label' => $this->l('No')],
                        ],
                    ],
                ],
                'submit' => [
                    'title' => $this->l('Save'),
                    'class' => 'btn btn-default pull-right',
                ],
            ],
        ];

        $helper = new HelperForm();
        $helper->submit_action = 'submitAetherPayModule';
        $helper->fields_value = [
            'AETHERPAY_API_KEY' => Configuration::get('AETHERPAY_API_KEY'),
            'AETHERPAY_SANDBOX' => Configuration::get('AETHERPAY_SANDBOX'),
        ];

        return $helper->generateForm([$fields_form]);
    }

    public function hookPaymentOptions($params)
    {
        if (!$this->active) {
            return [];
        }

        $option = new PrestaShop\PrestaShop\Core\Payment\PaymentOption();
        $option->setModuleName($this->name)
            ->setCallToActionText($this->l('Pay by Card'))
            ->setAction($this->context->link->getModuleLink($this->name, 'payment', [], true))
            ->setLogo(Media::getMediaPath(_PS_MODULE_DIR_ . $this->name . '/views/img/logo.png'));

        return [$option];
    }

    public function createPayment($cart)
    {
        $customer = new Customer($cart->id_customer);
        $address = new Address($cart->id_address_invoice);
        $country = new Country($address->id_country);

        $baseUrl = Configuration::get('AETHERPAY_SANDBOX') ? self::SANDBOX_URL : self::API_URL;
        $apiKey = Configuration::get('AETHERPAY_API_KEY');

        $data = [
            'amount' => (int) ($cart->getOrderTotal() * 100),
            'currency' => Currency::getDefaultCurrency()->iso_code,
            'orderId' => $cart->id,
            'customer' => [
                'email' => $customer->email,
                'firstName' => $customer->firstname,
                'lastName' => $customer->lastname,
            ],
            'billing' => [
                'address1' => $address->address1,
                'city' => $address->city,
                'country' => $country->iso_code,
                'zip' => $address->postcode,
            ],
            'metadata' => [
                'prestashop_cart_id' => $cart->id,
                'source' => 'prestashop',
            ],
            'returnUrl' => $this->context->link->getModuleLink($this->name, 'confirmation', [], true),
            'webhookUrl' => $this->context->link->getModuleLink($this->name, 'webhook', [], true),
        ];

        $ch = curl_init($baseUrl . '/v1/payments');
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => json_encode($data),
            CURLOPT_HTTPHEADER => [
                'Authorization: Bearer ' . $apiKey,
                'Content-Type: application/json',
            ],
        ]);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        return json_decode($response, true);
    }
}
