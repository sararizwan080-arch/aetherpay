/**
 * Authentication Service
 * 
 * Handles user login and JWT token generation.
 * secure replacement for the previous header-based auth.
 * 
 * @module services/authService
 */

import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import prisma from '../config/db';
import env from '../config/env';
import { logger } from '../utils/logger';
import { createHash } from 'crypto';

// 1 Hour Token Validity
const TOKEN_EXPIRY = '1h';

// Local Decimal type for strict mode compatibility
const createDecimal = (value: number): unknown => value;

interface MerchantRegistrationData {
    name: string;
    email: string;
    password?: string;
}

export const authService = {
    /**
     * Authenticate an admin user
     */
    async login(email: string, password: string): Promise<{ token: string; user: any } | null> {
        try {
            const user = await prisma.user.findUnique({
                where: { email }
            });

            if (!user || user.role !== 'admin') {
                logger.warn(`Failed login attempt for ${email}`);
                return null;
            }

            // Verify password (assuming hash is stored)
            const passwordValid = await bcrypt.compare(password, user.password || '');

            if (!passwordValid) {
                logger.warn(`Invalid password for ${email}`);
                return null;
            }

            // Generate JWT
            const token = jwt.sign(
                { id: user.id, email: user.email, role: user.role },
                env.JWT_SECRET || 'secret',
                { expiresIn: TOKEN_EXPIRY }
            );

            logger.info(`Admin user ${email} logged in`);

            return {
                token,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role
                }
            };

        } catch (error: any) {
            logger.error('Login error', { error: error.message });
            throw new Error('Authentication failed');
        }
    },

    /**
     * Create initial admin (Seed helper)
     */
    async createInitialAdmin(email: string, password: string) {
        const hashedPassword = await bcrypt.hash(password, 10);
        return prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                role: 'admin',
                name: 'System Admin'
            }
        });
    },

    /**
     * Register a new merchant and grant trial credits
     */
    async registerMerchant(data: MerchantRegistrationData): Promise<unknown> {
        logger.info(`Registering new merchant: ${data.email}`);

        return await prisma.$transaction(async (tx: typeof prisma) => {
            // 1. Create Merchant
            const merchant = await (tx as typeof prisma).merchant.create({
                data: {
                    name: data.name,
                    email: data.email,
                    status: 'active',
                    plan: 'STARTER',
                    billingModel: 'POSTPAID',
                    creditBalance: createDecimal(0),
                    apiKeys: {
                        create: {
                            prefix: 'pk_live',
                            keyHash: createHash('sha256').update(`${Date.now()}-${data.email}`).digest('hex')
                        }
                    }
                }
            });

            // 2. Grant Free Trial Credits
            await (tx as typeof prisma).walletLog.create({
                data: {
                    merchantId: merchant.id,
                    amount: createDecimal(5.00),
                    type: 'TOPUP',
                    reference: 'TRIAL_GIFT',
                    description: '🎉 Welcome to AetherPay! Free Trial Credits.',
                    balanceAfter: createDecimal(5.00)
                }
            });

            await (tx as typeof prisma).merchant.update({
                where: { id: merchant.id },
                data: { creditBalance: createDecimal(5.00) }
            });

            logger.info(`Merchant registered successfully: ${merchant.id}`);
            return merchant;
        });
    }
};
