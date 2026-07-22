export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
    try {
        const { email, code } = await request.json();

        // Find token
        const verificationToken = await prisma.verificationToken.findFirst({
            where: {
                identifier: email,
                token: code,
            },
        });

        if (!verificationToken) {
            return NextResponse.json(
                { error: "Invalid verification code" },
                { status: 400 }
            );
        }

        // Check expiration
        if (new Date() > verificationToken.expires) {
            return NextResponse.json(
                { error: "Code has expired" },
                { status: 400 }
            );
        }

        // Verify user and cleanup
        await prisma.$transaction([
            prisma.user.update({
                where: { email },
                data: { emailVerified: new Date() },
            }),
            prisma.verificationToken.deleteMany({
                where: { identifier: email },
            }),
        ]);

        return NextResponse.json(
            { message: "Email verified successfully" },
            { status: 200 }
        );

    } catch (error: any) {
        console.error("[Verify] Error:", error);
        return NextResponse.json(
            { error: "Verification failed", details: error.message },
            { status: 500 }
        );
    }
}
