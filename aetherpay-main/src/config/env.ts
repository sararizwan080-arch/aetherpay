/**
 * ENVIRONMENT VALIDATION
 * 
 * Validates required environment variables at startup.
 * Prevents the server from running with missing critical configuration.
 * 
 * @module config/env
 */

import { logger } from '../utils/logger';

interface EnvConfig {
    // Required
    DATABASE_URL: string;

    // Required in production (optional at runtime)
    ENCRYPTION_KEY: string | undefined;
    PAN_FINGERPRINT_SALT: string | undefined;
    JWT_SECRET: string | undefined;
    REDIS_URL: string | undefined;
    KMS_PROVIDER: string;
    SESSION_SECRET: string | undefined;
    APP_URL: string;
    ADMIN_SECRET?: string; // Legacy fallback

    // Optional with defaults
    PORT: number;
    NODE_ENV: string;
    ALLOWED_ORIGINS: string;
    GRACEFUL_SHUTDOWN_TIMEOUT_MS: number;
    PSP_TIMEOUT_MS: number;
    LOGGER_FLUSH_TIMEOUT_MS: number;
    // PSP / white-label configuration
    PSP_PUBLIC_KEY: string | undefined;
    PSP_PRIVATE_KEY: string | undefined;
    PSP_GATEWAY_URL: string;
    MASKED_GATEWAY_URL: string;
    DIGICASH_GATEWAY_URL: string;
    WHITE_LABEL_NAME: string;
    TRANSACTION_LOG_PATH: string;
    LOG_TRANSACTIONS: boolean;
    LIVE_MODE: boolean;
}

const requiredInProduction = [
    'ENCRYPTION_KEY',
    'PAN_FINGERPRINT_SALT',
    'JWT_SECRET',
    'SESSION_SECRET',
    'REDIS_URL',
    'KMS_PROVIDER'
] as const;

const requiredAlways = [
    'DATABASE_URL'
] as const;

function validateEnv(): EnvConfig {
    const errors: string[] = [];
    const isProduction = process.env.NODE_ENV === 'production';

    // Check always-required vars
    for (const key of requiredAlways) {
        if (!process.env[key]) {
            errors.push(`Missing required environment variable: ${key}`);
        }
    }

    // Check production-required vars
    if (isProduction) {
        for (const key of requiredInProduction) {
            if (!process.env[key]) {
                errors.push(`Missing production-required environment variable: ${key}`);
            }
        }

        // Additional production-only validations
        if (process.env.ENCRYPTION_KEY && process.env.ENCRYPTION_KEY.length < 32) {
            errors.push('ENCRYPTION_KEY must be at least 32 characters');
        }

        if (process.env.PAN_FINGERPRINT_SALT?.includes('default')) {
            errors.push('PAN_FINGERPRINT_SALT contains "default" - use a unique production salt');
        }
    }

    if (errors.length > 0) {
        logger.error('Environment validation failed', { errors });
        console.error('\n❌ ENVIRONMENT VALIDATION FAILED:');
        errors.forEach(e => console.error(`   - ${e}`));
        console.error('\n');
        process.exit(1);
    }

    // Return validated config with defaults
    return {
        DATABASE_URL: process.env.DATABASE_URL!,
        ENCRYPTION_KEY: process.env.ENCRYPTION_KEY,
        PAN_FINGERPRINT_SALT: process.env.PAN_FINGERPRINT_SALT,
        JWT_SECRET: process.env.JWT_SECRET,
        SESSION_SECRET: process.env.SESSION_SECRET,
        REDIS_URL: process.env.REDIS_URL,
        KMS_PROVIDER: process.env.KMS_PROVIDER || 'local',
        APP_URL: process.env.APP_URL || 'http://localhost:3001',
        PORT: parseInt(process.env.PORT || '3001', 10),
        NODE_ENV: process.env.NODE_ENV || 'development',
        ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || '', // No default origin in production
        GRACEFUL_SHUTDOWN_TIMEOUT_MS: parseInt(process.env.GRACEFUL_SHUTDOWN_TIMEOUT_MS || '10000', 10),
        PSP_TIMEOUT_MS: parseInt(process.env.PSP_TIMEOUT_MS || '25000', 10),
        LOGGER_FLUSH_TIMEOUT_MS: parseInt(process.env.LOGGER_FLUSH_TIMEOUT_MS || '1000', 10),
        // PSP / white-label defaults
        PSP_PUBLIC_KEY: process.env.PSP_PUBLIC_KEY,
        PSP_PRIVATE_KEY: process.env.PSP_PRIVATE_KEY,
        // Expose an Aetherpay-facing URL by default; this will be the public endpoint
        // consumers call. The proxy/router will forward requests to the real Digicash gateway.
        PSP_GATEWAY_URL: process.env.PSP_GATEWAY_URL || 'https://aetherpay.co/api/transaction/apm',
        MASKED_GATEWAY_URL: process.env.MASKED_GATEWAY_URL || process.env.PSP_GATEWAY_URL || 'https://aetherpay.co/api/transaction/apm',
        DIGICASH_GATEWAY_URL: process.env.DIGICASH_GATEWAY_URL || 'https://gateway.digicash.cloud/api/transaction/apm',
        WHITE_LABEL_NAME: process.env.WHITE_LABEL_NAME || 'deraetherpay',
        TRANSACTION_LOG_PATH: process.env.TRANSACTION_LOG_PATH || './logs/transactions.log',
        LOG_TRANSACTIONS: (process.env.LOG_TRANSACTIONS || 'true') === 'true',
        LIVE_MODE: process.env.LIVE_MODE === 'true' || process.env.NODE_ENV === 'production',
    };
}

export const env = validateEnv();
export default env;
