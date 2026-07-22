import { PrismaClient } from '@repo/database';
import { startOfDay, endOfDay, subDays, format } from 'date-fns';

const prisma = new PrismaClient();

// -------------------------------------------------------------
// TYPES & INTERFACES
// -------------------------------------------------------------

interface ReconciliationReport {
    date: Date;
    totalExepcted: number; // What we thought we'd get (Txns - Fees)
    totalSettled: number;  // What PSP said they sent (Settlement Batch)
    totalBanked: number;   // What actually hit the bank (Bank Feed)

    status: 'MATCHED' | 'DISCREPANCY' | 'PENDING_BANK';

    discrepancies: {
        type: 'PSP_MISMATCH' | 'BANK_MISMATCH';
        amount: number;
        description: string;
    }[];
}

// -------------------------------------------------------------
// CORE SERVICE
// -------------------------------------------------------------

export class ReconciliationService {

    /**
     * Step 1: Ingest/Simulate PSP Settlement
     * "Stripe sent us $10,450 for yesterday's batch."
     */
    async simulateSettlementBatch(merchantId: string, pspConnectionId: string, date: Date) {
        // 1. Find all completed transactions for this PSP/Merchant/Date
        const transactions = await prisma.transaction.findMany({
            where: {
                merchantId,
                pspConnectionId,
                status: 'COMPLETED',
                createdAt: {
                    gte: startOfDay(date),
                    lte: endOfDay(date)
                }
            }
        });

        if (transactions.length === 0) return null;

        // 2. Calculate totals
        const grossAmount = transactions.reduce((acc: number, t: any) => acc + Number(t.amount), 0);

        // Simulate a 2.9% + 30c fee structure
        const estimatedFee = (grossAmount * 0.029) + (transactions.length * 0.30);
        const netAmount = grossAmount - estimatedFee;

        // 3. Create Settlement Batch Record
        return prisma.settlementBatch.create({
            data: {
                merchantId,
                pspConnectionId,
                date: date,
                reference: `batch_${date.getTime()}_${Math.floor(Math.random() * 1000)}`,
                currency: transactions[0].currency,
                amount: netAmount,
                fee: estimatedFee,
                status: 'PENDING',
                transactions: transactions.map((t: any) => t.id)
            }
        });
    }

    /**
     * Step 2: Ingest/Simulate Bank Feed
     * "Chase Bank: Incoming Wire $10,450 from Stripe Inc."
     */
    async simulateBankFeed(merchantId: string, date: Date) {
        // Find pending settlements that should have hit the bank (T+2 usually, but we sim T+0 for demo)
        const pendingBatches = await prisma.settlementBatch.findMany({
            where: {
                merchantId,
                status: 'PENDING',
                date: { lte: endOfDay(date) }
            }
        });

        const newFeeds = [];

        for (const batch of pendingBatches) {
            // 95% chance of exact match, 5% chance of discrepancy (bank fees, currency conversion)
            const isPerfectMatch = Math.random() > 0.05;
            const bankAmount = isPerfectMatch
                ? Number(batch.amount)
                : Number(batch.amount) - 15.00; // Wire fee deduction sim

            const feed = await prisma.bankFeed.create({
                data: {
                    merchantId,
                    date: new Date(), // Hits today
                    description: `STRIPE TRANSFER REF ${batch.reference}`,
                    amount: bankAmount,
                    type: 'CREDIT',
                    bankName: 'Mercury Bank',
                    accountLast4: '8832',
                    matchConfidence: isPerfectMatch ? 1.0 : 0.85
                }
            });
            newFeeds.push(feed);
        }

        return newFeeds;
    }

    /**
     * Step 3: The "Magic" Matcher
     * Matches Settlements <-> Bank Feeds
     */
    async runReconciliationEngine(merchantId: string) {
        const unmatchedSettlements = await prisma.settlementBatch.findMany({
            where: { merchantId, status: 'PENDING' }
        });

        const unmatchedFeeds = await prisma.bankFeed.findMany({
            where: { merchantId, matchedSettlementId: null }
        });

        let matchesFound = 0;

        for (const batch of unmatchedSettlements) {
            // Find feed with matching amount (+/- 0.05)
            const match = unmatchedFeeds.find((f: any) =>
                Math.abs(Number(f.amount) - Number(batch.amount)) < 0.05
            );

            if (match) {
                // UPDATE BOTH
                await prisma.$transaction([
                    prisma.settlementBatch.update({
                        where: { id: batch.id },
                        data: { status: 'MATCHED' }
                    }),
                    prisma.bankFeed.update({
                        where: { id: match.id },
                        data: {
                            matchedSettlementId: batch.id,
                            matchConfidence: 1.0
                        }
                    })
                ]);
                matchesFound++;
            }
        }

        return { matchesFound };
    }

    /**
     * Get Report for UI
     */
    async getReport(merchantId: string, date: Date): Promise<ReconciliationReport> {
        // This wouldaggregate data for the UI
        // Stub implementation
        return {
            date,
            totalExepcted: 10000,
            totalSettled: 9800,
            totalBanked: 9800,
            status: 'MATCHED',
            discrepancies: []
        };
    }
}
