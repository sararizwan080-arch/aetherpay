import prisma from '../config/db';
import { decrypt } from './encryptionService';
import { logger } from '../utils/logger';

export class PlatformService {
    private static instance: PlatformService;

    private constructor() { }

    public static getInstance(): PlatformService {
        if (!PlatformService.instance) {
            PlatformService.instance = new PlatformService();
        }
        return PlatformService.instance;
    }

    /**
     * Get the Platform Configuration (Singleton)
     */
    async getConfig() {
        // In future, cache this for 1-5 minutes
        const config = await prisma.platformConfig.findFirst();
        return config;
    }

    /**
     * Get Decrypted Stripe Secret Key
     */
    async getStripeSecretKey(): Promise<string> {
        const config = await this.getConfig();

        if (!config) {
            // Fallback for bootstrap
            logger.warn('PlatformConfig not found in DB. Falling back to env.');
            return process.env.STRIPE_SECRET_KEY || '';
        }

        if (config.stripeSecretKey) {
            try {
                // Parse the stored string into EncryptedData object
                const encryptedData = typeof config.stripeSecretKey === 'string'
                    ? JSON.parse(config.stripeSecretKey)
                    : config.stripeSecretKey;

                return await decrypt(encryptedData);
            } catch (error) {
                logger.error('Failed to decrypt platform Stripe key', { error });
                return process.env.STRIPE_SECRET_KEY || ''; // Fallback
            }
        }

        return process.env.STRIPE_SECRET_KEY || '';
    }

    /**
     * Get Decrypted Stripe Webhook Secret
     */
    async getStripeWebhookSecret(): Promise<string> {
        const config = await this.getConfig();
        if (config?.stripeWebhookSecret) {
            try {
                // If encrypted, decrypt. If plain string, return/decrypt?
                // Assuming it's encrypted similarly to secret key for security
                const encryptedData = typeof config.stripeWebhookSecret === 'string'
                    ? JSON.parse(config.stripeWebhookSecret)
                    : config.stripeWebhookSecret;
                return await decrypt(encryptedData);
            } catch (ignore) {
                // Try returning as is if not JSON (legacy or plain)
                if (typeof config.stripeWebhookSecret === 'string') return config.stripeWebhookSecret;
            }
        }
        return process.env.STRIPE_WEBHOOK_SECRET || '';
    }

    /**
     * Get Stripe Protocol (Publishable Key)
     */
    async getStripePublishableKey(): Promise<string> {
        const config = await this.getConfig();
        return config?.stripePublishableKey || process.env.STRIPE_PUBLISHABLE_KEY || '';
    }

    /**
     * Check if Platform is in Live Mode
     */
    async isLiveMode(): Promise<boolean> {
        const config = await this.getConfig();
        return config?.isLiveMode || false;
    }
}

export const platformService = PlatformService.getInstance();
