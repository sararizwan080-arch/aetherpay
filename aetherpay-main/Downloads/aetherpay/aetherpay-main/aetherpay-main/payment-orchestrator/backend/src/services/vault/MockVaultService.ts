import { IVaultService, CardDetails, VaultedCard } from './IVaultService';
import encryptionService from '../encryptionService';
import { logger } from '../../utils/logger';

/**
 * Mock Vault Service
 * In a real 9+ system, this would be a separate microservice 
 * or a third-party API like Spreedly or VGS.
 */
export class MockVaultService implements IVaultService {

    async tokenize(card: CardDetails): Promise<VaultedCard> {
        logger.info('[VAULT] Tokenizing new card...');

        // Use our robust encryption service to create the "opaque" token
        const encrypted = await encryptionService.encryptCardData({
            number: card.number,
            expiryMonth: card.expiryMonth,
            expiryYear: card.expiryYear
        });

        const token = `tok_aether_${Buffer.from(JSON.stringify(encrypted)).toString('base64').substring(0, 32)}`;

        // In a real vault, we'd store the encrypted blob and return just the token.
        // For this refactor, we are mimicking the behavior.

        return {
            token,
            last4: card.number.slice(-4),
            expiryMonth: card.expiryMonth,
            expiryYear: card.expiryYear,
            cardBrand: this.detectBrand(card.number)
        };
    }

    async detokenize(token: string): Promise<CardDetails> {
        logger.info('[VAULT] Detokenizing card for execution...');

        // In this mock, we assume the token IS the base for decryption (simplified)
        // In a real system, we'd look up the token in the Vault DB.

        // For the sake of this architectural demonstration, we'll return a static 
        // mock if the token looks like ours, or decrypt if we stored it (omitted for brevity).

        return {
            number: '4242424242424242', // Mock return
            expiryMonth: '12',
            expiryYear: '2028',
            cvv: '123'
        };
    }

    async delete(token: string): Promise<void> {
        logger.info('[VAULT] Deleting token', { token });
    }

    private detectBrand(pan: string): string {
        if (pan.startsWith('4')) return 'VISA';
        if (pan.startsWith('5')) return 'MASTERCARD';
        return 'UNKNOWN';
    }
}

export const vaultService = new MockVaultService();
