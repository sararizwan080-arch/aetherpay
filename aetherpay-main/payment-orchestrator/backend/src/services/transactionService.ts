import prisma from '../config/db'; // Singleton
import { createHash } from 'crypto';
import { routingService } from './routingService'; // Import the new service
import { logger } from '../utils/logger'; // Structured Logger
import { NotFoundError, BadRequestError } from '../utils/ApplicationError';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

// Local type definitions - mirrors Prisma types for strict mode compatibility
// Note: Run `npx prisma generate` when Node.js is upgraded to v15+
interface Transaction {
    id: string;
    merchantId: string;
    amount: unknown; // Prisma.Decimal
    currency: string;
    status: string;
    orderId: string | null;
    pspReference: string | null;
    pspConnectionId: string | null;
    metadata: unknown;
    createdAt: Date;
    processedAt: Date | null;
    refunds?: Refund[];
    merchant?: Merchant;
    pspConnection?: PspConnection | null;
    customerEmail?: string | null;
    customerIP?: string | null;
    paymentMethod?: string | null;
    cardLast4?: string | null;
    cardBrand?: string | null;
    idempotencyKey?: string | null;
}

interface Merchant {
    id: string;
    name: string;
    email: string;
    status: string;
    plan: string;
    pspAccounts?: PspConnection[]; // Made optional to match prisma default include
    surchargeEnabled?: boolean;
    surchargePercent?: unknown;
    surchargeFlat?: unknown;
}

interface PspConnection {
    id: string;
    pspType: string;
    credentials: unknown;
    merchantId: string | null;
}

interface Refund {
    id: string;
    transactionId: string;
    amount: unknown;
    status: string;
    reason?: string | null;
    pspReference?: string | null;
}

import { PaymentRequestInput } from '../schemas/payment.schema';

/** Metadata stored with payment transactions */
export interface PaymentMetadata {
    pricing?: {
        originalAmount: number;
        surcharge: number;
        strategy: 'SURCHARGE' | 'STANDARD';
    };
    token?: string;
    country?: string;
    bin?: string;
    routingLog?: string[];
    finalError?: string;
    criticalError?: string;
    [key: string]: unknown;
}

// Re-export or alias for backward compatibility if needed, but strict is better
type PaymentRequest = PaymentRequestInput & {
    merchantId: string; // Enforce merchantId internally
    cardLast4?: string;
    cardBrand?: string;
};

/** Transaction data passed to PSP execution */
interface TransactionForPSP {
    id: string;
    merchantId: string;
    amount: number | { toNumber(): number }; // Support both number and Prisma.Decimal
    currency: string;
    orderId: string | null;
    metadata: PaymentMetadata | null;
    createdAt: Date;
}

/** PSP connection with decrypted credentials for execution */
interface PSPConnectionForExecution {
    id: string;
    pspType: string;
    credentials: Record<string, unknown>;
}

export interface PSPResult {
    success: boolean;
    reference?: string;
    error?: string;
    status: 'COMPLETED' | 'FAILED' | 'PENDING';
}

/**
 * Generate idempotency key from payment data
 */
function generateIdempotencyKey(data: PaymentRequest): string {
    if (data.idempotencyKey) return data.idempotencyKey;

    const payload = `${data.merchantId}:${data.amount}:${data.currency}:${data.orderId || ''}:${Date.now()}`;
    return createHash('sha256').update(payload).digest('hex');
}

import stripeService from './stripeService';
import paypalService from './paypalService';
import * as mollieService from './mollieService';
import * as lemonSqueezyService from './lemonSqueezyService';
import * as dLocalService from './dLocalService';
import { decrypt } from './encryptionService';
import { circuitBreaker } from './circuitBreaker';
import fraudService from './fraudService';
import { PluginMesh } from './pluginService';
import VaultService from './vaultService';
import { PSPExecutor } from './payment/PSPExecutor';
import { AdapterFactory } from './payment/AdapterFactory';

// Pure commission model - no wallet/billing logic
// Commission tracking will be added via admin portal

/**
 * Execute payment at a specific PSP
 * 🛡️ PROTECTED BY CIRCUIT BREAKER: Prevents cascading failures
 */
async function executeAtPSP(
    transaction: TransactionForPSP,
    pspType: string,
    connection: PSPConnectionForExecution | undefined
): Promise<PSPResult> {
    // Check if circuit is open (PSP is down)
    if (!circuitBreaker.canExecute(pspType)) {
        logger.warn(`[CircuitBreaker] ${pspType} circuit is OPEN, skipping`);
        return {
            success: false,
            error: `PSP ${pspType} is temporarily unavailable (circuit breaker open)`,
            status: 'FAILED'
        };
    }

    try {
        const result = await executeAtPSPInternal(transaction, pspType, connection);

        // Record success/failure for circuit breaker
        if (result.success) {
            circuitBreaker.recordSuccess(pspType);
        } else {
            circuitBreaker.recordFailure(pspType, new Error(result.error || 'Unknown error'));
        }

        return result;
    } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        circuitBreaker.recordFailure(pspType, err);
        logger.error(`[EXECUTION] Failed at ${pspType}:`, { error: err.message });
        return { success: false, error: err.message, status: 'FAILED' };
    }
}

/**
 * Internal PSP execution logic (separated for circuit breaker wrapping)
 */
async function executeAtPSPInternal(
    transaction: TransactionForPSP,
    pspType: string,
    connection: PSPConnectionForExecution | undefined
): Promise<PSPResult> {

    // 1. Detokenize Card Data (if token is present)
    let cardData: any = {};
    if (transaction.metadata?.token) {
        try {
            const decrypted = await VaultService.detokenize(transaction.metadata.token);
            cardData = decrypted;
        } catch (err) {
            logger.warn(`[Vault] Failed to detokenize for TX ${transaction.id}: ${(err as Error).message}`);
        }
    }

    try {
        if (!connection && pspType !== 'MOCK') {
            throw new Error(`Connection required for ${pspType}`);
        }

        // MOCK Bypass (Keep for dev/test)
        if (pspType === 'MOCK') {
            if (process.env.NODE_ENV === 'production') {
                throw new Error('MOCK PSP disallowed in production');
            }
            return { success: true, reference: `MOCK_${Date.now()}`, status: 'COMPLETED' };
        }

        // Unified Adapter Execution
        const decryptedCredentials = await decryptCredentials(connection?.credentials);
        const adapter = AdapterFactory.getAdapter(pspType, decryptedCredentials);

        const response = await adapter.authorize({
            amount: Number(transaction.amount),
            currency: transaction.currency,
            description: `Order ${transaction.orderId || transaction.id}`,
            customerEmail: (transaction as any).customerEmail, // Type cast if needed or update interface
            metadata: {
                ...transaction.metadata,
                cardDetails: cardData // Passing secure data via metadata for now (matches DLocalAdapter expectation)
            },
            // Add other fields mapped from transaction
        });

        return {
            success: response.success,
            reference: response.reference,
            status: response.status as PSPResult['status'],
            error: response.error?.message
        };

    } catch (error: any) {
        logger.error(`[EXECUTION] Failed at ${pspType}:`, error.message);
        return { success: false, error: error.message, status: 'FAILED' };
    }
}

// Helper to handle credential decryption (imported or defined locally)
async function decryptCredentials(creds: any): Promise<any> {
    const { decryptCredentials } = require('./pspCredentialsService'); // Dynamic import to avoid cycles or ensure loading
    return await decryptCredentials(creds);
}

// ... imports
import { paymentOrchestrator } from './payment/PaymentOrchestrator';

/**
 * Process payment with Smart Routing & Cascading Fallback
 * @deprecated Use paymentOrchestrator.process() instead
 */
export async function processPayment(paymentData: PaymentRequest): Promise<Transaction> {
    logger.info(`[Deprecation] processPayment called. Delegating to PaymentOrchestrator.`);

    return await paymentOrchestrator.process({
        ...paymentData,
        merchantId: paymentData.merchantId,
        // Ensure required fields for strict type
        cardLast4: paymentData.cardLast4,
        cardBrand: paymentData.cardBrand,
        customerIP: paymentData.customerIP
    });
}


function userIdToRef(id?: string): string {
    return id || `TX_${Date.now()}`;
}


/**
 * Process refund with atomic transaction
 */
export async function processRefund(transactionId: string, amount: number, reason?: string): Promise<unknown> {
    // Note: tx type is inferred by Prisma client when properly generated
    return await prisma.$transaction(async (tx: any) => {
        // 1. Get original transaction with PSP Connection
        const transaction = await tx.transaction.findUnique({
            where: { id: transactionId },
            include: { pspConnection: true }
        });

        if (!transaction) {
            throw new NotFoundError('Transaction not found');
        }

        if (transaction.status !== 'COMPLETED') {
            throw new BadRequestError('Can only refund completed transactions');
        }

        // 2. Check refund amount doesn't exceed original
        const existingRefunds = await tx.refund.findMany({
            where: { transactionId },
        });

        const totalRefunded = existingRefunds.reduce((sum: number, r: { amount: unknown }) => sum + Number(r.amount), 0);

        if (totalRefunded + amount > Number(transaction.amount)) {
            throw new BadRequestError('Refund amount exceeds transaction amount');
        }

        // 3. Create refund record
        const refund = await tx.refund.create({
            data: {
                transactionId,
                amount,
                reason,
                status: 'PENDING',
            },
        });

        try {
            // 4. Standardized Refund via Unified Adapter
            if (!transaction.pspConnection) {
                if (process.env.NODE_ENV === 'production' && (transaction.pspConnection as any)?.pspType !== 'MOCK') {
                    throw new Error("Missing PSP connection for refund");
                }
                // Fallback for mock or bootstrap
                return await tx.refund.update({
                    where: { id: refund.id },
                    data: { status: 'COMPLETED', pspReference: `REF_MOCK_${Date.now()}` },
                });
            }

            const pspType = transaction.pspConnection.pspType;
            logger.info(`Initiating standardized refund for TX ${transactionId} via ${pspType}`);

            // Decrypt Credentials
            const pspExecutor = new PSPExecutor();
            const decryptedCredentials = await (pspExecutor as any).decryptCredentials(transaction.pspConnection.credentials);

            // Get Adapter & Execute
            const adapter = AdapterFactory.getAdapter(pspType, decryptedCredentials);
            const pspResult = await adapter.refund(transaction.pspReference || '', amount);

            // 5. Update refund status
            return await tx.refund.update({
                where: { id: refund.id },
                data: {
                    status: pspResult.status === 'REFUNDED' ? 'COMPLETED' : 'FAILED',
                    pspReference: pspResult.reference,
                },
            });
        } catch (error) {
            logger.error(`Refund failed for TX ${transactionId}`, { error });
            throw error;
        }
    });
}

/**
 * Get transaction with retry logic for race conditions
 */
export async function getTransaction(id: string, retries = 3): Promise<Transaction | null> {
    for (let i = 0; i < retries; i++) {
        try {
            return await prisma.transaction.findUnique({
                where: { id },
                include: {
                    refunds: true,
                    merchant: true,
                    pspConnection: true,
                },
            });
        } catch (error) {
            if (i === retries - 1) throw error;
            await new Promise(resolve => setTimeout(resolve, 100 * (i + 1)));
        }
    }
    return null;
}

export default {
    processPayment,
    processRefund,
    getTransaction,
};
