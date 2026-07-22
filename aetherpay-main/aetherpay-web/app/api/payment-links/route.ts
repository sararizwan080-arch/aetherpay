export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { paymentLinkService } from "@/services/paymentLink.service";
import { withValidation, PaymentLinkSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { merchantId: true },
        });

        if (!user?.merchantId) return NextResponse.json({ links: [] });

        const links = await paymentLinkService.getLinks(user.merchantId);
        return NextResponse.json(links);
    } catch (error) {
        return NextResponse.json({ error: "Internal Error" }, { status: 500 });
    }
}

export const POST = withValidation(PaymentLinkSchema, async (request, body) => {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { merchantId: true },
        });
        if (!user?.merchantId) return NextResponse.json({ error: "No Merchant ID" }, { status: 400 });

        const link = await paymentLinkService.createLink({
            merchantId: user.merchantId,
            title: body.title,
            amount: body.amount,
            currency: body.currency,
        });

        return NextResponse.json(link, { status: 201 });
    } catch (error) {
        console.error("Create Link Error", error);
        return NextResponse.json({ error: "Failed to create link" }, { status: 500 });
    }
});
