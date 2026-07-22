/**
 * Global Error Handling Middleware
 * 
 * Intercepts errors, logs them securely, and sends standardized JSON responses.
 * Distinguishes between trusted AppErrors and untrusted system errors.
 * 
 * @module middleware/errorHandler
 */

import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import { AppError } from '../utils/AppError';
import env from '../config/env';

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
    let statusCode = 500;
    let message = 'Internal Server Error';

    if (err instanceof AppError) {
        statusCode = err.statusCode;
        message = err.message;
    }

    // Log the error
    // 500s are errors (notify admin), 400s are warnings (client fault)
    const logLevel = statusCode >= 500 ? 'error' : 'warn';

    logger.log(logLevel, `Error: ${message}`, {
        path: req.path,
        method: req.method,
        ip: req.ip,
        error: err.name,
        stack: env.NODE_ENV === 'development' ? err.stack : undefined
    });

    // Send standardized response
    res.status(statusCode).json({
        success: false,
        error: message,
        code: err instanceof AppError ? err.code : 'ERR_INTERNAL',
        // In dev, include stack trace for debugging
        ...(env.NODE_ENV === 'development' && { stack: err.stack })
    });
};
