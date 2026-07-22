import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

const CORRELATION_ID_HEADER = "X-Correlation-ID";
const REQUEST_ID_HEADER = "X-Request-ID";

/**
 * Request context for distributed tracing
 */
export interface RequestContext {
    correlationId: string;
    requestId: string;
    startTime: number;
    path: string;
    method: string;
}

/**
 * Global request context storage (AsyncLocalStorage equivalent for edge runtime)
 */
const requestContextMap = new Map<string, RequestContext>();

/**
 * Generate unique IDs
 */
function generateId(): string {
    return crypto.randomUUID();
}

/**
 * Get or create correlation ID from request
 */
export function getCorrelationId(request: NextRequest): string {
    return request.headers.get(CORRELATION_ID_HEADER) || generateId();
}

/**
 * Create request context
 */
export function createRequestContext(request: NextRequest): RequestContext {
    const correlationId = getCorrelationId(request);
    const requestId = generateId();

    const context: RequestContext = {
        correlationId,
        requestId,
        startTime: Date.now(),
        path: request.nextUrl.pathname,
        method: request.method,
    };

    requestContextMap.set(requestId, context);

    return context;
}

/**
 * Clean up request context
 */
export function cleanupRequestContext(requestId: string): void {
    requestContextMap.delete(requestId);
}

/**
 * Structured logger with context
 */
export class Logger {
    private context: RequestContext;
    private service: string;

    constructor(context: RequestContext, service: string = "aether-api") {
        this.context = context;
        this.service = service;
    }

    private formatLog(level: string, message: string, data?: Record<string, unknown>): string {
        const log = {
            timestamp: new Date().toISOString(),
            level,
            service: this.service,
            correlationId: this.context.correlationId,
            requestId: this.context.requestId,
            path: this.context.path,
            method: this.context.method,
            message,
            durationMs: Date.now() - this.context.startTime,
            ...data,
        };
        return JSON.stringify(log);
    }

    info(message: string, data?: Record<string, unknown>): void {
        console.log(this.formatLog("INFO", message, data));
    }

    warn(message: string, data?: Record<string, unknown>): void {
        console.warn(this.formatLog("WARN", message, data));
    }

    error(message: string, error?: Error, data?: Record<string, unknown>): void {
        const errorData = error ? {
            error: {
                name: error.name,
                message: error.message,
                stack: error.stack,
            },
            ...data,
        } : data;
        console.error(this.formatLog("ERROR", message, errorData));
    }

    debug(message: string, data?: Record<string, unknown>): void {
        if (process.env.NODE_ENV === "development") {
            console.debug(this.formatLog("DEBUG", message, data));
        }
    }
}

/**
 * Request tracing middleware
 */
export function withTracing(
    handler: (request: NextRequest, context: RequestContext, logger: Logger) => Promise<NextResponse>
) {
    return async (request: NextRequest): Promise<NextResponse> => {
        const context = createRequestContext(request);
        const logger = new Logger(context);

        logger.info("Request started");

        try {
            const response = await handler(request, context, logger);

            // Add tracing headers to response
            response.headers.set(CORRELATION_ID_HEADER, context.correlationId);
            response.headers.set(REQUEST_ID_HEADER, context.requestId);

            logger.info("Request completed", {
                statusCode: response.status,
            });

            return response;
        } catch (error) {
            logger.error("Request failed", error instanceof Error ? error : new Error(String(error)));

            const errorResponse = NextResponse.json(
                {
                    error: "Internal server error",
                    code: "internal_error",
                    correlationId: context.correlationId,
                    requestId: context.requestId,
                },
                { status: 500 }
            );

            errorResponse.headers.set(CORRELATION_ID_HEADER, context.correlationId);
            errorResponse.headers.set(REQUEST_ID_HEADER, context.requestId);

            return errorResponse;
        } finally {
            cleanupRequestContext(context.requestId);
        }
    };
}

/**
 * Metrics collector for observability
 */
export class MetricsCollector {
    private static metrics: Map<string, number[]> = new Map();

    static recordLatency(endpoint: string, latencyMs: number): void {
        const key = `latency:${endpoint}`;
        if (!this.metrics.has(key)) {
            this.metrics.set(key, []);
        }
        const values = this.metrics.get(key)!;
        values.push(latencyMs);

        // Keep only last 1000 values
        if (values.length > 1000) {
            values.shift();
        }
    }

    static recordError(endpoint: string, errorCode: string): void {
        const key = `errors:${endpoint}:${errorCode}`;
        const current = this.metrics.get(key)?.[0] || 0;
        this.metrics.set(key, [current + 1]);
    }

    static getMetrics(): Record<string, unknown> {
        const result: Record<string, unknown> = {};

        for (const [key, values] of this.metrics.entries()) {
            if (key.startsWith("latency:")) {
                const endpoint = key.replace("latency:", "");
                const sorted = [...values].sort((a, b) => a - b);
                result[`${endpoint}_latency`] = {
                    count: values.length,
                    avg: values.reduce((a, b) => a + b, 0) / values.length,
                    p50: sorted[Math.floor(sorted.length * 0.5)],
                    p95: sorted[Math.floor(sorted.length * 0.95)],
                    p99: sorted[Math.floor(sorted.length * 0.99)],
                };
            } else if (key.startsWith("errors:")) {
                result[key] = values[0];
            }
        }

        return result;
    }
}
