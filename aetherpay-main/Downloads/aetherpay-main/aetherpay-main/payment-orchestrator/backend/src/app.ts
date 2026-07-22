import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { requestIdMiddleware } from './middleware/requestId';
import { apiLimiter, paymentLimiter, webhookLimiter, authLimiter } from './middleware/rateLimiter';

const app: Express = express();

// Middleware
// 🛡️ Security: Hardened Helmet Configuration
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"], // Allow inline styles for now
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'"],
            frameSrc: ["'none'"],
            objectSrc: ["'none'"],
        }
    },
    hsts: {
        maxAge: 31536000, // 1 year
        includeSubDomains: true,
        preload: true,
    },
    noSniff: true,
    xssFilter: true,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));
app.use(requestIdMiddleware);

// 🛡️ CORS: Explicit Origin Configuration
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000').split(',');
app.use(cors({
    origin: (origin: any, callback: any) => {
        // Allow requests with no origin (mobile apps, server-to-server)
        if (!origin) return callback(null, true);
        if (allowedOrigins.indexOf(origin) !== -1) {
            return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'), false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Idempotency-Key', 'X-Request-ID']
}));

// Webhooks need raw body for signature verification
app.use('/api/webhooks', express.raw({ type: 'application/json' }));
// 🛡️ Body Size Limit: Prevent large payload attacks
app.use(express.json({ limit: '1mb' }));

// Routes
// Routes
import authRoutes from './routes/auth.routes';
import paymentRoutes from './routes/payment.routes';
import adminRoutes from './routes/admin.routes'; // Phase 4
// Wallet routes removed - pure commission model (no merchant charges)
import paymentLinkRoutes from './routes/paymentLink.routes';
import reconciliationRoutes from './routes/reconciliation.routes';
import disputeRoutes from './routes/dispute.routes';
// Capital routes removed - not part of pure commission model
// Crypto routes removed - not part of pure commission model
import webhookRoutes from './routes/webhook.routes';
import webhookV2Routes from './routes/webhookV2.routes';
import healthRoutes from './routes/health.routes';
import routingRoutes from './routes/routing.routes';
import pspHealthRoutes from './routes/pspHealth.routes';
import vaultRoutes from './routes/vault.routes';
import connectionRoutes from './routes/connection.routes';
import checkoutRoutes from './routes/checkout.routes';

// 🛡️ Rate Limiting: Apply per-route limits
app.use('/api/auth', authLimiter, authRoutes); // Login endpoint
app.use('/api/payments', paymentLimiter, paymentRoutes);  // Strict limit for payment processing
app.use('/api/admin', adminRoutes); // Mount Admin Dashboard
// app.use('/api/wallet', walletRoutes); // Removed - pure commission model
app.use('/api/payment-links', apiLimiter, paymentLinkRoutes);
app.use('/api/reconciliation', apiLimiter, reconciliationRoutes);
app.use('/api/disputes', apiLimiter, disputeRoutes);
// app.use('/api/capital', capitalRoutes); // Removed - not part of commission model
// app.use('/api/crypto', cryptoRoutes); // Removed - not part of commission model
app.use('/api/webhooks', webhookLimiter, webhookRoutes);  // High limit for PSP webhooks
app.use('/api/webhooks/v2', webhookLimiter, webhookV2Routes);
app.use('/api/routing', apiLimiter, routingRoutes);
app.use(apiLimiter, vaultRoutes); // Secure vault routes
app.use('/api/checkout', apiLimiter, checkoutRoutes);
app.use('/api/connections', apiLimiter, connectionRoutes); // Secure connection routes
app.use('/api/health', pspHealthRoutes);  // No limit on health checks
app.use('/health', healthRoutes);

// 📈 Monitoring: Prometheus Metrics (Protected)
import { register } from './services/infrastructure/metricsCollector';
app.get('/metrics', (req, res, next) => {
    const metricsToken = process.env.METRICS_TOKEN;
    // In production, require bearer token to access metrics
    if (metricsToken) {
        const authHeader = req.headers.authorization;
        if (!authHeader || authHeader !== `Bearer ${metricsToken}`) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
    }
    next();
}, async (_req, res) => {
    try {
        res.set('Content-Type', register.contentType);
        res.send(await register.metrics());
    } catch (ex) {
        res.status(500).send(ex);
    }
});

// Root Route
app.get('/', (req: Request, res: Response) => {
    res.status(200).json({ message: 'Payment Orchestrator API is running' });
});

// Global Error Handler
import { errorHandler } from './middleware/errorHandler';
app.use(errorHandler);

export default app;
