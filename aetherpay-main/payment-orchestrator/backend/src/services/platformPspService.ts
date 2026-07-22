/**
 * Platform PSP Service
 * 
 * Admin-only service for managing platform-owned PSPs (hidden & visible).
 * These PSPs are used for routing when merchants don't have their own,
 * or as fallback in cascade scenarios.
 * 
 * @module services/platformPspService
 */

import prisma from '../config/db';
import { PspVisibility, PayoutMethod } from '@repo/database';
import { logger } from '../utils/logger';
import encryptionService from './encryptionService';

export interface CreatePlatformPspInput {
    name: string;
    pspType: string;
    credentials: Record<string, string>;
    visibility: 'HIDDEN' | 'VISIBLE';
    payoutMethod: PayoutMethod;
    isLive?: boolean;
    priority?: number;
    supportedCountries?: string[];
    supportedIndustries?: string[];
    displayName?: string;
}

export const platformPspService = {
    /**
     * Create a platform-owned PSP (admin only)
     * merchantId is NULL for platform PSPs
     */
    async createPlatformPsp(input: CreatePlatformPspInput) {
        logger.info('[Platform PSP] Creating platform PSP', {
            name: input.name,
            visibility: input.visibility,
            payoutMethod: input.payoutMethod
        });

        // Encrypt credentials before storage
        const credentialsString = JSON.stringify(input.credentials);
        const encryptedCredentials = await encryptionService.encrypt(credentialsString);

        const psp = await prisma.pspConnection.create({
            data: {
                merchantId: null, // Platform-owned
                name: input.name,
                pspType: input.pspType,
                credentials: encryptedCredentials as any,
                visibility: input.visibility as PspVisibility,
                payoutMethod: input.payoutMethod,
                isLive: input.isLive ?? false,
                priority: input.priority ?? 0,
                supportedCountries: input.supportedCountries ?? [],
                supportedIndustries: input.supportedIndustries ?? [],
                displayName: input.displayName ?? 'AetherPay Network'
            }
        });

        logger.info('[Platform PSP] Created', { id: psp.id, name: psp.name });
        return psp;
    },

    /**
     * List all platform PSPs (admin only)
     */
    async listPlatformPsps() {
        return prisma.pspConnection.findMany({
            where: { merchantId: null },
            orderBy: { priority: 'desc' },
            select: {
                id: true,
                name: true,
                pspType: true,
                visibility: true,
                payoutMethod: true,
                isLive: true,
                priority: true,
                supportedCountries: true,
                supportedIndustries: true,
                displayName: true,
                createdAt: true,
                // Exclude credentials for security
            }
        });
    },

    /**
     * Get platform PSPs available for routing
     * Optionally filtered by payout method preference
     */
    async getRoutingCandidates(options?: {
        payoutMethod?: PayoutMethod;
        country?: string;
        industry?: string;
    }) {
        const where: any = {
            merchantId: null,
            visibility: { in: ['HIDDEN', 'VISIBLE'] },
            isLive: true
        };

        if (options?.payoutMethod) {
            where.payoutMethod = options.payoutMethod;
        }

        const psps = await prisma.pspConnection.findMany({
            where,
            orderBy: { priority: 'desc' }
        });

        // Filter by country/industry if specified
        return psps.filter((psp: any) => {
            // If supportedCountries is empty, accept all countries
            if (options?.country && psp.supportedCountries.length > 0) {
                if (!psp.supportedCountries.includes(options.country)) {
                    return false;
                }
            }
            // If supportedIndustries is empty, accept all industries
            if (options?.industry && psp.supportedIndustries.length > 0) {
                if (!psp.supportedIndustries.includes(options.industry)) {
                    return false;
                }
            }
            return true;
        });
    },

    /**
     * Get all PSPs available for a merchant (platform + their own)
     */
    async getAllAvailablePsps(merchantId: string, payoutMethod?: PayoutMethod) {
        // Platform PSPs (HIDDEN + VISIBLE)
        const platformPsps = await this.getRoutingCandidates({ payoutMethod });

        // Merchant's own PSPs
        const merchantPsps = await prisma.pspConnection.findMany({
            where: {
                merchantId,
                visibility: 'MERCHANT',
                isLive: true
            },
            orderBy: { priority: 'desc' }
        });

        // Platform PSPs first (they're usually better rates), then merchant's
        return [...platformPsps, ...merchantPsps];
    },

    /**
     * Update visibility (toggle between HIDDEN and VISIBLE)
     */
    async updateVisibility(pspId: string, visibility: 'HIDDEN' | 'VISIBLE') {
        const psp = await prisma.pspConnection.findFirst({
            where: { id: pspId, merchantId: null }
        });

        if (!psp) {
            throw new Error('Platform PSP not found');
        }

        return prisma.pspConnection.update({
            where: { id: pspId },
            data: { visibility: visibility as PspVisibility }
        });
    },

    /**
     * Get display name for a PSP (masks hidden PSP names)
     */
    getDisplayName(psp: { visibility: string; displayName: string | null; name: string }): string {
        if (psp.visibility === 'HIDDEN') {
            return psp.displayName || 'AetherPay Network';
        }
        return psp.name;
    }
};

export default platformPspService;
