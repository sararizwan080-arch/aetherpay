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
        const providerType = (process.env.KMS_PROVIDER || 'local').toLowerCase();
        
        if (providerType === 'aws') {
            this.provider = new AwsKmsProvider();
            logger.info('[KMSService] Initialized with AWS KMS Provider');
        } else {
            if (process.env.NODE_ENV === 'production' && providerType !== 'local' && providerType !== 'software') {
                logger.warn('⚠️ [KMSService] KMS_PROVIDER not set to AWS in production. Defaulting to Local/Software KMS.');
            }
            this.provider = new LocalKMSProvider();
            logger.info('[KMSService] Initialized with Local KMS Provider');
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
