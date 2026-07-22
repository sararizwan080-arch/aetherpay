import { Request } from 'express';

declare global {
    namespace Express {
        interface Request {
            authenticatedMerchantId?: string;
            idempotencyKey?: string;
            correlationId?: string;
        }
    }
}

export { };
