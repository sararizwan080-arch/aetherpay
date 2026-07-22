/**
 * Health Check Routes
 * 
 * Provides detailed health information including:
 * - Service status
 * - Database connectivity
 * - PSP circuit breaker states
 * - Uptime and memory usage
 */
import { Router, Request, Response } from 'express';
import prisma from '../config/db';
import { circuitBreaker } from '../services/circuitBreaker';
import { pspRegistry } from '../adapters';

const router = Router();
const startTime = Date.now();

/**
 * GET /health - Basic health check
 */
router.get('/', async (req: Request, res: Response) => {
    res.status(200).json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: Math.floor((Date.now() - startTime) / 1000)
    });
});

/**
 * GET /health/detailed - Detailed health with dependencies
 */
router.get('/detailed', async (req: Request, res: Response) => {
    const checks: Record<string, { status: string; latencyMs?: number; error?: string }> = {};

    // 1. Database Check
    const dbStart = Date.now();
    try {
        await prisma.$queryRaw`SELECT 1`;
        checks.database = {
            status: 'healthy',
            latencyMs: Date.now() - dbStart
        };
    } catch (err: any) {
        checks.database = {
            status: 'unhealthy',
            error: err.message
        };
    }

    // 2. Circuit Breaker States
    const circuitStates = circuitBreaker.getAllStates();
    checks.circuitBreakers = {
        status: Object.values(circuitStates).some(s => s.state === 'OPEN') ? 'degraded' : 'healthy'
    };

    // 3. Memory Usage
    const memUsage = process.memoryUsage();
    const memoryHealthy = memUsage.heapUsed < memUsage.heapTotal * 0.9;

    // Overall status
    const allHealthy = Object.values(checks).every(c => c.status === 'healthy');
    const anyUnhealthy = Object.values(checks).some(c => c.status === 'unhealthy');

    res.status(anyUnhealthy ? 503 : 200).json({
        status: anyUnhealthy ? 'unhealthy' : (allHealthy ? 'healthy' : 'degraded'),
        timestamp: new Date().toISOString(),
        uptime: Math.floor((Date.now() - startTime) / 1000),
        version: process.env.npm_package_version || '1.0.0',
        checks,
        circuitBreakers: circuitStates,
        supportedPSPs: pspRegistry.getSupportedPSPs(),
        memory: {
            heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024) + 'MB',
            heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024) + 'MB',
            rss: Math.round(memUsage.rss / 1024 / 1024) + 'MB',
            healthy: memoryHealthy
        }
    });
});

/**
 * GET /health/ready - Readiness probe (for Kubernetes)
 * Returns 200 only if service can handle requests
 */
router.get('/ready', async (req: Request, res: Response) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        res.status(200).json({ ready: true });
    } catch (err) {
        res.status(503).json({ ready: false, error: 'Database unavailable' });
    }
});

/**
 * GET /health/live - Liveness probe (for Kubernetes)
 * Returns 200 if process is running (restart if fails)
 */
router.get('/live', (req: Request, res: Response) => {
    res.status(200).json({ alive: true });
});

export default router;
