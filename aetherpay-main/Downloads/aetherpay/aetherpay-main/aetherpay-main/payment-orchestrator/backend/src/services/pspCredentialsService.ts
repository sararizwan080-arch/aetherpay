/**
 * PSP Credentials Service
 * 
 * Handles encryption and decryption of PSP credentials stored in PSPConnection.
 * This ensures that API keys, secrets, and webhook secrets are never stored in plaintext.
 */
import prisma from '../config/db';
import { encrypt, decrypt } from './encryptionService';
import { PSPCredentials } from '../adapters/IPSPAdapter';
import { logger } from '../utils/logger';
import AuditService from './auditService';

interface EncryptedCredentials {
    encrypted: true;
    data: {
        version: number;
        keyId: string;
        data: string;
        iv: string;
        authTag: string;
        salt: string;
    };
}

/**
 * Encrypt credentials before storing in PSPConnection
 */
export async function encryptCredentials(credentials: PSPCredentials): Promise<EncryptedCredentials> {
    const plaintext = JSON.stringify(credentials);
    const encryptedData = await encrypt(plaintext);

    return {
        encrypted: true,
        data: encryptedData
    };
}

/**
 * Decrypt credentials from PSPConnection
 * Handles both legacy (plaintext) and new (encrypted) formats
 */
export async function decryptCredentials(storedCredentials: any): Promise<PSPCredentials> {
    // Check if credentials are already in encrypted format
    if (storedCredentials?.encrypted === true && storedCredentials?.data) {
        try {
            const decrypted = await decrypt(storedCredentials.data);
            return JSON.parse(decrypted);
        } catch (err: any) {
            logger.error('[CredentialsService] Failed to decrypt credentials', { error: err.message });
            throw new Error('Failed to decrypt PSP credentials');
        }
    }

    // Legacy format: plaintext JSON (should be migrated)
    logger.warn('[CredentialsService] ⚠️ Using plaintext credentials - MIGRATE TO ENCRYPTED');
    return storedCredentials as PSPCredentials;
}

/**
 * Get decrypted credentials for a specific PSP connection
 */
export async function getPSPCredentials(pspConnectionId: string): Promise<PSPCredentials> {
    const pspConnection = await prisma.pspConnection.findUnique({
        where: { id: pspConnectionId }
    });

    if (!pspConnection) {
        throw new Error(`PSP Connection not found: ${pspConnectionId}`);
    }

    return await decryptCredentials(pspConnection.credentials);
}

/**
 * Get all PSP connections for a merchant, with decrypted credentials
 */
export async function getMerchantPSPCredentials(
    merchantId: string,
    pspType?: string
): Promise<{ connection: any; credentials: PSPCredentials }[]> {
    const where: any = { merchantId };
    if (pspType) {
        where.pspType = pspType.toUpperCase();
    }

    const connections = await prisma.pspConnection.findMany({ where });

    return await Promise.all(connections.map(async (conn: any) => ({
        connection: conn,
        credentials: await decryptCredentials(conn.credentials)
    })));
}

/**
 * Create or Update a PSP connection with encrypted credentials
 */
export async function upsertPSPConnection(
    merchantId: string,
    pspType: string,
    credentials: PSPCredentials,
    options: { name?: string; isLive?: boolean; priority?: number } = {}
) {
    const encryptedCredentials = await encryptCredentials(credentials);

    // Check if connection already exists
    const existing = await prisma.pspConnection.findFirst({
        where: { merchantId, pspType: pspType.toUpperCase() }
    });

    const result = await (existing
        ? prisma.pspConnection.update({
            where: { id: existing.id },
            data: {
                credentials: encryptedCredentials as any,
                isLive: options.isLive ?? existing.isLive,
                priority: options.priority ?? existing.priority,
                name: options.name ?? existing.name,
            }
        })
        : prisma.pspConnection.create({
            data: {
                merchantId,
                pspType: pspType.toUpperCase(),
                name: options.name || `${pspType} Connection`,
                credentials: encryptedCredentials as any,
                isLive: options.isLive ?? false,
                priority: options.priority ?? 0,
            }
        }));

    // Audit Log (Masking sensitive credentials)
    AuditService.logAction({
        merchantId,
        action: existing ? 'PSP_CONNECTION_UPDATE' : 'PSP_CONNECTION_CREATE',
        resource: 'PSPConnection',
        resourceId: result.id,
        changes: {
            pspType: result.pspType,
            name: result.name,
            isLive: result.isLive,
            credentials: '[MASKED]'
        }
    }).catch(err => logger.error('[Audit] Failed to log PSP upsert', err));

    return result;
}

/**
 * Migration helper: Encrypt all existing plaintext credentials
 */
export async function migrateAllCredentialsToEncrypted(): Promise<{ migrated: number; skipped: number; errors: number }> {
    const connections = await prisma.pSPConnection.findMany();
    let migrated = 0;
    let skipped = 0;
    let errors = 0;

    for (const conn of connections) {
        const creds = conn.credentials as any;

        // Skip if already encrypted
        if (creds?.encrypted === true) {
            skipped++;
            continue;
        }

        try {
            const encrypted = await encryptCredentials(creds);
            await prisma.pspConnection.update({
                where: { id: conn.id },
                data: { credentials: encrypted as any }
            });
            migrated++;
            logger.info(`[Migration] Encrypted credentials for PSP ${conn.id}`);
        } catch (err: any) {
            errors++;
            logger.error(`[Migration] Failed to encrypt PSP ${conn.id}: ${err.message}`);
        }
    }

    return { migrated, skipped, errors };
}
