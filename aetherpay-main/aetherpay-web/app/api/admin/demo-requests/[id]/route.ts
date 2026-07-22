import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const body = await req.json();
        const { status, notes } = body;

        const updated = await (prisma as any).contactRequest.update({
            where: { id },
            data: {
                ...(status && { status }),
                ...(notes !== undefined && { notes })
            }
        });

        return NextResponse.json({ success: true, request: updated });
    } catch (error) {
        console.error("Failed to update demo request:", error);
        return NextResponse.json(
            { error: "Failed to update demo request" },
            { status: 500 }
        );
    }
}
