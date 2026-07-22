import { prisma } from "./prisma";
import { eventBus, EVENTS, PaymentEventPayload } from "./event-bus";

export interface FXRate {
    source: string;
    target: string;
    rate: number;
    provider: string;
    timestamp: Date;
}

export class TreasuryService {
    private static fxCache: Map<string, FXRate> = new Map();

    static init() {
        console.log("AetherPay: Initializing Sovereign Treasury Mesh...");

        // Listen for cleared payments to update ledger and balances
        eventBus.on(EVENTS.PAYMENT_PROCESSED, async (payload: PaymentEventPayload) => {
            if (payload.status === "SUCCESS") {
                await this.processInboundLedger(payload);
            }
        });
    }

    /**
     * Gets real-time FX rate using the Sovereign-Alpha oracle.
     */
    static async getRate(source: string, target: string): Promise<number> {
        const key = `${source}_${target}`;
        const cached = this.fxCache.get(key);

        // Cache for 5 minutes
        if (cached && (Date.now() - cached.timestamp.getTime()) < 300000) {
            return cached.rate;
        }

        // Mock Oracle Call
        const rate = source === target ? 1 : 1.08; // Example EUR_USD
        this.fxCache.set(key, {
            source,
            target,
            rate,
            provider: "Sovereign-Alpha-v4",
            timestamp: new Date()
        });

        return rate;
    }

    /**
     * Records an inbound payment in the merchant's ledger and updates balance.
     */
    private static async processInboundLedger(payload: PaymentEventPayload) {
        const { id, merchantId, amount, currency } = payload;

        try {
            await (prisma as any).$transaction(async (tx: any) => {
                // 1. Create Ledger Entry
                await tx.ledgerEntry.create({
                    data: {
                        merchantId,
                        transactionId: id,
                        type: "INBOUND",
                        amount,
                        currency,
                        status: "CLEARED",
                        metadata: { processed_at: new Date() }
                    }
                });

                // 2. Update Multi-Currency Balance
                await tx.currencyBalance.upsert({
                    where: { merchantId_currency: { merchantId, currency } },
                    update: { available: { increment: amount } },
                    create: {
                        merchantId,
                        currency,
                        available: amount,
                        pending: 0,
                        locked: 0
                    }
                });

                console.log(`Treasury: Ledger updated for ${id}. Balance incremented in ${currency}.`);
            });
        } catch (err: any) {
            console.error(`Treasury: Failed to process ledger for ${id}`, err.message);
        }
    }

    /**
     * Calculates payout liquidity forecast.
     */
    static async getLiquidityForecast(merchantId: string) {
        const balances = await (prisma as any).currencyBalance.findMany({
            where: { merchantId }
        });

        return balances.map((b: any) => ({
            currency: b.currency,
            available: b.available,
            forecasted_payout: b.available * 0.98, // Mock 2% reserve
            next_window: new Date(Date.now() + 86400000).toISOString() // Tomorrow
        }));
    }
}
