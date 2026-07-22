export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { name, email, company, message, volume } = body;

        // Validate required fields
        if (!name || !email || !message) {
            return NextResponse.json(
                { success: false, message: "Name, email, and message are required" },
                { status: 400 }
            );
        }

        // Save to database
        const contactRequest = await prisma.contactRequest.create({
            data: {
                name,
                email,
                company: company || null,
                message,
                volume: volume || null,
                status: "NEW"
            }
        });

        console.log("Demo request saved:", contactRequest.id);

        return NextResponse.json({
            success: true,
            message: "Demo request received",
            id: contactRequest.id
        });
    } catch (error) {
        console.error("Contact form error:", error);
        return NextResponse.json(
            { success: false, message: "Failed to submit request" },
            { status: 500 }
        );
    }
}
