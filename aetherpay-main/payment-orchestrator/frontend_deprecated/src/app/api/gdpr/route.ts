import { NextRequest, NextResponse } from "next/server";
import { handleDataExport, handleDataDeletion, GDPRService } from "@/lib/gdpr-service";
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

    // Return consent preferences
    const consent = await GDPRService.getConsent(
        (session.user as { id: string }).id
    );

    return NextResponse.json({
        consent,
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
    return handleDataExport(req);
}

export async function DELETE(req: NextRequest) {
    return handleDataDeletion(req);
}
