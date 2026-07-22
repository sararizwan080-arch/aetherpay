/**
 * KEY MANAGEMENT SERVICE (KMS)
 * 
 * Abstraction layer for cryptographic key management.
 * Supports multiple providers for dev/prod environments.
 * 
 * @module services/kmsService
 */

import { KMSProvider } from './kms/provider';
import { LocalKMSProvider } from './kms/localProvider';
import { AwsKmsProvider } from './kms/awsProvider';
import { logger } from '../utils/logger';

export class KMSService {
    private provider: KMSProvider;

    constructor() {
        // Factory logic to choose provider
        if (process.env.KMS_PROVIDER === 'aws') {
            this.provider = new AwsKmsProvider();
            logger.info('[KMSService] Initialized with AWS KMS Provider');
        } else if (process.env.NODE_ENV === 'production') {
            // Safety check for production
            logger.error('🚨 CRITICAL: KMS_PROVIDER is not set to a secure provider in production!');
            throw new Error('Insecure KMS configuration in production.');
        } else {
            this.provider = new LocalKMSProvider();
            logger.info('[KMSService] Initialized with Local KMS Provider (Dev Only)');
        }
    }

    async encrypt(plaintext: Buffer): Promise<{ ciphertext: Buffer; keyId: string }> {
        return this.provider.encrypt(plaintext);
    }

    async decrypt(ciphertext: Buffer, keyId: string): Promise<Buffer> {
        return this.provider.decrypt(ciphertext, keyId);
    }

    async generateDataKey(): Promise<{ plaintext: Buffer; ciphertext: Buffer; keyId: string }> {
        return this.provider.generateDataKey();
    }

    /**
     * Get the name of current provider (for health checks/audit)
     */
    getProviderName(): string {
        return this.provider.name;
    }
}

export const kmsService = new KMSService();
export default kmsService;
