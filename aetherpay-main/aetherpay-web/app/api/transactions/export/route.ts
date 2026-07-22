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

        const where: any = { merchantId: user.merchantId };

        if (status && status !== "ALL") {
            where.status = status;
        }

        if (startDate || endDate) {
            where.createdAt = {};
            if (startDate) where.createdAt.gte = new Date(startDate);
            if (endDate) {
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999);
                where.createdAt.lte = end;
            }
        }

        if (search) {
            where.OR = [
                { id: { contains: search, mode: "insensitive" } },
                { customerEmail: { contains: search, mode: "insensitive" } },
            ];
        }

        const transactions = await prisma.transaction.findMany({
            where,
            orderBy: { createdAt: "desc" },
            include: { pspConnection: { select: { name: true } } }
        });

        // Convert to CSV
        const headers = ["ID", "Email", "Amount", "Currency", "Status", "Provider", "Method", "Created At"];
        const rows = transactions.map((t: any) => [
            t.id,
            t.customerEmail || "N/A",
            t.amount.toString(),
            t.currency,
            t.status,
            t.pspConnection?.name || "Unknown",
            t.paymentMethod,
            t.createdAt.toISOString()
        ]);

        const csvContent = [
            headers.join(","),
            ...rows.map((row: any[]) => row.map((cell: any) => `"${cell}"`).join(","))
        ].join("\n");

        return new NextResponse(csvContent, {
            headers: {
                "Content-Type": "text/csv",
                "Content-Disposition": `attachment; filename=transactions-${new Date().toISOString().split('T')[0]}.csv`
            }
        });

    } catch (error: any) {
        console.error("Export error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
