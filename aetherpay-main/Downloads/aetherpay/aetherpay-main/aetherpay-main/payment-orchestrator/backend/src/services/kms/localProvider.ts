import crypto from 'crypto';
import { KMSProvider } from './provider';
import { logger } from '../../utils/logger';

export class LocalKMSProvider implements KMSProvider {
    name = 'LocalKMS';
    private masterKey: Buffer;

    constructor() {
        if (process.env.NODE_ENV === 'production') {
            logger.error('🚨 CRITICAL: LOCAL KMS IS FORBIDDEN IN PRODUCTION. SHUTTING DOWN.');
            throw new Error('LocalKMSProvider is not allowed in production. Configure a real KMS provider (AWS/GCP/Azure).');
        }

        // Use ENCRYPTION_KEY as the "Master Key" (KEK)
        const key = process.env.ENCRYPTION_KEY || 'default-dev-key-do-not-use-in-prod-32-bytes!';
        this.masterKey = Buffer.from(key, 'utf-8').subarray(0, 32);

        // Pad if too short
        if (this.masterKey.length < 32) {
            const padded = Buffer.alloc(32);
            this.masterKey.copy(padded);
            this.masterKey = padded;
        }
    }

    async encrypt(plaintext: Buffer, _keyId?: string): Promise<{ ciphertext: Buffer; keyId: string }> {
        const iv = crypto.randomBytes(12); // AES-GCM IV is 12 bytes
        const cipher = crypto.createCipheriv('aes-256-gcm', this.masterKey, iv);

        const encrypted = Buffer.concat([
            cipher.update(plaintext),
            cipher.final()
        ]);

        const tag = cipher.getAuthTag();
        const finalCiphertext = Buffer.concat([encrypted, tag]); // Append tag to ciphertext

        // Pack Metadata: [1-byte IV length] [IV] [Ciphertext]
        const ivLen = Buffer.from([iv.length]);
        const combined = Buffer.concat([ivLen, iv, finalCiphertext]);

        return {
            ciphertext: combined,
            keyId: 'local-master'
        };
    }

    async decrypt(ciphertext: Buffer, _keyId: string): Promise<Buffer> {
        // Unpack Metadata
        const ivLen = ciphertext[0];
        const iv = ciphertext.subarray(1, 1 + ivLen);
        const actualCiphertextWithTag = ciphertext.subarray(1 + ivLen);

        // split tag from ciphertext
        const tagLength = 16;
        const actualCiphertext = actualCiphertextWithTag.subarray(0, actualCiphertextWithTag.length - tagLength);
        const tag = actualCiphertextWithTag.subarray(actualCiphertextWithTag.length - tagLength);

        const decipher = crypto.createDecipheriv('aes-256-gcm', this.masterKey, iv);
        decipher.setAuthTag(tag);

        return Buffer.concat([
            decipher.update(actualCiphertext),
            decipher.final()
        ]);
    }

    async generateDataKey(keyId?: string): Promise<{ plaintext: Buffer; ciphertext: Buffer; keyId: string }> {
        // 1. Generate random DEK
        const dek = crypto.randomBytes(32);

        // 2. Encrypt DEK with Master Key (Provider handles its own wrapping metadata)
        const { ciphertext, keyId: masterKeyId } = await this.encrypt(dek, keyId);

        return {
            plaintext: dek,
            ciphertext: ciphertext,
            keyId: masterKeyId
        };
    }
}
