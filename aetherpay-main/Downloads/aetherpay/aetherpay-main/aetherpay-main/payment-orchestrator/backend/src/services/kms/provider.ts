export interface KMSProvider {
    name: string;

    /**
     * Encrypt data using a master key (KEK) managed by the KMS
     * The returned ciphertext MUST contain all necessary metadata (e.g. IV) for decryption.
     */
    encrypt(plaintext: Buffer, keyId?: string): Promise<{ ciphertext: Buffer; keyId: string }>;

    /**
     * Decrypt data using a master key (KEK) managed by the KMS
     */
    decrypt(ciphertext: Buffer, keyId: string): Promise<Buffer>;

    /**
     * Generate a new Data Encryption Key (DEK)
     * Returns both plaintext DEK (for immediate use) and encrypted DEK (for storage)
     * This implements "Envelope Encryption"
     */
    generateDataKey(keyId?: string): Promise<{ plaintext: Buffer; ciphertext: Buffer; keyId: string }>;
}
