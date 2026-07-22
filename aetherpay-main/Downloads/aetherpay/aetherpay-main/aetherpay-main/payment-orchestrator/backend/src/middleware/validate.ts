import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { logger } from '../utils/logger';

export const validate = (schema: ZodSchema) => async (req: Request, res: Response, next: NextFunction) => {
    try {
        await schema.parseAsync({
            body: req.body,
            query: req.query,
            params: req.params,
        });
        next();
    } catch (error) {
        if (error instanceof ZodError) {
            logger.warn('Validation Error', {
                path: req.path,
                errors: error.issues // Zod v3 uses 'issues' or 'errors', let's check
            });
            return res.status(400).json({
                error: 'Validation Failed',
                details: error.issues.map((e: any) => ({
                    field: e.path.join('.'),
                    message: e.message
                }))
            });
        }
        next(error);
    }
};
