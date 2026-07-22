export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface HealthStatus {
    status: "healthy" | "degraded" | "unhealthy";
    version: string;
    timestamp: string;
    uptime: number;
    checks: {
        database: ComponentHealth;
        memory: ComponentHealth;
    };
}

interface ComponentHealth {
    status: "pass" | "fail" | "warn";
    responseTime?: number;
    message?: string;
}

const startTime = Date.now();

export async function GET(): Promise<NextResponse<HealthStatus>> {
    const checks = await runHealthChecks();

    const overallStatus = determineOverallStatus(checks);

    const response: HealthStatus = {
        status: overallStatus,
        version: process.env.npm_package_version || "2.0.0",
        timestamp: new Date().toISOString(),
        uptime: Math.floor((Date.now() - startTime) / 1000),
        checks,
    };

    const statusCode = overallStatus === "healthy" ? 200 : overallStatus === "degraded" ? 200 : 503;

    return NextResponse.json(response, {
        status: statusCode,
        headers: {
            "Cache-Control": "no-cache, no-store, must-revalidate",
        }
    });
}

async function runHealthChecks(): Promise<HealthStatus["checks"]> {
    return {
        database: await checkDatabase(),
        memory: checkMemory(),
    };
}

async function checkDatabase(): Promise<ComponentHealth> {
    const start = Date.now();
    try {
        await prisma.$queryRaw`SELECT 1`;
        return {
            status: "pass",
            responseTime: Date.now() - start,
        };
    } catch (error) {
        return {
            status: "fail",
            responseTime: Date.now() - start,
            message: error instanceof Error ? error.message : "Database connection failed",
        };
    }
}

function checkMemory(): ComponentHealth {
    const used = process.memoryUsage();
    const heapUsedMB = Math.round(used.heapUsed / 1024 / 1024);
    const heapTotalMB = Math.round(used.heapTotal / 1024 / 1024);
    const usagePercent = (used.heapUsed / used.heapTotal) * 100;

    if (usagePercent > 90) {
        return {
            status: "fail",
            message: `High memory usage: ${heapUsedMB}MB / ${heapTotalMB}MB (${usagePercent.toFixed(1)}%)`,
        };
    }

    if (usagePercent > 75) {
        return {
            status: "warn",
            message: `Elevated memory usage: ${heapUsedMB}MB / ${heapTotalMB}MB (${usagePercent.toFixed(1)}%)`,
        };
    }

    return {
        status: "pass",
        message: `Memory usage: ${heapUsedMB}MB / ${heapTotalMB}MB (${usagePercent.toFixed(1)}%)`,
    };
}

function determineOverallStatus(checks: HealthStatus["checks"]): HealthStatus["status"] {
    const statuses = Object.values(checks).map(c => c.status);

    if (statuses.includes("fail")) {
        return "unhealthy";
    }

    if (statuses.includes("warn")) {
        return "degraded";
    }

    return "healthy";
}
