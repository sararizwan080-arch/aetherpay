import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

// Note: correlationId is declared in src/types/express.d.ts

/**
 * Middleware to add a unique Request/Correlation ID to every request.
 * This ID is passed down to all logs for distributed tracing.
 */
export const requestIdMiddleware = (req: Request, res: Response, next: NextFunction) => {
    // Use existing header if present (from upstream load balancer) or generate new
    const correlationId = (req.headers['x-correlation-id'] as string) || randomUUID();

    req.correlationId = correlationId;

    // Echo the ID back in response headers for client debugging
    res.setHeader('X-Correlation-Id', correlationId);

    next();
};
