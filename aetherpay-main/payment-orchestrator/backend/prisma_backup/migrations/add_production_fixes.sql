-- Migration: Add foreign key cascades, indexes, and idempotency
-- Generated: 2026-01-29
-- Description: Production readiness fixes for AetherPay

BEGIN;

-- Add idempotency key to webhook_logs
ALTER TABLE webhook_logs
ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(255) UNIQUE;

CREATE INDEX IF NOT EXISTS idx_webhook_logs_idempotency ON webhook_logs (idempotency_key);

CREATE INDEX IF NOT EXISTS idx_webhook_logs_merchant_event ON webhook_logs(merchant_id, event);

-- Add encryption key versioning to payment_tokens
ALTER TABLE payment_tokens
ADD COLUMN IF NOT EXISTS key_version INTEGER DEFAULT 1;

ALTER TABLE payment_tokens
ADD COLUMN IF NOT EXISTS key_id VARCHAR(255) DEFAULT 'primary';

CREATE INDEX IF NOT EXISTS idx_payment_tokens_key_version ON payment_tokens (key_version);

-- Add performance indexes to transactions
CREATE INDEX IF NOT EXISTS idx_transactions_merchant_created ON transactions (merchant_id, created_at);

CREATE INDEX IF NOT EXISTS idx_transactions_status_processed ON transactions (status, processed_at);

CREATE INDEX IF NOT EXISTS idx_transactions_customer_email ON transactions (customer_email);

CREATE INDEX IF NOT EXISTS idx_transactions_psp_status ON transactions (psp_connection_id, status);

CREATE INDEX IF NOT EXISTS idx_transactions_idempotency ON transactions (idempotency_key);

-- Add index to refunds
CREATE INDEX IF NOT EXISTS idx_refunds_transaction ON refunds (transaction_id);

-- Add index to subscriptions
CREATE INDEX IF NOT EXISTS idx_subscriptions_merchant_status ON subscriptions (merchant_id, status);

-- Add index to users
CREATE INDEX IF NOT EXISTS idx_users_merchant ON users (merchant_id);

-- Add index to metrics
CREATE INDEX IF NOT EXISTS idx_metrics_type_timestamp ON metrics(type, timestamp);

COMMIT;

-- Note: Foreign key cascade changes require Prisma migration
-- Run: npx prisma migrate dev --name add-cascades