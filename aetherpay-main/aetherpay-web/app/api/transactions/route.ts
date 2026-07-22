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

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { merchantId: true },
        });

        if (!user?.merchantId) {
            return NextResponse.json({ error: "Merchant not found" }, { status: 404 });
        }

        const { searchParams } = new URL(request.url);
        const status = searchParams.get("status");
        const search = searchParams.get("search");
        const startDate = searchParams.get("startDate");
        const endDate = searchParams.get("endDate");
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "10");
        const skip = (page - 1) * limit;

        const where: any = { merchantId: user.merchantId };

        if (status && status !== "ALL") {
            where.status = status;
        }

        if (startDate || endDate) {
            where.createdAt = {};
            if (startDate) {
                where.createdAt.gte = new Date(startDate);
            }
            if (endDate) {
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999); // End of day
                where.createdAt.lte = end;
            }
        }

        if (search) {
            where.OR = [
                { id: { contains: search, mode: "insensitive" } },
                { customerEmail: { contains: search, mode: "insensitive" } },
                { pspReference: { contains: search, mode: "insensitive" } },
            ];
        }

        const [transactions, total] = await Promise.all([
            prisma.transaction.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip,
                take: limit,
                include: { pspConnection: { select: { name: true } } }
            }),
            prisma.transaction.count({ where })
        ]);

        return NextResponse.json({
            transactions: transactions.map((t: any) => ({
                id: t.id,
                amount: Number(t.amount),
                currency: t.currency,
                status: t.status,
                customer: t.customerEmail || "N/A",
                date: t.createdAt,
                provider: t.pspConnection?.name || "Unknown",
                paymentMethod: t.paymentMethod,
            })),
            total,
            pages: Math.ceil(total / limit),
            currentPage: page
        });
    } catch (error: any) {
        console.error("Fetch transactions error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
