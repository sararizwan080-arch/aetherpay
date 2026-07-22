<?php
/**
 * AetherPay Payment Gateway for Magento 2
 *
 * @category  Payment
 * @package   AetherPay_Payment
 * @author    AetherPay <support@aetherpay.io>
 * @copyright 2024 AetherPay
 * @license   MIT
 */
declare(strict_types=1);

namespace AetherPay\Payment\Gateway\Http\Client;

use Magento\Payment\Gateway\Http\ClientInterface;
use Magento\Payment\Gateway\Http\TransferInterface;
use Psr\Log\LoggerInterface;

class TransactionSale implements ClientInterface
{
    private const API_URL = 'https://api.aetherpay.io';
    private const SANDBOX_URL = 'https://api.sandbox.aetherpay.io';

    /**
     * @var LoggerInterface
     */
    private LoggerInterface $logger;

    /**
     * @var \Magento\Framework\HTTP\Client\Curl
     */
    private $curlClient;

    /**
     * @var \AetherPay\Payment\Gateway\Config\Config
     */
    private $config;

    /**
     * Constructor
     */
    public function __construct(
        LoggerInterface $logger,
        \Magento\Framework\HTTP\Client\Curl $curlClient,
        \AetherPay\Payment\Gateway\Config\Config $config
    ) {
        $this->logger = $logger;
        $this->curlClient = $curlClient;
        $this->config = $config;
    }

    /**
     * Send payment request to AetherPay API
     *
     * @param TransferInterface $transferObject
     * @return array
     */
    public function placeRequest(TransferInterface $transferObject): array
    {
        $request = $transferObject->getBody();
        $baseUrl = $this->config->isSandboxMode() ? self::SANDBOX_URL : self::API_URL;
        $apiKey = $this->config->getApiKey();

        $this->logger->debug('AetherPay Request', ['body' => $request]);

        try {
            $this->curlClient->setHeaders([
                'Authorization' => 'Bearer ' . $apiKey,
                'Content-Type' => 'application/json',
            ]);

            $this->curlClient->post(
                $baseUrl . '/v1/payments',
                json_encode($request)
            );

            $response = json_decode($this->curlClient->getBody(), true);
            $statusCode = $this->curlClient->getStatus();

            $this->logger->debug('AetherPay Response', [
                'status' => $statusCode,
                'body' => $response
            ]);

            if ($statusCode >= 400) {
                throw new \Exception($response['error']['message'] ?? 'Payment failed');
            }

            return [
                'transaction_id' => $response['transactionId'] ?? null,
                'status' => $response['status'] ?? 'failed',
                'result_code' => $statusCode < 400 ? 'SUCCESS' : 'FAILURE',
                'redirect_url' => $response['redirectUrl'] ?? null,
            ];

        } catch (\Exception $e) {
            $this->logger->error('AetherPay Error', ['message' => $e->getMessage()]);
            return [
                'result_code' => 'FAILURE',
                'error_message' => $e->getMessage(),
            ];
        }
    }
}
