/**
 * Input Validation Middleware
 * 
 * Uses Zod schemas to strict type-check and validate request bodies.
 * Prevents garbage data from reaching controllers.
 * 
 * @module middleware/validation
 */

import { Request, Response, NextFunction } from 'express';
import { AnyZodObject, ZodError } from 'zod';
import { logger } from '../utils/logger';

export const validate = (schema: AnyZodObject) =>
    async (req: Request, res: Response, next: NextFunction) => {
        try {
            await schema.parseAsync({
                body: req.body,
                query: req.query,
                params: req.params,
            });
            next();
        } catch (error) {
            if (error instanceof ZodError) {
                logger.warn('Validation Failed', {
                    path: req.path,
                    errors: error.issues
                });
                return res.status(400).json({
                    error: 'Validation failed',
                    details: error.issues.map(i => ({
                        path: i.path.join('.'),
                        message: i.message
                    }))
                });
            }
            next(error);
        }
    };
