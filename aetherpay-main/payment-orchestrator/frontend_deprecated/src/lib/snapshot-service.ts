import { prisma } from "./prisma";

export class SnapshotService {
    /**
     * Generates a daily snapshot for a merchant.
     * Summarizes volume, count, and success rate.
     */
    static async takeDailySnapshot(merchantId: string, date: Date = new Date()) {
        const start = new Date(date);
        start.setHours(0, 0, 0, 0);
        const end = new Date(date);
        end.setHours(23, 59, 59, 999);

        // Raw aggregation for speed
        const stats: any = await prisma.$queryRaw`
            SELECT 
                COUNT(*)::int as tx_count,
                COALESCE(SUM(amount), 0)::float as volume,
                COUNT(CASE WHEN status = 'COMPLETED' THEN 1 END)::int as success_count
            FROM transactions
            WHERE "merchantId" = ${merchantId}
            AND "createdAt" >= ${start}
            AND "createdAt" <= ${end}
        `;

        const { tx_count, volume, success_count } = stats[0];
        const successRate = tx_count > 0 ? (success_count / tx_count) * 100 : 100;

        // PSP Breakdown for the snapshot data field
        const pspBreakdown = await prisma.$queryRaw`
            SELECT 
                p.name,
                COUNT(*)::int as tx_count,
                COUNT(CASE WHEN t.status = 'COMPLETED' THEN 1 END)::int as success_count
            FROM transactions t
            JOIN psp_connections p ON t."pspConnectionId" = p.id
            WHERE t."merchantId" = ${merchantId}
            AND t."createdAt" >= ${start}
            AND t."createdAt" <= ${end}
            GROUP BY p.name
        `;

        return await (prisma as any).snapshot.upsert({
            where: {
                merchantId_type_timestamp: {
                    merchantId,
                    type: 'DAILY',
                    timestamp: start
                }
            },
            update: {
                volume,
                txCount: tx_count,
                successRate,
                data: { pspBreakdown }
            },
            create: {
                merchantId,
                type: 'DAILY',
                timestamp: start,
                volume,
                txCount: tx_count,
                successRate,
                data: { pspBreakdown }
            }
        });
    }

    /**
     * Gets the latest snapshot or generates one if missing/stale.
     */
    static async getLatestSnapshot(merchantId: string) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const snapshot = await (prisma as any).snapshot.findUnique({
            where: {
                merchantId_type_timestamp: {
                    merchantId,
                    type: 'DAILY',
                    timestamp: today
                }
            }
        });

        // If no snapshot today or it's older than 15 mins, trigger a lazy refresh
        if (!snapshot || (Date.now() - new Date(snapshot.createdAt).getTime() > 900000)) {
            // FIRE AND FORGET REFRESH
            void this.takeDailySnapshot(merchantId, today);
        }

        return snapshot;
    }
}
