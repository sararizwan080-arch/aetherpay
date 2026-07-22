import { PrismaClient } from '@prisma/client';

let prismaClient: any;

try {
    prismaClient = require('@repo/database').default || require('@repo/database');
} catch (e) {
    prismaClient = new PrismaClient();
}

const legacyPrisma = prismaClient as any;

if (prismaClient) {
    legacyPrisma.pSPConnection = prismaClient.pspConnection;
    legacyPrisma.aPILog = prismaClient.apiLog;
    legacyPrisma.pSPHealthMetric = prismaClient.pspHealthMetric;
}

export { legacyPrisma as prisma };
export default legacyPrisma;
