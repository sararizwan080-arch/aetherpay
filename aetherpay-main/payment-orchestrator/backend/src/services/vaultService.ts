import { VaultProvider, VaultTokenResponse, DetokenizedCard } from './vault/provider';
import { InternalVaultProvider } from './vault/internalProvider';
import { logger } from '../utils/logger';

/**
 * Vault Service
 * 
 * Main entry point for secure card storage.
 * Acts as a factory/proxy delegating to a concrete VaultProvider.
 */
export class VaultService {
    private static provider: VaultProvider;

    private static getProvider(): VaultProvider {
        if (!this.provider) {
            // Future-proofing: Support multiple providers via env var
            const providerType = process.env.VAULT_PROVIDER || 'internal';

            if (providerType === 'internal') {
                this.provider = new InternalVaultProvider();
                logger.info('[VaultService] Initialized with Internal DB Vault');
            } else {
                // Fallback or future VGS/Skyflow
                throw new Error(`Unsupported Vault Provider: ${providerType}`);
            }
        }
        return this.provider;
    }

    static async tokenize(merchantId: string, cardData: any): Promise<VaultTokenResponse> {
        return this.getProvider().tokenize(merchantId, cardData);
    }

    static async detokenize(tokenId: string): Promise<DetokenizedCard> {
        return this.getProvider().detokenize(tokenId);
    }

    /**
     * List active tokens (Helper that still uses prisma directly for now)
     * To be moved into provider interface if external vaults need specialized listing.
     */
    static async listTokens(merchantId: string) {
        return this.getProvider().listTokens(merchantId);
    }
}

export default VaultService;
