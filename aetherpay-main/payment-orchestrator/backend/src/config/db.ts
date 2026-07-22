import prisma from '@repo/database';

const legacyPrisma = prisma as typeof prisma & {
    pSPConnection: typeof prisma.pspConnection;
    aPILog: typeof prisma.apiLog;
    pSPHealthMetric: typeof prisma.pspHealthMetric;
};

legacyPrisma.pSPConnection = prisma.pspConnection;
legacyPrisma.aPILog = prisma.apiLog;
legacyPrisma.pSPHealthMetric = prisma.pspHealthMetric;

export { legacyPrisma as prisma };
export default legacyPrisma;
