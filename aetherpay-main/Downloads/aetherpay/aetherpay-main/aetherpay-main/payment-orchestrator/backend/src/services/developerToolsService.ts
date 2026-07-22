/**
 * Developer Tools & Experience Service
 * 
 * Provides:
 * - API playground/sandbox
 * - Webhook testing tools
 * - API documentation generation
 * - Debug logging viewer
 * 
 * @module services/developerToolsService
 */
import prisma from '../config/db';
import { logger } from '../utils/logger';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface TestPaymentRequest {
    merchantId: string;
    amount: number;
    currency: string;
    cardScenario: 'success' | 'decline' | '3ds_challenge' | 'insufficient_funds' | 'fraud';
}

export interface TestPaymentResult {
    success: boolean;
    transactionId: string;
    status: string;
    scenario: string;
    responseTime: number;
    rawResponse: Record<string, unknown>;
}

export interface WebhookTest {
    id: string;
    merchantId: string;
    url: string;
    event: string;
    payload: Record<string, unknown>;
    response?: {
        status: number;
        body: string;
        time: number;
    };
    sentAt: Date;
}

export interface APIEndpoint {
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    path: string;
    description: string;
    parameters: ParameterDoc[];
    requestBody?: RequestBodyDoc;
    responses: ResponseDoc[];
    examples: EndpointExample[];
}

export interface ParameterDoc {
    name: string;
    in: 'path' | 'query' | 'header';
    required: boolean;
    type: string;
    description: string;
}

export interface RequestBodyDoc {
    contentType: string;
    schema: Record<string, unknown>;
    example: Record<string, unknown>;
}

export interface ResponseDoc {
    status: number;
    description: string;
    schema: Record<string, unknown>;
}

export interface EndpointExample {
    title: string;
    request: Record<string, unknown>;
    response: Record<string, unknown>;
}

// ============================================================================
// TEST CARD SCENARIOS
// ============================================================================

const TEST_SCENARIOS = {
    success: {
        cardNumber: '4242424242424242',
        status: 'COMPLETED',
        decline: false,
        declineCode: null
    },
    decline: {
        cardNumber: '4000000000000002',
        status: 'FAILED',
        decline: true,
        declineCode: 'card_declined'
    },
    '3ds_challenge': {
        cardNumber: '4000000000003220',
        status: 'REQUIRES_ACTION',
        decline: false,
        declineCode: null,
        requiresAction: true
    },
    insufficient_funds: {
        cardNumber: '4000000000009995',
        status: 'FAILED',
        decline: true,
        declineCode: 'insufficient_funds'
    },
    fraud: {
        cardNumber: '4100000000000019',
        status: 'FAILED',
        decline: true,
        declineCode: 'fraudulent'
    }
};

// ============================================================================
// DEVELOPER TOOLS SERVICE
// ============================================================================

export const developerToolsService = {
    // ========================================================================
    // API PLAYGROUND / SANDBOX
    // ========================================================================

    async simulatePayment(request: TestPaymentRequest): Promise<TestPaymentResult> {
        const startTime = Date.now();
        const scenario = TEST_SCENARIOS[request.cardScenario];

        logger.info('[DevTools] Simulating payment', {
            merchantId: request.merchantId,
            scenario: request.cardScenario
        });

        // Create test transaction
        const transaction = await prisma.transaction.create({
            data: {
                merchantId: request.merchantId,
                amount: request.amount,
                currency: request.currency,
                paymentMethod: 'TEST_CARD',
                status: scenario.status,
                // isTest: true, // Field does not exist in schema
                metadata: {
                    isTest: true,
                    testScenario: request.cardScenario,
                    testCard: scenario.cardNumber,
                    declineCode: scenario.declineCode
                }
            }
        });

        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, Math.random() * 500 + 200));

        return {
            success: !scenario.decline,
            transactionId: transaction.id,
            status: scenario.status,
            scenario: request.cardScenario,
            responseTime: Date.now() - startTime,
            rawResponse: {
                id: transaction.id,
                status: scenario.status,
                amount: request.amount,
                currency: request.currency,
                declineCode: scenario.declineCode,
                livemode: false
            }
        };
    },

    getTestCards(): Record<string, { number: string; description: string; outcome: string }> {
        return {
            success: {
                number: '4242 4242 4242 4242',
                description: 'Successful payment',
                outcome: 'Payment completes successfully'
            },
            decline: {
                number: '4000 0000 0000 0002',
                description: 'Generic decline',
                outcome: 'Card declined by issuer'
            },
            '3ds_required': {
                number: '4000 0000 0000 3220',
                description: '3DS authentication required',
                outcome: 'Requires 3DS challenge flow'
            },
            insufficient_funds: {
                number: '4000 0000 0000 9995',
                description: 'Insufficient funds',
                outcome: 'Declined - insufficient funds'
            },
            fraud: {
                number: '4100 0000 0000 0019',
                description: 'Fraud prevention decline',
                outcome: 'Blocked by fraud detection'
            },
            expired: {
                number: '4000 0000 0000 0069',
                description: 'Expired card',
                outcome: 'Card has expired'
            },
            cvc_fail: {
                number: '4000 0000 0000 0127',
                description: 'CVC check fails',
                outcome: 'Incorrect CVC entered'
            }
        };
    },

    // ========================================================================
    // WEBHOOK TESTING
    // ========================================================================

    async testWebhook(
        merchantId: string,
        url: string,
        event: string,
        customPayload?: Record<string, unknown>
    ): Promise<WebhookTest> {
        logger.info('[DevTools] Testing webhook', { merchantId, url, event });

        const payload = customPayload || this.generateTestPayload(event);
        const id = `wh_test_${Date.now()}`;

        let response;
        const startTime = Date.now();

        try {
            const res = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-AetherPay-Test': 'true',
                    'X-AetherPay-Event': event
                },
                body: JSON.stringify(payload)
            });

            const body = await res.text();
            response = {
                status: res.status,
                body: body.substring(0, 1000),
                time: Date.now() - startTime
            };
        } catch (error) {
            const err = error instanceof Error ? error : new Error(String(error));
            response = {
                status: 0,
                body: `Connection failed: ${err.message}`,
                time: Date.now() - startTime
            };
        }

        // Log the test
        await prisma.webhookTestLog.create({
            data: {
                merchantId,
                url,
                event,
                payload: JSON.stringify(payload),
                responseStatus: response.status,
                responseBody: response.body,
                responseTime: response.time
            }
        });

        return {
            id,
            merchantId,
            url,
            event,
            payload,
            response,
            sentAt: new Date()
        };
    },

    generateTestPayload(event: string): Record<string, unknown> {
        const base = {
            id: `evt_test_${Date.now()}`,
            type: event,
            created: new Date().toISOString(),
            livemode: false,
            api_version: '2026-01-01'
        };

        switch (event) {
            case 'payment.completed':
                return {
                    ...base,
                    data: {
                        id: `tx_test_${Date.now()}`,
                        status: 'COMPLETED',
                        amount: 1000,
                        currency: 'USD',
                        created: new Date().toISOString()
                    }
                };
            case 'payment.failed':
                return {
                    ...base,
                    data: {
                        id: `tx_test_${Date.now()}`,
                        status: 'FAILED',
                        amount: 1000,
                        currency: 'USD',
                        failure_code: 'card_declined',
                        failure_message: 'Your card was declined'
                    }
                };
            case 'refund.completed':
                return {
                    ...base,
                    data: {
                        id: `rf_test_${Date.now()}`,
                        status: 'COMPLETED',
                        amount: 500,
                        currency: 'USD',
                        transaction_id: `tx_test_${Date.now()}`
                    }
                };
            default:
                return {
                    ...base,
                    data: { message: 'Test webhook payload' }
                };
        }
    },

    // ========================================================================
    // API DOCUMENTATION
    // ========================================================================

    getAPIDocumentation(): APIEndpoint[] {
        return [
            {
                method: 'POST',
                path: '/api/v1/payments',
                description: 'Create a new payment',
                parameters: [
                    { name: 'Authorization', in: 'header', required: true, type: 'string', description: 'Bearer token' }
                ],
                requestBody: {
                    contentType: 'application/json',
                    schema: {
                        type: 'object',
                        properties: {
                            amount: { type: 'number', description: 'Amount in smallest currency unit' },
                            currency: { type: 'string', description: 'Three-letter ISO currency code' },
                            payment_method: { type: 'string', description: 'Payment method ID or raw card data' }
                        }
                    },
                    example: {
                        amount: 2000,
                        currency: 'USD',
                        payment_method: 'pm_1234567890'
                    }
                },
                responses: [
                    { status: 200, description: 'Payment created', schema: { type: 'object' } },
                    { status: 400, description: 'Invalid request', schema: { error: 'string' } },
                    { status: 402, description: 'Payment failed', schema: { error: 'string', code: 'string' } }
                ],
                examples: [
                    {
                        title: 'Successful payment',
                        request: { amount: 2000, currency: 'USD', payment_method: 'pm_test' },
                        response: { id: 'tx_123', status: 'COMPLETED', amount: 2000 }
                    }
                ]
            },
            {
                method: 'GET',
                path: '/api/v1/payments/:id',
                description: 'Retrieve a payment',
                parameters: [
                    { name: 'id', in: 'path', required: true, type: 'string', description: 'Payment ID' }
                ],
                responses: [
                    { status: 200, description: 'Payment details', schema: { type: 'object' } },
                    { status: 404, description: 'Payment not found', schema: { error: 'string' } }
                ],
                examples: []
            },
            {
                method: 'POST',
                path: '/api/v1/refunds',
                description: 'Create a refund',
                parameters: [],
                requestBody: {
                    contentType: 'application/json',
                    schema: {
                        type: 'object',
                        properties: {
                            payment_id: { type: 'string' },
                            amount: { type: 'number', description: 'Optional partial refund amount' },
                            reason: { type: 'string' }
                        }
                    },
                    example: { payment_id: 'tx_123', amount: 1000, reason: 'Customer request' }
                },
                responses: [
                    { status: 200, description: 'Refund created', schema: { type: 'object' } }
                ],
                examples: []
            }
        ];
    },

    generateOpenAPISpec(merchantId: string): Record<string, unknown> {
        const endpoints = this.getAPIDocumentation();

        return {
            openapi: '3.0.3',
            info: {
                title: 'AetherPay API',
                version: '1.0.0',
                description: 'Payment orchestration API'
            },
            servers: [
                { url: 'https://api.aetherpay.io', description: 'Production' },
                { url: 'https://sandbox.aetherpay.io', description: 'Sandbox' }
            ],
            paths: endpoints.reduce((acc: any, ep) => {
                const pathKey = ep.path.replace(/:(\w+)/g, '{$1}');
                acc[pathKey] = acc[pathKey] || {};
                acc[pathKey][ep.method.toLowerCase()] = {
                    summary: ep.description,
                    parameters: ep.parameters.map(p => ({
                        name: p.name,
                        in: p.in,
                        required: p.required,
                        schema: { type: p.type },
                        description: p.description
                    })),
                    requestBody: ep.requestBody ? {
                        content: {
                            [ep.requestBody.contentType]: {
                                schema: ep.requestBody.schema,
                                example: ep.requestBody.example
                            }
                        }
                    } : undefined,
                    responses: ep.responses.reduce((resAcc, r) => {
                        resAcc[r.status] = { description: r.description };
                        return resAcc;
                    }, {} as Record<number, unknown>)
                };
                return acc;
            }, {} as Record<string, unknown>),
            components: {
                securitySchemes: {
                    bearerAuth: { type: 'http', scheme: 'bearer' }
                }
            },
            security: [{ bearerAuth: [] }]
        };
    },

    // ========================================================================
    // DEBUG LOGS VIEWER
    // ========================================================================

    async getRecentLogs(
        merchantId: string,
        options: { limit?: number; level?: string; search?: string } = {}
    ) {
        const limit = options.limit || 100;

        const logs = await prisma.aPILog.findMany({
            where: {
                merchantId,
                ...(options.level && { level: options.level }),
                ...(options.search && {
                    OR: [
                        { message: { contains: options.search } },
                        { path: { contains: options.search } }
                    ]
                })
            },
            take: limit,
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                createdAt: true,
                level: true,
                method: true,
                path: true,
                statusCode: true,
                duration: true,
                message: true
            }
        });

        return logs;
    },

    async getRequestDetails(logId: string, merchantId: string) {
        const log = await prisma.aPILog.findFirst({
            where: { id: logId, merchantId }
        });

        if (!log) return null;

        return {
            ...log,
            requestHeaders: log.requestHeaders ? JSON.parse(log.requestHeaders as string) : {},
            requestBody: log.requestBody ? JSON.parse(log.requestBody as string) : {},
            responseBody: log.responseBody ? JSON.parse(log.responseBody as string) : {}
        };
    }
};

export default developerToolsService;
