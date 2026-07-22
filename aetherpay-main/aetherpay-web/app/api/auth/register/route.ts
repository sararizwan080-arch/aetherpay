export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { sendVerificationEmail } from "@/lib/email";
import crypto from "crypto";

export async function POST(request: NextRequest) {
    try {
        const { name, email, password } = await request.json();
        console.log("[Register] Request received for:", email);

        // Check if user already exists
        const existingUser = await prisma.user.findUnique({
            where: { email },
        });

        if (existingUser && existingUser.emailVerified) {
            console.log("[Register] User already verified:", email);
            return NextResponse.json(
                { error: "User already exists" },
                { status: 400 }
            );
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Generate 6-digit OTP
        const otpCode = crypto.randomInt(100000, 999999).toString();
        const otpExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

        // Transaction: Create or Update User + VerificationToken
        await prisma.$transaction(async (tx: any) => {
            if (existingUser) {
                // UPDATE existing unverified user
                await tx.user.update({
                    where: { email },
                    data: {
                        name,
                        password: hashedPassword,
                        // Keep existing merchant linkage
                    },
                });
            } else {
                // CREATE new user and merchant
                const merchant = await tx.merchant.create({
                    data: {
                        name: `${name}'s Merchant`,
                        email: email,
                    },
                });

                await tx.user.create({
                    data: {
                        name,
                        email,
                        password: hashedPassword,
                        role: "merchant",
                        merchantId: merchant.id,
                        emailVerified: null,
                    },
                });
            }

            // Delete any existing tokens for this email
            await tx.verificationToken.deleteMany({
                where: { identifier: email }
            });

            // Create new token
            await tx.verificationToken.create({
                data: {
                    identifier: email,
                    token: otpCode,
                    expires: otpExpires
                }
            });
        });

        // Send Email (Blocking to ensure Vercel doesn't kill the process)
        console.log("[Register] Sending email...");
        await sendVerificationEmail(email, otpCode);

        console.log("[Register] User created, OTP sent to:", email);
        return NextResponse.json(
            { message: "Verification required", email },
            { status: 201 }
        );

    } catch (error: any) {
        console.error("[Register] Error:", error);
        return NextResponse.json(
            { error: "Registration failed", details: error.message || "Unknown error" },
            { status: 500 }
        );
    }
}
