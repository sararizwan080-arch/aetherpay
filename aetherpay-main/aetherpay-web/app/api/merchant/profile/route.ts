export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !session.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        let user = await prisma.user.findUnique({
            where: { email: session.user.email as string },
            select: { merchantId: true, id: true, name: true },
        });

        if (!user) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        // Auto-provision if missing
        if (!user.merchantId) {
            // Check if merchant with this email already exists
            const existingMerchant = await prisma.merchant.findFirst({
                where: { email: session.user.email as string }
            });

            let newMerchant;
            if (existingMerchant) {
                console.log("Found existing merchant for email, linking...", existingMerchant.id);
                newMerchant = existingMerchant;
            } else {
                console.log("Auto-provisioning merchant for user:", user.id);
                newMerchant = await prisma.merchant.create({
                    data: {
                        name: `${user.name || 'Demo'}'s Merchant`,
                        email: session.user.email as string,
                        industry: "E-commerce",
                        country: "US",
                        status: "active"
                    }
                });
            }

            // Link to user
            user = await prisma.user.update({
                where: { id: user.id },
                data: { merchantId: newMerchant.id },
                select: { merchantId: true, id: true, name: true }
            });
        }

        let merchant = await prisma.merchant.findUnique({
            where: { id: user.merchantId! },
            select: {
                name: true,
                email: true,
                industry: true,
                country: true,
                status: true
            }
        });

        // Handle case where merchantId exists on user but merchant record is gone (orphaned)
        if (!merchant) {
            // Check if merchant with this email already exists
            const existingMerchant = await prisma.merchant.findFirst({
                where: { email: session.user.email as string }
            });

            let newMerchant;
            if (existingMerchant) {
                console.log("Found existing merchant for email (orphaned flow), linking...", existingMerchant.id);
                newMerchant = existingMerchant;
            } else {
                console.log("Orphaned merchant ID found. Re-provisioning...");
                newMerchant = await prisma.merchant.create({
                    data: {
                        name: `${user.name || 'Demo'}'s Merchant`,
                        email: session.user.email as string,
                        industry: "E-commerce",
                        country: "US",
                        status: "active"
                    }
                });
            }

            // Update user with new ID
            await prisma.user.update({
                where: { id: user.id },
                data: { merchantId: newMerchant.id },
            });

            merchant = newMerchant as any;
        }

        return NextResponse.json(merchant);
    } catch (error: any) {
        console.error("Profile API Error:", error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        return NextResponse.json({ error: "Internal server error", details: errorMessage }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !session.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const user = await prisma.user.findUnique({
            where: { email: session.user.email as string },
            select: { merchantId: true },
        });

        if (!user?.merchantId) {
            return NextResponse.json({ error: "Merchant not found" }, { status: 404 });
        }

        const body = await request.json();
        const { industry, country } = body;

        const updated = await prisma.merchant.update({
            where: { id: user.merchantId },
            data: {
                industry,
                country
            }
        });

        return NextResponse.json(updated);
    } catch (error: any) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        return NextResponse.json({ error: "Internal server error", details: errorMessage }, { status: 500 });
    }
}
