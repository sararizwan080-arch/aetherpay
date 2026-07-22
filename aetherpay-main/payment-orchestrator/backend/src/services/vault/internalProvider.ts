import crypto from 'crypto';
import prisma from '../../config/db';
import { logger } from '../../utils/logger';
import encryptionService from '../encryptionService';
import { VaultProvider, VaultTokenResponse, DetokenizedCard } from './provider';

/**
 * Internal Vault Provider
 * 
 * Stores card data in the local database using Envelope Encryption.
 * This is the fallback/default implementation, but brings the main backend 
 * into PCI DSS scope.
 */
export class InternalVaultProvider implements VaultProvider {
    name = 'InternalVault';

    async tokenize(merchantId: string, cardData: any): Promise<VaultTokenResponse> {
        try {
            if (!cardData.number || cardData.number.length < 13) throw new Error('Invalid card number');

            const encryptedData = await encryptionService.encryptCardData({
                number: cardData.number,
                expiryMonth: String(cardData.expiry_month),
                expiryYear: String(cardData.expiry_year)
            });

            const storagePayload = JSON.stringify(encryptedData);
            const bin = cardData.number.substring(0, 6);
            const last4 = cardData.number.slice(-4);

            let brand = 'OTHER';
            if (cardData.number.startsWith('4')) brand = 'VISA';
            else if (cardData.number.startsWith('5')) brand = 'MASTERCARD';
            else if (cardData.number.startsWith('3')) brand = 'AMEX';

            const tokenId = crypto.randomUUID();
            const expiresAt = new Date(Date.now() + 3600000);

            await prisma.paymentToken.create({
                data: {
                    id: tokenId,
                    merchantId,
                    encryptedData: storagePayload,
                    keyVersion: encryptionService.getCurrentKeyVersion(),
                    keyId: encryptedData.keyId,
                    cardLast4: last4,
                    cardBrand: brand,
                    bin: bin,
                    fingerprint: await encryptionService.hash(cardData.number + cardData.expiry_year),
                    status: 'ACTIVE',
                    expiresAt: expiresAt
                }
            });

            return { token: tokenId, brand, last4, bin, expiresAt };
        } catch (error) {
            logger.error('[InternalVault] Tokenization failed', error);
            throw new Error('Internal tokenization failure');
        }
    }

    async detokenize(tokenId: string): Promise<DetokenizedCard> {
        const tokenRecord = await prisma.paymentToken.findUnique({ where: { id: tokenId } });
        if (!tokenRecord) throw new Error('Token not found');
        if (tokenRecord.status !== 'ACTIVE') throw new Error('Token is not active');

        const encryptedData = JSON.parse(tokenRecord.encryptedData);
        const decryptedPayload = await encryptionService.decryptCardData(encryptedData);

        return {
            number: decryptedPayload.number,
            expiry_month: parseInt(decryptedPayload.expiryMonth),
            expiry_year: parseInt(decryptedPayload.expiryYear)
        };
    }

    async listTokens(merchantId: string): Promise<Array<any>> {
        const tokens = await prisma.paymentToken.findMany({
            where: { merchantId, status: 'ACTIVE' },
            orderBy: { createdAt: 'desc' }
        });

        return tokens.map((t: any) => ({
            id: t.id,
            brand: t.cardBrand,
            last4: t.cardLast4,
            expiry_month: 0, // Placeholder
            expiry_year: 0,
            created_at: t.createdAt
        }));
    }
}
