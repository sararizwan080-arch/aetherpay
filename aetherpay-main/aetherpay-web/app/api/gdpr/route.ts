export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { GDPRService, DataExportRequest, DataDeletionRequest } from "@/lib/gdpr-service"; // Added imports
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

/**
 * GDPR Compliance API
 * 
 * GET  /api/gdpr - Get data export
 * POST /api/gdpr - Request data export
 * DELETE /api/gdpr - Request data deletion
 */

export async function GET(req: NextRequest) {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.json({
        dataRights: {
            export: {
                endpoint: "/api/gdpr",
                method: "POST",
                description: "Export all your personal data",
            },
            delete: {
                endpoint: "/api/gdpr",
                method: "DELETE",
                description: "Request deletion of your data",
            },
        },
        gdprInfo: {
            controller: "AETHER Payments Ltd",
            dpo: "dpo@aether.pay",
            reference: "GDPR Articles 15-22",
        },
    });
}

export async function POST(req: NextRequest) {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse body for options
    let body = {};
    try {
        body = await req.json();
    } catch (e) { }

    const request: DataExportRequest = {
        userId: (session.user as any).id,
        merchantId: (session.user as any).merchantId,
        requestedAt: new Date(),
        exportType: "FULL",
        ...body
    };

    const result = await GDPRService.exportUserData(request);
    return NextResponse.json(result);
}

export async function DELETE(req: NextRequest) {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let body = { reason: "User request" };
    try {
        body = await req.json();
    } catch (e) { }

    const request: DataDeletionRequest = {
        userId: (session.user as any).id,
        merchantId: (session.user as any).merchantId,
        scope: "USER",
        // reason: body.reason, // Removed duplicate
        ...body
    };

    const result = await GDPRService.deleteUserData(request);
    return NextResponse.json(result);
}
