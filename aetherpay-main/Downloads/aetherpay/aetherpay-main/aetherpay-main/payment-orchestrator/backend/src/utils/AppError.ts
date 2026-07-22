/**
 * Centralized Application Error
 * 
 * Provides a consistent structure for operational errors.
 * Distinguishes between trusted application errors and unknown system exceptions.
 * 
 * @module utils/AppError
 */

export class AppError extends Error {
    public readonly statusCode: number;
    public readonly isOperational: boolean;
    public readonly code: string;

    constructor(message: string, statusCode: number = 500, code: string = 'ERR_INTERNAL', isOperational: boolean = true) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.isOperational = isOperational;

        // Capture stack trace but exclude constructor call
        Error.captureStackTrace(this, this.constructor);
    }
}

// Common Presets
export class NotFoundError extends AppError {
    constructor(message: string = 'Resource not found', code: string = 'ERR_NOT_FOUND') {
        super(message, 404, code);
    }
}

export class BadRequestError extends AppError {
    constructor(message: string = 'Bad request', code: string = 'ERR_BAD_REQUEST') {
        super(message, 400, code);
    }
}

export class UnauthorizedError extends AppError {
    constructor(message: string = 'Unauthorized', code: string = 'ERR_UNAUTHORIZED') {
        super(message, 401, code);
    }
}

export class ForbiddenError extends AppError {
    constructor(message: string = 'Forbidden', code: string = 'ERR_FORBIDDEN') {
        super(message, 403, code);
    }
}

export class CircuitBreakerError extends AppError {
    constructor(message: string = 'Service temporarily unavailable', code: string = 'ERR_CB_OPEN') {
        super(message, 503, code);
    }
}

