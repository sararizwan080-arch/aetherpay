/**
 * Network Tokenization Service
 * 
 * Provides Visa/Mastercard network token management for:
 * - 15-20% higher approval rates
 * - Cross-PSP card portability
 * - Apple Pay / Google Pay compatibility
 * 
 * @module services/tokenizationService
 */
import prisma from '../config/db';
import { logger } from '../utils/logger';
import encryptionService from './encryptionService';
import { ApplicationError, BadRequestError } from '../utils/ApplicationError';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface CardData {
    pan: string;        // Primary Account Number
    expMonth: string;
    expYear: string;
    cvv?: string;       // Only for initial tokenization
    cardholderName?: string;
}

export interface NetworkTokenResult {
    id: string;
    networkTokenId: string;     // Token from Visa/Mastercard
    network: 'VISA' | 'MASTERCARD' | 'AMEX' | 'DISCOVER';
    status: 'ACTIVE' | 'SUSPENDED' | 'DELETED';
    createdAt: Date;
    updatedAt: Date;
}

export interface TokenizationResult {
    success: boolean;
    tokenId?: string;
    networkTokenId?: string;
    last4?: string;
    error?: string;
}

export interface TokenUsageResult {
    success: boolean;
    cryptogram?: string;
    eci?: string;
    error?: string;
}

// ============================================================================
// NETWORK TOKEN SERVICE
// ============================================================================

export const tokenizationService = {
    /**
     * Tokenize a card with the card network
     * Creates a network-level token for higher approval rates
     */
    async tokenizeCard(
        merchantId: string,
        cardData: CardData
    ): Promise<TokenizationResult> {
        try {
            logger.info('[Tokenization] Starting network tokenization', {
                merchantId,
                last4: cardData.pan.slice(-4)
            });

            // 1. Validate card data
            if (!this.validateCardNumber(cardData.pan)) {
                throw new BadRequestError('Invalid card number');
            }

            // 2. Detect card network
            const network = this.detectNetwork(cardData.pan);

            // 3. Create network token (simulated - in production, call Visa/MC APIs)
            const networkTokenData = await this.createNetworkToken(merchantId, cardData, network);

            // 4. Create a PaymentToken first (required by schema)
            const fingerprint = await encryptionService.hash(cardData.pan + cardData.expMonth + cardData.expYear);

            // Check if exists first to avoid duplicates
            let paymentToken = await prisma.paymentToken.findFirst({
                where: { merchantId, fingerprint, status: 'ACTIVE' }
            });

            if (!paymentToken) {
                // Encrypt payload consistent with vaultService
                const sensitivePayload = {
                    pan: cardData.pan,
                    expMonth: cardData.expMonth,
                    expYear: cardData.expYear,
                    cardholderName: cardData.cardholderName
                };
                const encryptedData = await encryptionService.encrypt(JSON.stringify(sensitivePayload));

                paymentToken = await prisma.paymentToken.create({
                    data: {
                        merchantId,
                        encryptedData: JSON.stringify(encryptedData),
                        cardLast4: cardData.pan.slice(-4),
                        cardBrand: network,
                        bin: cardData.pan.substring(0, 6),
                        fingerprint,
                        status: 'ACTIVE',
                        keyId: 'primary',
                        keyVersion: 2,
                        expiresAt: new Date(Number(`20${cardData.expYear}`), Number(cardData.expMonth), 0)
                    }
                });
            }

            // 5. Store Network Token
            // NetworkToken in schema does NOT have merchantId, last4, etc.
            // It links to PaymentToken.
            const storedToken = await prisma.networkToken.create({
                data: {
                    paymentTokenId: paymentToken.id,
                    network, // Schema matches: network String
                    tokenNumber: networkTokenData.tokenId, // Encrypted token from network
                    tokenExpiry: `${networkTokenData.tokenExpMonth}/${networkTokenData.tokenExpYear}`,
                    status: 'ACTIVE',
                    tokenRequestorId: `TRID_${Date.now()}`
                }
            });

            logger.info('[Tokenization] Network token created', {
                tokenId: storedToken.id,
                network
            });

            return {
                success: true,
                tokenId: storedToken.id,
                networkTokenId: networkTokenData.tokenId,
                last4: cardData.pan.slice(-4)
            };

        } catch (error) {
            const err = error instanceof Error ? error : new Error(String(error));
            logger.error('[Tokenization] Failed', { error: err.message });
            return {
                success: false,
                error: err.message
            };
        }
    },

    /**
     * Get a cryptogram for transaction
     * This is the key benefit - dynamic cryptogram per transaction
     */
    async getCryptogram(tokenId: string): Promise<TokenUsageResult> {
        try {
            const token = await prisma.networkToken.findUnique({
                where: { id: tokenId }
            });

            if (!token || token.status !== 'ACTIVE') {
                throw new BadRequestError('Token not found or inactive');
            }

            // In production, call network API for dynamic cryptogram
            const cryptogram = await this.requestNetworkCryptogram({
                network: token.network,
                networkTokenId: token.tokenNumber
            });

            logger.info('[Tokenization] Cryptogram generated', { tokenId });

            return {
                success: true,
                cryptogram: cryptogram.value,
                eci: cryptogram.eci
            };

        } catch (error) {
            const err = error instanceof Error ? error : new Error(String(error));
            logger.error('[Tokenization] Cryptogram failed', { error: err.message });
            return {
                success: false,
                error: err.message
            };
        }
    },

    /**
     * Suspend a network token
     */
    async suspendToken(tokenId: string, merchantId: string): Promise<boolean> {
        // Since NetworkToken doesn't have merchantId, we must verify ownership via PaymentToken
        const token = await prisma.networkToken.findFirst({
            where: {
                id: tokenId
            }
        });

        if (!token) {
            throw new BadRequestError('Token not found');
        }

        // Verify merchant ownership
        const paymentToken = await prisma.paymentToken.findUnique({
            where: { id: token.paymentTokenId }
        });

        if (!paymentToken || paymentToken.merchantId !== merchantId) {
            throw new BadRequestError('Token not found or unauthorized');
        }

        await prisma.networkToken.update({
            where: { id: tokenId },
            data: { status: 'SUSPENDED', updatedAt: new Date() }
        });

        logger.info('[Tokenization] Token suspended', { tokenId });
        return true;
    },

    /**
     * Delete a network token
     */
    async deleteToken(tokenId: string, merchantId: string): Promise<boolean> {
        const token = await prisma.networkToken.findFirst({
            where: { id: tokenId }
        });

        if (!token) {
            throw new BadRequestError('Token not found');
        }

        // Verify ownership
        const paymentToken = await prisma.paymentToken.findUnique({
            where: { id: token.paymentTokenId }
        });

        if (!paymentToken || paymentToken.merchantId !== merchantId) {
            throw new BadRequestError('Token not found or unauthorized');
        }

        // Soft delete - mark as deleted but keep record
        await prisma.networkToken.update({
            where: { id: tokenId },
            data: { status: 'DELETED', updatedAt: new Date() }
        });

        logger.info('[Tokenization] Token deleted', { tokenId });
        return true;
    },

    /**
     * List tokens for a merchant
     */
    async listTokens(merchantId: string, options: { page?: number; limit?: number } = {}) {
        const page = options.page || 1;
        const limit = options.limit || 20;

        // Find PaymentTokens for this merchant, then find NetworkTokens
        const paymentTokens = await prisma.paymentToken.findMany({
            where: { merchantId },
            select: { id: true }
        });

        const paymentTokenIds = paymentTokens.map((pt: any) => pt.id);

        const [tokens, total] = await Promise.all([
            prisma.networkToken.findMany({
                where: {
                    paymentTokenId: { in: paymentTokenIds },
                    status: { not: 'DELETED' }
                },
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { createdAt: 'desc' }
            }),
            prisma.networkToken.count({
                where: {
                    paymentTokenId: { in: paymentTokenIds },
                    status: { not: 'DELETED' }
                }
            })
        ]);

        return {
            tokens: tokens.map((t: any) => ({
                id: t.id,
                network: t.network,
                status: t.status,
                createdAt: t.createdAt,
            })),
            total,
            page,
            pages: Math.ceil(total / limit)
        };
    },

    // ========================================================================
    // HELPER METHODS
    // ========================================================================

    /**
     * Validate card number using Luhn algorithm
     */
    validateCardNumber(pan: string): boolean {
        const digits = pan.replace(/\D/g, '');
        if (digits.length < 13 || digits.length > 19) return false;

        let sum = 0;
        let isEven = false;

        for (let i = digits.length - 1; i >= 0; i--) {
            let digit = parseInt(digits[i], 10);

            if (isEven) {
                digit *= 2;
                if (digit > 9) digit -= 9;
            }

            sum += digit;
            isEven = !isEven;
        }

        return sum % 10 === 0;
    },

    /**
     * Detect card network from BIN
     */
    detectNetwork(pan: string): 'VISA' | 'MASTERCARD' | 'AMEX' | 'DISCOVER' {
        const digits = pan.replace(/\D/g, '');

        if (digits.startsWith('4')) return 'VISA';
        if (/^5[1-5]/.test(digits) || /^2[2-7]/.test(digits)) return 'MASTERCARD';
        if (/^3[47]/.test(digits)) return 'AMEX';
        if (/^6(?:011|5)/.test(digits)) return 'DISCOVER';

        return 'VISA'; // Default
    },

    /**
     * Create network token (simulated - in production, call real APIs)
     */
    async createNetworkToken(
        merchantId: string,
        cardData: CardData,
        network: string
    ): Promise<{ tokenId: string; tokenExpMonth: string; tokenExpYear: string }> {
        // In production:
        // - VISA: Call Visa Token Service (VTS) API
        // - MASTERCARD: Call Mastercard Digital Enablement Service (MDES) API
        // - AMEX: Call American Express Token Service API

        // Simulated response
        const tokenId = `NT_${network}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        // Network tokens typically expire 4 years after card expiry
        const cardExpYear = parseInt(cardData.expYear);
        const tokenExpYear = (cardExpYear > 2000 ? cardExpYear : 2000 + cardExpYear) + 4;

        logger.debug('[Tokenization] Network token created (simulated)', { network, tokenId });

        return {
            tokenId,
            tokenExpMonth: cardData.expMonth,
            tokenExpYear: tokenExpYear.toString()
        };
    },

    /**
     * Request dynamic cryptogram from network
     */
    async requestNetworkCryptogram(token: { network: string; networkTokenId: string }): Promise<{ value: string; eci: string }> {
        // In production, call network API for transaction-specific cryptogram
        // This is what provides the 15-20% approval rate improvement

        const cryptogram = Buffer.from(
            `${token.networkTokenId}:${Date.now()}:${Math.random()}`
        ).toString('base64').substring(0, 28);

        // ECI indicates authentication level
        const eci = token.network === 'VISA' ? '07' : '02';

        return { value: cryptogram, eci };
    }
};

export default tokenizationService;
