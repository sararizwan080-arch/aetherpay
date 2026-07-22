export class ApplicationError extends Error {
    public readonly statusCode: number;
    public readonly isOperational: boolean;

    constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = isOperational;

        // Capture stack trace
        Error.captureStackTrace(this, this.constructor);
    }
}

export class NotFoundError extends ApplicationError {
    constructor(message: string = 'Resource not found') {
        super(message, 404);
    }
}

export class BadRequestError extends ApplicationError {
    constructor(message: string = 'Bad request') {
        super(message, 400);
    }
}

export class UnauthorizedError extends ApplicationError {
    constructor(message: string = 'Unauthorized') {
        super(message, 401);
    }
}

export class CryptoError extends ApplicationError {
    constructor(message: string = 'Encryption/Decryption failed') {
        super(message, 500, false); // Non-operational if crypto fails unexpectedly
    }
}
