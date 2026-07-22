/**
 * JWT Authentication Middleware
 * 
 * Verifies the 'Authorization: Bearer <token>' header.
 * Replaces the insecure 'x-admin-secret' check.
 * 
 * @module middleware/auth
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import env from '../config/env';
import { logger } from '../utils/logger';

interface JWTPayload {
    id: string;
    email: string;
    role: string;
    iat: number;
    exp: number;
}

// Extend Express Request to include user
declare global {
    namespace Express {
        interface Request {
            user?: JWTPayload;
        }
    }
}

export const authenticateJWT = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (authHeader) {
        const token = authHeader.split(' ')[1]; // Bearer <token>

        jwt.verify(token, env.JWT_SECRET || 'secret', (err: jwt.VerifyErrors | null, user: string | jwt.JwtPayload | undefined) => {
            if (err) {
                logger.warn('JWT Verification Failed', {
                    ip: req.ip,
                    error: err.message
                });
                return res.sendStatus(403); // Forbidden
            }

            req.user = user as JWTPayload;
            next();
        });
    } else {
        res.sendStatus(401); // Unauthorized
    }
};

/**
 * Role-Based Access Control (RBAC)
 */
export const requireRole = (role: string) => {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!req.user || req.user.role !== role) {
            return res.status(403).json({ error: 'Insufficient permissions' });
        }
        next();
    };
};
