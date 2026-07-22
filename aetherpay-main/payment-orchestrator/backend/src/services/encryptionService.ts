/**
 * ENCRYPTION SERVICE
 * 
 * PCI-DSS Compliant Envelope Encryption.
 * Uses KMS abstraction to generate DEKs (Data Encryption Keys).
 * Master keys (KEKs) never touch application memory in clear (when using proper KMS provider).
 * 
 * @module services/encryptionService
 */

import crypto from 'crypto';
import { logger } from '../utils/logger';
import kmsService from './kmsService';

export interface EncryptedData {
    version: number;
    keyId: string;
    data: string;
    iv: string;
    authTag: string;
    salt: string;        // Kept for backward compatibility compatibility
    encryptedKey?: string; // New: For Envelope Encryption (Wrapped DEK)
}

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 12 bytes standard for GCM
const AUTH_TAG_LENGTH = 16;
const SALT_LENGTH = 64; // Kept for legacy compatibility if needed

// 🛡️ SECURITY: Use env validation - fails at startup if missing in production
// See config/env.ts for validation logic
const FINGERPRINT_SALT = process.env.PAN_FINGERPRINT_SALT || (() => {
    if (process.env.NODE_ENV === 'production') {
        throw new Error('PAN_FINGERPRINT_SALT is required in production');
    }
    console.warn('⚠️ WARNING: Using development-only fingerprint salt');
    return 'dev-only-fingerprint-salt-' + process.env.USER;
})();

/**
 * One-way hash for deduplication/fingerprinting (SHA-256)
 */
export async function hash(data: string): Promise<string> {
    return crypto.createHmac('sha256', FINGERPRINT_SALT)
        .update(data)
        .digest('hex');
}

/**
 * Encrypt data using Envelope Encryption (KMS)
 */
export async function encrypt(plaintext: string): Promise<EncryptedData> {
    try {
        // 1. Generate a new Data Encryption Key (DEK) from KMS
        // Returns plaintext DEK (mapped to memory) and encrypted DEK (for storage)
        const { plaintext: dek, ciphertext: wrappedDek, keyId } = await kmsService.generateDataKey();

        // 2. Encrypt the actual data with the DEK
        const iv = crypto.randomBytes(IV_LENGTH);
        const cipher = crypto.createCipheriv(ALGORITHM, dek, iv);

        let encrypted = cipher.update(plaintext, 'utf8', 'hex');
        encrypted += cipher.final('hex');

        const authTag = cipher.getAuthTag();

        // 3. Zero out the DEK in memory (best effort)
        dek.fill(0);

        return {
            version: 2, // Version 2 implies Envelope Encryption
            keyId: keyId,
            data: encrypted,
            iv: iv.toString('hex'),
            authTag: authTag.toString('hex'),
            salt: '', // Not used in v2
            encryptedKey: wrappedDek.toString('hex')
        };
    } catch (error) {
        logger.error('Encryption failed', error);
        throw new Error('Encryption service failure');
    }
}

/**
 * Decrypt data using Envelope Encryption
 */
export async function decrypt(encryptedData: EncryptedData): Promise<string> {
    try {
        // Version 1 (Legacy): Static Key Map
        if (encryptedData.version === 1) {
            throw new Error('Legacy v1 encryption not supported in strict mode');
        }

        // Version 2: Envelope Encryption
        if (!encryptedData.encryptedKey) {
            throw new Error('Missing encrypted key for decryption');
        }

        // 1. Decrypt the DEK using KMS (Opaque blob handling)
        const wrappedDek = Buffer.from(encryptedData.encryptedKey, 'hex');
        const dek = await kmsService.decrypt(wrappedDek, encryptedData.keyId);

        // Validate DEK length for AES-256
        if (dek.length !== 32) {
            throw new Error(`Invalid DEK length: expected 32 bytes for AES-256, got ${dek.length}`);
        }

        // 2. Decrypt the data with DEK
        const decipher = crypto.createDecipheriv(
            ALGORITHM,
            dek,
            Buffer.from(encryptedData.iv, 'hex')
        );

        // Set auth tag for GCM authentication
        const authTagBuffer = Buffer.from(encryptedData.authTag, 'hex');
        if (authTagBuffer.length !== AUTH_TAG_LENGTH) {
            throw new Error(`Invalid auth tag length: expected ${AUTH_TAG_LENGTH}, got ${authTagBuffer.length}`);
        }
        decipher.setAuthTag(authTagBuffer);

        let decrypted = decipher.update(encryptedData.data, 'hex', 'utf8');
        decrypted += decipher.final('utf8');

        // Zero out DEK
        dek.fill(0);

        return decrypted;
    } catch (error) {
        logger.error('Decryption failed', error);

        if (error instanceof Error) {
            const message = error.message;

            if (message.includes('Legacy v1 encryption not supported') ||
                message.includes('Missing encrypted key')) {
                throw error;
            }

            throw new Error(`Decryption service failure: ${message}`);
        }

        throw new Error('Decryption service failure');
    }
}

/**
 * Rotate encryption key (Re-encrypt data with new KEK)
 */
export async function rotateKey(_newKey: string): Promise<number> {
    // In Envelope Encryption, "Key Rotation" usually means re-encrypting the DEKs with a new KEK.
    // This is a complex operation requiring database iteration.
    // For now, we'll log it as a TODO.
    logger.info('Key rotation requested - requires KEK re-wrapping');
    return 2;
}

/**
 * Re-encrypt data
 */
export async function reEncrypt(encryptedData: EncryptedData): Promise<EncryptedData> {
    const plaintext = await decrypt(encryptedData);
    return encrypt(plaintext);
}

/**
 * Get current active key version
 */
export function getCurrentKeyVersion(): number {
    return 2;
}

/**
 * Encrypt card data for PCI compliance
 */
export async function encryptCardData(cardData: {
    number: string;
    expiryMonth: string;
    expiryYear: string;
    cvv?: string; // Optional in type, but MUST be stripped
    cvc?: string;
}): Promise<EncryptedData> {
    // SECURITY: CVV EXPLICITLY REMOVED to satisfy PCI-DSS Req 3.2.2
    // We create a new object and strictly pick only allowable fields
    const safeData = {
        number: cardData.number,
        expiryMonth: cardData.expiryMonth,
        expiryYear: cardData.expiryYear,
        // NEVER include cvv/cvc here
    };

    const plaintext = JSON.stringify(safeData);
    return await encrypt(plaintext);
}

/**
 * Decrypt card data
 */
export async function decryptCardData(encryptedData: EncryptedData): Promise<{
    number: string;
    expiryMonth: string;
    expiryYear: string;
}> {
    const plaintext = await decrypt(encryptedData);
    // Ensure CVV is never returned even if legacy data has it
    const data = JSON.parse(plaintext);
    delete data.cvv;
    delete data.cvc;
    return data;
}

export default {
    encrypt,
    decrypt,
    rotateKey,
    reEncrypt,
    getCurrentKeyVersion,
    encryptCardData,
    decryptCardData,
    hash,
};
