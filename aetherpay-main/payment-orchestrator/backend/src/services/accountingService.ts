/**
 * Accounting Integration Service
 * 
 * Provides:
 * - Transaction export in standard formats
 * - Accounting webhook system
 * - Settlement reconciliation
 * - Integration ready for QuickBooks, Xero, NetSuite
 * 
 * @module services/accountingService
 */
import prisma from '../config/db';
import crypto from 'crypto';
import { logger } from '../utils/logger';
import { PrismaClient, Transaction } from '@repo/database';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type ExportFormat = 'CSV' | 'JSON' | 'QUICKBOOKS' | 'XERO' | 'NETSUITE';
export type AccountingEventType =
    | 'payment.completed'
    | 'payment.refunded'
    | 'payout.completed'
    | 'settlement.created'
    | 'invoice.generated';

export interface ExportRequest {
    merchantId: string;
    startDate: Date;
    endDate: Date;
    format: ExportFormat;
    includeRefunds?: boolean;
    includePayouts?: boolean;
}

export interface ExportResult {
    success: boolean;
    format: ExportFormat;
    recordCount: number;
    data: string;
    filename: string;
}

export interface AccountingWebhook {
    id: string;
    merchantId: string;
    url: string;
    events: AccountingEventType[];
    isActive: boolean;
    secret: string;
}

export interface SettlementReport {
    merchantId: string;
    periodStart: Date;
    periodEnd: Date;
    currency: string;
    grossVolume: number;
    fees: number;
    refunds: number;
    chargebacks: number;
    netSettlement: number;
    transactionCount: number;
}

// ============================================================================
// ACCOUNTING SERVICE
// ============================================================================

export const accountingService = {
    // ========================================================================
    // EXPORTS
    // ========================================================================

    async exportTransactions(request: ExportRequest): Promise<ExportResult> {
        logger.info('[Accounting] Exporting transactions', {
            merchantId: request.merchantId,
            format: request.format,
            startDate: request.startDate,
            endDate: request.endDate
        });

        // Fetch transactions
        const transactions = await prisma.transaction.findMany({
            where: {
                merchantId: request.merchantId,
                createdAt: {
                    gte: request.startDate,
                    lte: request.endDate
                },
                status: 'COMPLETED'
            },
            orderBy: { createdAt: 'asc' }
        });

        // Fetch refunds if requested
        let refunds: unknown[] = [];
        if (request.includeRefunds) {
            refunds = await prisma.refund.findMany({
                where: {
                    transaction: { merchantId: request.merchantId },
                    createdAt: {
                        gte: request.startDate,
                        lte: request.endDate
                    }
                }
            });
        }

        // Generate export
        let data: string;
        let filename: string;

        switch (request.format) {
            case 'CSV':
                data = this.toCSV(transactions, refunds);
                filename = `transactions_${request.startDate.toISOString().split('T')[0]}_${request.endDate.toISOString().split('T')[0]}.csv`;
                break;
            case 'JSON':
                data = JSON.stringify({ transactions, refunds }, null, 2);
                filename = `transactions_${request.startDate.toISOString().split('T')[0]}.json`;
                break;
            case 'QUICKBOOKS':
                data = this.toQuickBooksIIF(transactions);
                filename = `qb_import_${Date.now()}.iif`;
                break;
            case 'XERO':
                data = this.toXeroCSV(transactions);
                filename = `xero_import_${Date.now()}.csv`;
                break;
            case 'NETSUITE':
                data = this.toNetSuiteCSV(transactions);
                filename = `netsuite_import_${Date.now()}.csv`;
                break;
            default:
                data = JSON.stringify(transactions);
                filename = 'export.json';
        }

        return {
            success: true,
            format: request.format,
            recordCount: transactions.length + refunds.length,
            data,
            filename
        };
    },

    // ========================================================================
    // SETTLEMENT RECONCILIATION
    // ========================================================================

    async generateSettlementReport(
        merchantId: string,
        startDate: Date,
        endDate: Date,
        currency: string = 'USD'
    ): Promise<SettlementReport> {
        const [payments, refundsSum, payoutsSum, chargebacksSum] = await Promise.all([
            // Gross payments
            prisma.transaction.aggregate({
                where: {
                    merchantId,
                    currency,
                    status: 'COMPLETED',
                    createdAt: { gte: startDate, lte: endDate }
                },
                _sum: { amount: true, serviceFee: true },
                _count: true
            }),
            // Refunds
            prisma.refund.aggregate({
                where: {
                    transaction: { merchantId },
                    status: 'COMPLETED',
                    createdAt: { gte: startDate, lte: endDate }
                },
                _sum: { amount: true }
            }),
            // Payouts already made
            prisma.payout.aggregate({
                where: {
                    merchantId,
                    currency,
                    status: 'COMPLETED',
                    createdAt: { gte: startDate, lte: endDate }
                },
                _sum: { amount: true }
            }),
            // Chargebacks
            prisma.dispute.aggregate({
                where: {
                    merchantId,
                    status: 'LOST',
                    createdAt: { gte: startDate, lte: endDate }
                },
                _sum: { amount: true }
            })
        ]);

        const grossVolume = Number(payments._sum?.amount || 0);
        const fees = Number(payments._sum?.serviceFee || 0);
        const refunds = Number(refundsSum._sum?.amount || 0);
        const chargebacks = Number(chargebacksSum._sum?.amount || 0);

        return {
            merchantId,
            periodStart: startDate,
            periodEnd: endDate,
            currency,
            grossVolume,
            fees,
            refunds,
            chargebacks,
            netSettlement: grossVolume - fees - refunds - chargebacks,
            transactionCount: payments._count
        };
    },

    // ========================================================================
    // ACCOUNTING WEBHOOKS
    // ========================================================================

    async createAccountingWebhook(
        merchantId: string,
        url: string,
        events: AccountingEventType[]
    ): Promise<AccountingWebhook> {
        const secret = this.generateSecret();

        const webhook = await prisma.accountingWebhook.create({
            data: {
                merchantId,
                url,
                events: JSON.stringify(events),
                isActive: true,
                secret
            }
        });

        return {
            id: webhook.id,
            merchantId: webhook.merchantId,
            url: webhook.url,
            events: JSON.parse(webhook.events as string),
            isActive: webhook.isActive,
            secret: webhook.secret
        };
    },

    async triggerWebhook(merchantId: string, event: AccountingEventType, payload: unknown): Promise<void> {
        const webhooks = await prisma.accountingWebhook.findMany({
            where: {
                merchantId,
                isActive: true
            }
        });

        for (const webhook of webhooks) {
            const events = JSON.parse(webhook.events as string) as AccountingEventType[];
            if (!events.includes(event)) continue;

            try {
                const signature = this.signPayload(JSON.stringify(payload), webhook.secret);

                await fetch(webhook.url, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-AetherPay-Signature': signature,
                        'X-AetherPay-Event': event
                    },
                    body: JSON.stringify(payload)
                });

                logger.info('[Accounting] Webhook sent', { webhookId: webhook.id, event });
            } catch (error) {
                logger.error('[Accounting] Webhook failed', { webhookId: webhook.id, error });
            }
        }
    },

    // ========================================================================
    // FORMAT CONVERTERS
    // ========================================================================

    toCSV(transactions: unknown[], refunds: unknown[]): string {
        const headers = ['Date', 'Type', 'ID', 'Amount', 'Currency', 'Fee', 'Net', 'Status', 'Customer'];
        const rows = [headers.join(',')];

        for (const tx of transactions as Record<string, unknown>[]) {
            rows.push([
                new Date(tx.createdAt as string).toISOString(),
                'PAYMENT',
                tx.id,
                tx.amount,
                tx.currency,
                tx.fee || 0,
                Number(tx.amount) - Number(tx.fee || 0),
                tx.status,
                tx.customerEmail || ''
            ].join(','));
        }

        for (const ref of refunds as Record<string, unknown>[]) {
            rows.push([
                new Date(ref.createdAt as string).toISOString(),
                'REFUND',
                ref.id,
                `-${ref.amount}`,
                ref.currency || 'USD',
                0,
                `-${ref.amount}`,
                ref.status,
                ''
            ].join(','));
        }

        return rows.join('\n');
    },

    toQuickBooksIIF(transactions: unknown[]): string {
        // QuickBooks IIF format
        const lines = ['!TRNS\tTRNSTYPE\tDATE\tACCNT\tNAME\tAMOUNT\tMEMO'];
        lines.push('!SPL\tTRNSTYPE\tDATE\tACCNT\tAMOUNT\tMEMO');
        lines.push('!ENDTRNS');

        for (const tx of transactions as Record<string, unknown>[]) {
            const date = new Date(tx.createdAt as string).toLocaleDateString('en-US');
            lines.push(`TRNS\tDEPOSIT\t${date}\tUndeposited Funds\tCustomer\t${tx.amount}\tPayment ${tx.id}`);
            lines.push(`SPL\tDEPOSIT\t${date}\tSales\t-${tx.amount}\t`);
            lines.push('ENDTRNS');
        }

        return lines.join('\n');
    },

    toXeroCSV(transactions: unknown[]): string {
        const headers = ['*ContactName', '*InvoiceNumber', '*InvoiceDate', '*DueDate', 'Description', '*Quantity', '*UnitAmount', '*AccountCode', 'TaxType'];
        const rows = [headers.join(',')];

        for (const tx of transactions as Record<string, unknown>[]) {
            rows.push([
                tx.customerEmail || 'Customer',
                tx.id,
                new Date(tx.createdAt as string).toISOString().split('T')[0],
                new Date(tx.createdAt as string).toISOString().split('T')[0],
                `Payment ${tx.id}`,
                1,
                tx.amount,
                '200',
                'Tax Exempt'
            ].join(','));
        }

        return rows.join('\n');
    },

    toNetSuiteCSV(transactions: unknown[]): string {
        const headers = ['External ID', 'Date', 'Customer', 'Amount', 'Currency', 'Memo', 'Account'];
        const rows = [headers.join(',')];

        for (const tx of transactions as Record<string, unknown>[]) {
            rows.push([
                tx.id,
                new Date(tx.createdAt as string).toISOString().split('T')[0],
                tx.customerEmail || 'Customer',
                tx.amount,
                tx.currency,
                `AetherPay Payment ${tx.id}`,
                'Undeposited Funds'
            ].join(','));
        }

        return rows.join('\n');
    },

    // ========================================================================
    // HELPERS
    // ========================================================================

    generateSecret(): string {
        return 'whsec_' + Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('hex');
    },

    signPayload(payload: string, secret: string): string {
        // In production: Use crypto.createHmac
        return Buffer.from(payload + secret).toString('base64').substring(0, 64);
    }
};

export default accountingService;
