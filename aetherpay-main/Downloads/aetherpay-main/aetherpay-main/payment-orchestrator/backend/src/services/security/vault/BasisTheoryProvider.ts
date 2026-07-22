import { IVaultProvider, VaultToken, DetokenizedCard } from './IVaultProvider';
import axios from 'axios';
import { logger } from '../../../utils/logger';

/**
 * Basis Theory Vault Provider
 * 
 * Enterprise-grade external vault.
 * Offloads PCI compliance scope completely.
 */
export class BasisTheoryProvider implements IVaultProvider {
    name = 'basis-theory';
    private apiKey: string;
    private apiUrl = 'https://api.basistheory.com';

    constructor(apiKey: string) {
        this.apiKey = apiKey;
    }

    async tokenize(data: DetokenizedCard, metadata?: any): Promise<VaultToken> {
        try {
            const response = await axios.post(
                `${this.apiUrl}/tokens`,
                {
                    type: 'card',
                    data: {
                        number: data.number,
                        expiration_month: data.expMonth,
                        expiration_year: data.expYear,
                        cvc: data.cvc
                    },
                    metadata
                },
                {
                    headers: { 'BT-API-KEY': this.apiKey }
                }
            );

            const responseData = (response.data as any);
            return {
                id: responseData.id,
                metadata: responseData.metadata
            };
        } catch (error: any) {
            logger.error('[BasisTheory] Tokenization failed', { error: error.message });
            throw new Error('Vault provider failure');
        }
    }

    async detokenize(tokenId: string): Promise<DetokenizedCard> {
        // NOTE: This usually requires a higher-privilege API key than the public one
        try {
            const response = await axios.get(
                `${this.apiUrl}/tokens/${tokenId}`,
                {
                    headers: { 'BT-API-KEY': this.apiKey }
                }
            );

            const card = (response.data as any).data;
            return {
                number: card.number,
                expMonth: card.expiration_month,
                expYear: card.expiration_year,
                cvc: card.cvc
            };
        } catch (error: any) {
            logger.error('[BasisTheory] Detokenization failed', { error: error.message });
            throw new Error('Vault provider failure');
        }
    }
}
