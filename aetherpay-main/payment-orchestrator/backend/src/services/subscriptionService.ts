/**
 * Subscription & Recurring Billing Service
 * 
 * Complete subscription lifecycle management:
 * - Plan creation and pricing
 * - Subscription CRUD
 * - Automatic billing cycles
 * - Dunning (failed payment retry)
 * - Proration for mid-cycle changes
 * 
 * @module services/subscriptionService
 */
import prisma from '../config/db';
import { logger } from '../utils/logger';
import { BadRequestError, NotFoundError } from '../utils/ApplicationError';
import transactionService from './transactionService';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type BillingInterval = 'DAY' | 'WEEK' | 'MONTH' | 'YEAR';
export type SubscriptionStatus = 'ACTIVE' | 'PAST_DUE' | 'CANCELED' | 'PAUSED' | 'TRIALING';

export interface Plan {
    id: string;
    merchantId: string;
    name: string;
    description?: string;
    amount: number;
    currency: string;
    interval: BillingInterval;
    intervalCount: number;
    trialDays?: number;
    metadata?: Record<string, string>;
}

export interface Subscription {
    id: string;
    merchantId: string;
    customerId: string;
    planId: string;
    status: SubscriptionStatus;
    currentPeriodStart: Date;
    currentPeriodEnd: Date;
    canceledAt?: Date;
    cancelAtPeriodEnd: boolean;
    trialEnd?: Date;
    metadata?: Record<string, string>;
}

export interface CreateSubscriptionRequest {
    merchantId: string;
    customerId: string;
    planId: string;
    paymentMethodId?: string;
    vaultCardId?: string;
    trialDays?: number;
    metadata?: Record<string, string>;
}

export interface SubscriptionResult {
    success: boolean;
    subscription?: Subscription;
    error?: string;
}

// ============================================================================
// DUNNING CONFIGURATION
// ============================================================================

const DUNNING_CONFIG = {
    maxRetries: 4,
    retryIntervals: [1, 3, 5, 7], // Days between retries
    finalAction: 'CANCEL' as const  // or 'PAUSE'
};

// ============================================================================
// SUBSCRIPTION SERVICE
// ============================================================================

export const subscriptionService = {
    // ========================================================================
    // PLAN MANAGEMENT
    // ========================================================================

    /**
     * Create a subscription plan
     */
    async createPlan(plan: Omit<Plan, 'id'>): Promise<Plan> {
        logger.info('[Subscription] Creating plan', { name: plan.name, amount: plan.amount });

        const created = await prisma.subscriptionPlan.create({
            data: {
                merchantId: plan.merchantId,
                name: plan.name,
                description: plan.description,
                amount: plan.amount,
                currency: plan.currency,
                interval: plan.interval,
                intervalCount: plan.intervalCount,
                trialDays: plan.trialDays || 0,
                metadata: plan.metadata ?? undefined,
                isActive: true
            }
        });

        return this.mapToPlan(created);
    },

    /**
     * List plans for merchant
     */
    async listPlans(merchantId: string): Promise<Plan[]> {
        const plans = await prisma.subscriptionPlan.findMany({
            where: { merchantId, isActive: true },
            orderBy: { amount: 'asc' }
        });

        return plans.map(this.mapToPlan);
    },

    /**
     * Delete/archive a plan
     */
    async deletePlan(planId: string, merchantId: string): Promise<boolean> {
        const plan = await prisma.subscriptionPlan.findFirst({
            where: { id: planId, merchantId }
        });

        if (!plan) {
            throw new NotFoundError('Plan not found');
        }

        await prisma.subscriptionPlan.update({
            where: { id: planId },
            data: { isActive: false, deletedAt: new Date() }
        });

        return true;
    },

    // ========================================================================
    // SUBSCRIPTION MANAGEMENT
    // ========================================================================

    /**
     * Create a new subscription
     */
    async createSubscription(request: CreateSubscriptionRequest): Promise<SubscriptionResult> {
        try {
            logger.info('[Subscription] Creating subscription', {
                merchantId: request.merchantId,
                customerId: request.customerId,
                planId: request.planId
            });

            // 1. Get plan
            const plan = await prisma.subscriptionPlan.findUnique({
                where: { id: request.planId }
            });

            if (!plan || !plan.isActive) {
                throw new NotFoundError('Plan not found or inactive');
            }

            // 2. Calculate billing period
            const now = new Date();
            const trialDays = request.trialDays ?? plan.trialDays ?? 0;
            const trialEnd = trialDays > 0 ? new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000) : null;

            const periodStart = trialEnd || now;
            const periodEnd = this.calculatePeriodEnd(periodStart, plan.interval as BillingInterval, plan.intervalCount);

            // 3. Create subscription
            const subscription = await prisma.subscription.create({
                data: {
                    merchantId: request.merchantId,
                    customerId: request.customerId,
                    planId: request.planId,
                    status: trialEnd ? 'TRIALING' : 'ACTIVE',
                    currentPeriodStart: periodStart,
                    currentPeriodEnd: periodEnd,
                    trialEnd,
                    cancelAtPeriodEnd: false,
                    paymentMethodId: request.paymentMethodId,
                    vaultCardId: request.vaultCardId,
                    metadata: request.metadata ?? undefined
                }
            });

            // 4. If no trial, charge immediately
            if (!trialEnd) {
                await this.chargeSubscription(subscription.id);
            }

            logger.info('[Subscription] Created', { subscriptionId: subscription.id });

            return {
                success: true,
                subscription: this.mapToSubscription(subscription)
            };

        } catch (error) {
            const err = error instanceof Error ? error : new Error(String(error));
            logger.error('[Subscription] Creation failed', { error: err.message });
            return { success: false, error: err.message };
        }
    },

    /**
     * Cancel a subscription
     */
    async cancelSubscription(
        subscriptionId: string,
        merchantId: string,
        immediately: boolean = false
    ): Promise<boolean> {
        const subscription = await prisma.subscription.findFirst({
            where: { id: subscriptionId, merchantId }
        });

        if (!subscription) {
            throw new NotFoundError('Subscription not found');
        }

        if (immediately) {
            await prisma.subscription.update({
                where: { id: subscriptionId },
                data: {
                    status: 'CANCELED',
                    canceledAt: new Date(),
                    cancelAtPeriodEnd: false
                }
            });
        } else {
            await prisma.subscription.update({
                where: { id: subscriptionId },
                data: { cancelAtPeriodEnd: true }
            });
        }

        logger.info('[Subscription] Canceled', { subscriptionId, immediately });
        return true;
    },

    /**
     * Pause a subscription
     */
    async pauseSubscription(subscriptionId: string, merchantId: string): Promise<boolean> {
        const subscription = await prisma.subscription.findFirst({
            where: { id: subscriptionId, merchantId, status: 'ACTIVE' }
        });

        if (!subscription) {
            throw new NotFoundError('Active subscription not found');
        }

        await prisma.subscription.update({
            where: { id: subscriptionId },
            data: { status: 'PAUSED', pausedAt: new Date() }
        });

        logger.info('[Subscription] Paused', { subscriptionId });
        return true;
    },

    /**
     * Resume a paused subscription
     */
    async resumeSubscription(subscriptionId: string, merchantId: string): Promise<boolean> {
        const subscription = await prisma.subscription.findFirst({
            where: { id: subscriptionId, merchantId, status: 'PAUSED' }
        });

        if (!subscription) {
            throw new NotFoundError('Paused subscription not found');
        }

        await prisma.subscription.update({
            where: { id: subscriptionId },
            data: { status: 'ACTIVE', pausedAt: null }
        });

        logger.info('[Subscription] Resumed', { subscriptionId });
        return true;
    },

    /**
     * Change subscription plan (with proration)
     */
    async changePlan(
        subscriptionId: string,
        merchantId: string,
        newPlanId: string,
        prorate: boolean = true
    ): Promise<SubscriptionResult> {
        const subscription = await prisma.subscription.findFirst({
            where: { id: subscriptionId, merchantId },
            include: { plan: true }
        });

        if (!subscription) {
            throw new NotFoundError('Subscription not found');
        }

        const newPlan = await prisma.subscriptionPlan.findUnique({
            where: { id: newPlanId }
        });

        if (!newPlan) {
            throw new NotFoundError('New plan not found');
        }

        // Calculate proration credit/charge
        let prorationAmount = 0;
        if (prorate) {
            prorationAmount = this.calculateProration(
                subscription,
                subscription.plan,
                newPlan
            );
        }

        // Update subscription
        const updated = await prisma.subscription.update({
            where: { id: subscriptionId },
            data: {
                planId: newPlanId,
                metadata: JSON.stringify({
                    ...JSON.parse(subscription.metadata as string || '{}'),
                    previousPlanId: subscription.planId,
                    prorationAmount,
                    planChangedAt: new Date().toISOString()
                })
            }
        });

        // Apply proration charge/credit
        if (prorationAmount !== 0) {
            await this.applyProration(subscriptionId, prorationAmount);
        }

        logger.info('[Subscription] Plan changed', {
            subscriptionId,
            oldPlan: subscription.planId,
            newPlan: newPlanId,
            proration: prorationAmount
        });

        return {
            success: true,
            subscription: this.mapToSubscription(updated)
        };
    },

    // ========================================================================
    // BILLING & DUNNING
    // ========================================================================

    /**
     * Charge subscription for current period
     */
    async chargeSubscription(subscriptionId: string): Promise<boolean> {
        const subscription = await prisma.subscription.findUnique({
            where: { id: subscriptionId },
            include: { plan: true }
        });

        if (!subscription || !subscription.plan) {
            return false;
        }

        const transaction = await transactionService.processPayment({
            merchantId: subscription.merchantId,
            amount: subscription.plan.amount.toNumber(),
            currency: subscription.plan.currency,
            paymentMethod: 'CARD', // Should come from subscription.paymentMethodId in real logic
            metadata: {
                subscriptionId: subscription.id,
                planId: subscription.planId,
                billingPeriod: `${subscription.currentPeriodStart.toISOString()}-${subscription.currentPeriodEnd.toISOString()}`
            }
        });

        if (transaction.status === 'COMPLETED') {
            // Record successful payment
            await prisma.subscriptionInvoice.create({
                data: {
                    subscriptionId,
                    transactionId: transaction.id,
                    amount: subscription.plan.amount,
                    currency: subscription.plan.currency,
                    status: 'PAID',
                    periodStart: subscription.currentPeriodStart,
                    periodEnd: subscription.currentPeriodEnd
                }
            });

            return true;
        } else {
            // Start dunning process
            await this.startDunning(subscriptionId);
            return false;
        }
    },

    /**
     * Start dunning (retry failed payments)
     */
    async startDunning(subscriptionId: string): Promise<void> {
        await prisma.subscription.update({
            where: { id: subscriptionId },
            data: {
                status: 'PAST_DUE',
                dunningAttempts: 1,
                nextDunningAt: new Date(Date.now() + DUNNING_CONFIG.retryIntervals[0] * 24 * 60 * 60 * 1000)
            }
        });

        logger.warn('[Subscription] Dunning started', { subscriptionId });
    },

    /**
     * Process dunning retries (called by cron)
     */
    async processDunning(): Promise<void> {
        const pastDue = await prisma.subscription.findMany({
            where: {
                status: 'PAST_DUE',
                nextDunningAt: { lte: new Date() }
            },
            include: { plan: true }
        });

        for (const subscription of pastDue) {
            const attempts = subscription.dunningAttempts || 0;

            if (attempts >= DUNNING_CONFIG.maxRetries) {
                // Final action
                await prisma.subscription.update({
                    where: { id: subscription.id },
                    data: {
                        status: DUNNING_CONFIG.finalAction === 'CANCEL' ? 'CANCELED' : 'PAUSED',
                        canceledAt: new Date()
                    }
                });
                logger.error('[Subscription] Dunning exhausted, subscription canceled', {
                    subscriptionId: subscription.id
                });
                continue;
            }

            // Retry payment
            const success = await this.chargeSubscription(subscription.id);

            if (success) {
                await prisma.subscription.update({
                    where: { id: subscription.id },
                    data: {
                        status: 'ACTIVE',
                        dunningAttempts: 0,
                        nextDunningAt: null
                    }
                });
            } else {
                const nextRetry = DUNNING_CONFIG.retryIntervals[attempts] || 7;
                await prisma.subscription.update({
                    where: { id: subscription.id },
                    data: {
                        dunningAttempts: attempts + 1,
                        nextDunningAt: new Date(Date.now() + nextRetry * 24 * 60 * 60 * 1000)
                    }
                });
            }
        }
    },

    /**
     * Renew subscriptions (called by cron)
     */
    async processRenewals(): Promise<void> {
        // Find subscriptions due for renewal
        const due = await prisma.subscription.findMany({
            where: {
                status: 'ACTIVE',
                currentPeriodEnd: { lte: new Date() },
                cancelAtPeriodEnd: false
            },
            include: { plan: true }
        });

        for (const subscription of due) {
            // Calculate next period
            const newStart = subscription.currentPeriodEnd;
            const newEnd = this.calculatePeriodEnd(
                newStart,
                subscription.plan!.interval as BillingInterval,
                subscription.plan!.intervalCount
            );

            // Update period
            await prisma.subscription.update({
                where: { id: subscription.id },
                data: { currentPeriodStart: newStart, currentPeriodEnd: newEnd }
            });

            // Charge for new period
            await this.chargeSubscription(subscription.id);
        }

        // Handle end-of-period cancellations
        const toCancel = await prisma.subscription.findMany({
            where: {
                cancelAtPeriodEnd: true,
                currentPeriodEnd: { lte: new Date() }
            }
        });

        for (const subscription of toCancel) {
            await prisma.subscription.update({
                where: { id: subscription.id },
                data: { status: 'CANCELED', canceledAt: new Date() }
            });
        }
    },

    // ========================================================================
    // HELPERS
    // ========================================================================

    calculatePeriodEnd(start: Date, interval: BillingInterval, count: number): Date {
        const end = new Date(start);
        switch (interval) {
            case 'DAY':
                end.setDate(end.getDate() + count);
                break;
            case 'WEEK':
                end.setDate(end.getDate() + count * 7);
                break;
            case 'MONTH':
                end.setMonth(end.getMonth() + count);
                break;
            case 'YEAR':
                end.setFullYear(end.getFullYear() + count);
                break;
        }
        return end;
    },

    calculateProration(
        subscription: { currentPeriodStart: Date; currentPeriodEnd: Date },
        oldPlan: { amount: { toNumber(): number } },
        newPlan: { amount: { toNumber(): number } }
    ): number {
        const now = new Date();
        const periodTotal = subscription.currentPeriodEnd.getTime() - subscription.currentPeriodStart.getTime();
        const remaining = subscription.currentPeriodEnd.getTime() - now.getTime();
        const usedRatio = 1 - (remaining / periodTotal);

        const oldCredit = oldPlan.amount.toNumber() * (1 - usedRatio);
        const newCharge = newPlan.amount.toNumber() * (1 - usedRatio);

        return Math.round((newCharge - oldCredit) * 100) / 100;
    },

    async applyProration(subscriptionId: string, amount: number): Promise<void> {
        // In production, create a credit/charge adjustment
        logger.info('[Subscription] Proration applied', { subscriptionId, amount });
    },

    mapToPlan(p: Record<string, unknown>): Plan {
        return {
            id: p.id as string,
            merchantId: p.merchantId as string,
            name: p.name as string,
            description: p.description as string | undefined,
            amount: Number(p.amount),
            currency: p.currency as string,
            interval: p.interval as BillingInterval,
            intervalCount: p.intervalCount as number,
            trialDays: p.trialDays as number | undefined,
            metadata: p.metadata ? JSON.parse(p.metadata as string) : undefined
        };
    },

    mapToSubscription(s: Record<string, unknown>): Subscription {
        return {
            id: s.id as string,
            merchantId: s.merchantId as string,
            customerId: s.customerId as string,
            planId: s.planId as string,
            status: s.status as SubscriptionStatus,
            currentPeriodStart: s.currentPeriodStart as Date,
            currentPeriodEnd: s.currentPeriodEnd as Date,
            canceledAt: s.canceledAt as Date | undefined,
            cancelAtPeriodEnd: s.cancelAtPeriodEnd as boolean,
            trialEnd: s.trialEnd as Date | undefined,
            metadata: s.metadata ? JSON.parse(s.metadata as string) : undefined
        };
    }
};

export default subscriptionService;
