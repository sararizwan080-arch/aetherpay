/**
 * Application Configuration Constants
 * 
 * Centralizes all magic numbers, timeouts, and configuration values
 * that were previously scattered across the codebase.
 * 
 * @version 1.0.0
 */

// ============================================================================
// RATE LIMITING CONFIGURATION
// ============================================================================

export const RATE_LIMITS = {
    /** General API rate limit window in milliseconds (15 minutes) */
    API_WINDOW_MS: 15 * 60 * 1000,

    /** General API requests per window */
    API_MAX_REQUESTS: 100,

    /** Payment processing window in milliseconds (1 minute) */
    PAYMENT_WINDOW_MS: 60 * 1000,

    /** Payment requests per window (prevents card testing) */
    PAYMENT_MAX_REQUESTS: 10,

    /** Webhook processing window in milliseconds (1 minute) */
    WEBHOOK_WINDOW_MS: 60 * 1000,

    /** Webhook requests per window (high volume from PSPs) */
    WEBHOOK_MAX_REQUESTS: 500,

    /** Auth rate limit window in milliseconds (15 minutes) */
    AUTH_WINDOW_MS: 15 * 60 * 1000,

    /** Auth requests per window (prevents brute force) */
    AUTH_MAX_REQUESTS: 5,
} as const;

// ============================================================================
// TIMEOUT CONFIGURATION
// ============================================================================

export const TIMEOUTS = {
    /** PSP execution timeout in milliseconds */
    PSP_EXECUTION_MS: 25000,

    /** HTTP response buffer in milliseconds */
    HTTP_BUFFER_MS: 5000,

    /** Circuit breaker reset timeout in milliseconds (30 seconds) */
    CIRCUIT_BREAKER_RESET_MS: 30000,

    /** Transaction reconciliation check interval (1 hour) */
    RECONCILIATION_INTERVAL_MS: 60 * 60 * 1000,

    /** Cache refresh interval in milliseconds (5 minutes) */
    CACHE_REFRESH_MS: 5 * 60 * 1000,

    /** Auth response normalization delay (prevent timing attacks) */
    AUTH_RESPONSE_DELAY_MS: 100,
} as const;

// ============================================================================
// PAGINATION DEFAULTS
// ============================================================================

export const PAGINATION = {
    /** Default page number */
    DEFAULT_PAGE: 1,

    /** Default page size */
    DEFAULT_PAGE_SIZE: 10,

    /** Maximum allowed page size */
    MAX_PAGE_SIZE: 100,

    /** Minimum allowed page size */
    MIN_PAGE_SIZE: 1,
} as const;

// ============================================================================
// CIRCUIT BREAKER CONFIGURATION
// ============================================================================

export const CIRCUIT_BREAKER = {
    /** Number of failures before circuit opens */
    FAILURE_THRESHOLD: 5,

    /** Success threshold to close circuit */
    SUCCESS_THRESHOLD: 3,

    /** Window for counting failures in milliseconds (1 minute) */
    FAILURE_WINDOW_MS: 60 * 1000,

    /** Time before attempting recovery (30 seconds) */
    RECOVERY_TIMEOUT_MS: 30000,
} as const;

// ============================================================================
// SECURITY CONFIGURATION
// ============================================================================

export const SECURITY = {
    /** HSTS max age in seconds (1 year) */
    HSTS_MAX_AGE: 31536000,

    /** API key hash algorithm */
    API_KEY_HASH_ALGORITHM: 'sha512',

    /** Encryption algorithm */
    ENCRYPTION_ALGORITHM: 'aes-256-gcm',

    /** Idempotency key expiry in hours */
    IDEMPOTENCY_KEY_EXPIRY_HOURS: 24,

    /** Maximum webhook retry attempts */
    MAX_WEBHOOK_RETRY_ATTEMPTS: 3,
} as const;

// ============================================================================
// BACKOFF CONFIGURATION
// ============================================================================

export const BACKOFF = {
    /** Base delay for exponential backoff in milliseconds */
    BASE_DELAY_MS: 1000,

    /** Maximum delay for exponential backoff in milliseconds */
    MAX_DELAY_MS: 10000,

    /** Multiplier for exponential backoff */
    MULTIPLIER: 2,
} as const;

// ============================================================================
// PSP CONFIGURATION
// ============================================================================

export const PSP_CONFIG = {
    /** Maximum number of PSPs to try in cascade */
    MAX_CASCADE_ATTEMPTS: 3,

    /** Default processing fee percentage */
    DEFAULT_FEE_PERCENT: 0.029,

    /** Default fixed processing fee */
    DEFAULT_FEE_FIXED: 0.30,
} as const;
