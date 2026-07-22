import { circuitBreaker } from '../circuitBreaker';
import { logger } from '../../utils/logger';
import { decrypt } from '../encryptionService';
import { Prisma } from '@repo/database';
import { AdapterFactory } from './AdapterFactory';
import { UnifiedPaymentRequest } from './types';

export interface PSPResult {
    success: boolean;
    reference?: string;
    error?: string;
    status: 'COMPLETED' | 'FAILED' | 'PENDING' | 'AUTHORIZING' | 'REFUNDED';
}

interface TransactionForPSP {
    id: string;
    merchantId: string;
    amount: number;
    currency: string;
    orderId: string | null;
    customerEmail?: string;
    metadata: Record<string, string> | null;
    createdAt: Date;
}

interface PspConnectionForExecution {
    id: string;
    pspType: string;
    credentials: Record<string, unknown>;
}

export class PSPExecutor {
    /**
     * Execute payment at a specific PSP with Circuit Breaker protection
     */
    async execute(
        transaction: TransactionForPSP,
        pspType: string,
        connection: PspConnectionForExecution | undefined,
        signal?: AbortSignal
    ): Promise<PSPResult> {
        try {
            // Pass signal down to circuit breaker execute
            return await circuitBreaker.execute(pspType, async (internalSignal) => {
                return await this.executeInternal(transaction, pspType, connection, internalSignal || signal);
            });
        } catch (error: any) {
            const message = error instanceof Error ? error.message : String(error);
            logger.error(`[EXECUTION] Failed at ${pspType}:`, { error: message });

            return {
                success: false,
                error: message,
                status: 'FAILED'
            };
        }
    }

    /**
     * Standardized Execution using Unified Adapters
     */
    private async executeInternal(
        transaction: TransactionForPSP,
        pspType: string,
        connection: PspConnectionForExecution | undefined,
        signal?: AbortSignal
    ): Promise<PSPResult> {
        if (!connection) {
            throw new Error(`Connection missing for PSP type: ${pspType}`);
        }

        this.logExecutionStart(transaction, pspType);

        const decryptedCredentials = await this.decryptCredentials(connection.credentials);
        const adapter = AdapterFactory.getAdapter(pspType, decryptedCredentials);

        const unifiedRequest: UnifiedPaymentRequest = {
            amount: Number(transaction.amount),
            currency: transaction.currency,
            description: `Order ${transaction.orderId || transaction.id}`,
            paymentMethodId: transaction.metadata?.token, // This is the Vault Token
            customerEmail: transaction.customerEmail,
            metadata: {
                transactionId: transaction.id,
                merchantId: transaction.merchantId,
                ...(transaction.metadata || {})
            }
        };

        // 2. JIT DETOKENIZATION (A+ Security Standard)
        // If the paymentMethodId is a vault token, detokenize it right before sending to PSP.
        if (unifiedRequest.paymentMethodId && unifiedRequest.paymentMethodId.startsWith('tok_')) {
            const { vaultService } = await import('../vault/MockVaultService');
            const cardDetails = await vaultService.detokenize(unifiedRequest.paymentMethodId);

            // Attach to metadata for adapters that haven't been upgraded to handle tokens directly
            unifiedRequest.metadata = {
                ...unifiedRequest.metadata,
                cardDetails: JSON.stringify(cardDetails)
            };
        }

        // 4. Run Execution via Adapter with AbortSignal
        const response = await adapter.authorize(unifiedRequest, signal);

        return {
            success: response.success,
            reference: response.reference,
            status: response.status,
            error: response.error?.message
        };
    }

    async inquiry(
        transactionId: string,
        pspType: string,
        connection: PspConnectionForExecution | undefined,
        signal?: AbortSignal
    ): Promise<PSPResult> {
        if (!connection) {
            throw new Error(`Connection missing for PSP type: ${pspType}`);
        }

        try {
            const decryptedCredentials = await this.decryptCredentials(connection.credentials);
            const adapter = AdapterFactory.getAdapter(pspType, decryptedCredentials);
            const response = await adapter.getInquiry(transactionId, signal);

            return {
                success: response.success,
                reference: response.reference,
                status: response.status,
                error: response.error?.message
            };
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            return {
                success: false,
                status: 'FAILED',
                error: message
            };
        }
    }

    private async decryptCredentials(creds: Record<string, unknown>): Promise<Record<string, string>> {
        const decrypted: Record<string, string> = {};
        for (const [key, value] of Object.entries(creds)) {
            // We only attempt to decrypt if it's a string that contains the typical JSON pattern of EncryptedData
            if (typeof value === 'string' && (value.startsWith('{') || value.includes('"version":'))) {
                try {
                    const encryptedObj = JSON.parse(value);
                    decrypted[key] = await decrypt(encryptedObj);
                } catch (e) {
                    // If parsing fails, it might be a plain string
                    decrypted[key] = value;
                }
            } else {
                decrypted[key] = typeof value === 'string' ? value : String(value);
            }
        }
        return decrypted;
    }

    private logExecutionStart(transaction: TransactionForPSP, pspType: string) {
        logger.info(`[PSPExecutor] Executing transaction ${transaction.id} via ${pspType}`, {
            amount: transaction.amount,
            currency: transaction.currency
        });
    }
}
