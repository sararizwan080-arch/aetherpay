import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export const dynamic = 'force-dynamic';

export async function GET() {
    const logs: string[] = [];
    const log = (msg: string) => logs.push(`[${new Date().toISOString()}] ${msg}`);

    try {
        log("🚀 Starting SMTP Debug Test...");

        // 1. Log Config (Redacted)
        const host = process.env.SMTP_HOST;
        const port = process.env.SMTP_PORT;
        const user = process.env.SMTP_USER;
        const hasPass = !!process.env.SMTP_PASSWORD;

        log(`📂 Config Check: Host=${host}, Port=${port}, User=${user}, HasPass=${hasPass}`);

        if (!host || !port || !user || !hasPass) {
            throw new Error("Missing environment variables");
        }

        // 2. Create Transporter
        log("🔌 Creating Transporter...");
        const transporter = nodemailer.createTransport({
            host: host,
            port: parseInt(port),
            secure: parseInt(port) === 465,
            auth: {
                user: user,
                pass: process.env.SMTP_PASSWORD,
            },
            debug: true, // Show implementation details
            logger: true // Log to console
        });

        // 3. Verify Connection
        log("📡 Verifying Connection (Handshake)...");
        await transporter.verify();
        log("✅ Connection Verified!");

        // 4. Send Test Email
        log("📧 Sending Test Email...");
        const result = await transporter.sendMail({
            from: user,
            to: user, // Send to self
            subject: "AetherPay Debug Email",
            text: "If you read this, Vercel can send emails!",
        });

        log(`✅ Email Sent! MessageID: ${result.messageId}`);
        log(`📝 Response: ${result.response}`);

        return NextResponse.json({ success: true, logs });

    } catch (error: any) {
        log(`❌ ERROR: ${error.message}`);
        log(`📚 Stack: ${error.stack}`);
        if (error.code) log(`🔢 Code: ${error.code}`);
        if (error.command) log(`🗣️ Command: ${error.command}`);

        return NextResponse.json({ success: false, logs }, { status: 500 });
    }
}
