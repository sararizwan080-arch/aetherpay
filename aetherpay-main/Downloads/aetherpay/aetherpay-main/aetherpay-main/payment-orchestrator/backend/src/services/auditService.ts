import prisma from '../config/db';
import { logger } from '../utils/logger';

export interface AuditLogEntry {
    merchantId?: string;
    userId?: string;
    action: string;
    resource: string;
    resourceId?: string;
    changes: any;
    ipAddress?: string;
    userAgent?: string;
}

export class AuditService {
    /**
     * Records a significant action for security and compliance auditing.
     */
    static async logAction(entry: AuditLogEntry): Promise<void> {
        try {
            await prisma.auditLog.create({
                data: {
                    merchantId: entry.merchantId,
                    userId: entry.userId,
                    action: entry.action,
                    resource: entry.resource,
                    resourceId: entry.resourceId,
                    changes: entry.changes,
                    ipAddress: entry.ipAddress,
                    userAgent: entry.userAgent
                }
            });

            logger.info(`[Audit] ${entry.action} on ${entry.resource}`, {
                resourceId: entry.resourceId,
                merchantId: entry.merchantId
            });
        } catch (error) {
            // We log the failure but don't throw to prevent blocking the main action
            logger.error('[Audit] Failed to record audit log', { error, entry });
        }
    }

    /**
     * Helper for sensitive credential updates
     */
    static async logCredentialUpdate(merchantId: string, userId: string, pspId: string, changes: any) {
        return this.logAction({
            merchantId,
            userId,
            action: 'PSP_CREDENTIAL_UPDATE',
            resource: 'PSPConnection',
            resourceId: pspId,
            changes
        });
    }
}

export default AuditService;
