import dotenv from 'dotenv';
// Load environment BEFORE importing anything else
dotenv.config();

// Validate environment (will exit if invalid)
import env from './config/env';

import app from './app';
import { startReconciliationWorker } from './services/cronService';
import { logger } from './utils/logger';
import prisma from './config/db';
// Initialize Event Listeners
import './listeners/RevenueListener';
import './listeners/FraudListener';
import { startOutboxRelay } from './workers/OutboxRelay';
import { registerServices } from './infrastructure/registerServices';

// Bootstrap Services
registerServices();

// Start Background Workers
startReconciliationWorker();
startOutboxRelay();

// 📛 Unhandled Rejection Handler
process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at Promise', { promise, reason: String(reason) });
});

// 📛 Uncaught Exception Handler (Crash Recovery)
process.on('uncaughtException', (error) => {
    logger.error('Uncaught Exception: Process will exit', { error: error.message, stack: error.stack });
    // Give logger time to flush
    setTimeout(() => process.exit(1), env.LOGGER_FLUSH_TIMEOUT_MS);
});

const server = app.listen(env.PORT, () => {
    logger.info(`🚀 Server is running at http://localhost:${env.PORT}`);
    logger.info(`📍 Environment: ${env.NODE_ENV}`);
});

// 🛑 Graceful Shutdown Handler (SIGTERM for Docker, K8s, etc.)
const gracefulShutdown = async (signal: string) => {
    logger.warn(`${signal} signal received: closing HTTP server`);

    server.close(async () => {
        logger.info('HTTP server closed.');

        // Close database connections
        await prisma.$disconnect();
        logger.info('Database connections closed.');

        process.exit(0);
    });

    // Force close after 10 seconds
    setTimeout(() => {
        logger.error('Could not close connections in time, forcefully shutting down');
        process.exit(1);
    }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

export default server;
