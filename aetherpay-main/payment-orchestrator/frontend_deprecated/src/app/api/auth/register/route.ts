import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function POST(request: NextRequest) {
    try {
        const { name, email, password } = await request.json();

        // Check if user already exists
        const existingUser = await prisma.user.findUnique({
            where: { email },
        });

        if (existingUser) {
            return NextResponse.json(
                { error: "User already exists" },
                { status: 400 }
            );
        }

        // Hash password on server
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create new user and merchant
        const result = await prisma.$transaction(async (tx: any) => {
            // Create Merchant
            const merchant = await tx.merchant.create({
                data: {
                    name: `${name}'s Merchant`,
                    email: email,
                },
            });

            // Create User linked to Merchant
            const user = await tx.user.create({
                data: {
                    name,
                    email,
                    password: hashedPassword,
                    role: "merchant",
                    merchantId: merchant.id,
                },
            });

            return user;
        });

        return NextResponse.json(
            { message: "User created successfully", userId: result.id },
            { status: 201 }
        );
    } catch (error: any) {
        console.error("Registration error:", error);
        return NextResponse.json(
            { error: "Registration failed", details: error.message || "Unknown error" },
            { status: 500 }
        );
    }
}
