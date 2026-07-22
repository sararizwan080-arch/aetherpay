/**
 * Authentication Routes
 * 
 * Endpoints for login and token management.
 * 
 * @module routes/auth
 */

import { Router, Request, Response } from 'express';
import { authService } from '../services/authService';
import { logger } from '../utils/logger';
import { validate } from '../middleware/validation';
import { LoginSchema } from '../schemas/app.schema';

const router = Router();

/**
 * POST /api/auth/login
 * Admin Login Endpoint
 */
router.post('/login', validate(LoginSchema), async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            res.status(400).json({ error: 'Email and password required' });
            return;
        }

        const result = await authService.login(email, password);

        if (!result) {
            res.status(401).json({ error: 'Invalid credentials' });
            return;
        }

        res.json(result);
    } catch (error) {
        logger.error('Login Endpoint Error', { error });
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * POST /api/auth/seed
 * Helper to create first admin (Dev only)
 */
router.post('/seed', async (req: Request, res: Response) => {
    if (process.env.NODE_ENV === 'production') {
        res.status(403).json({ error: 'Not allowed in production' });
        return;
    }

    try {
        const { email, password } = req.body;
        const result = await authService.createInitialAdmin(email || 'admin@aetherpay.io', password || 'admin123');
        res.json({ message: 'Admin created', id: result.id });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

/**
 * POST /api/auth/logout
 * Revoke the current token
 */
router.post('/logout', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    if (authHeader) {
        const token = authHeader.split(' ')[1];
        await import('../services/tokenService').then(m => m.tokenService.revokeToken(token));
        res.json({ message: 'Logged out successfully' });
    } else {
        res.status(400).json({ error: 'No token provided' });
    }
});

export default router;
