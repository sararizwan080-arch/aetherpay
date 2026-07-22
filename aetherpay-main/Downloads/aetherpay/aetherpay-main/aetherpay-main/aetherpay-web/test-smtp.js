require('dotenv').config();
const nodemailer = require('nodemailer');

async function testSMTP() {
    console.log("🔍 Testing SMTP Connection...");
    console.log(`   Host: ${process.env.SMTP_HOST}`);
    console.log(`   Port: ${process.env.SMTP_PORT}`);
    console.log(`   User: ${process.env.SMTP_USER}`);

    const transporter = nodemailer.createTransport({
        host: 'smtp.zoho.eu', // FORCE CHECK EU
        port: parseInt(process.env.SMTP_PORT || '465'),
        secure: true, // true for 465
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASSWORD,
        },
    });

    try {
        const info = await transporter.verify();
        console.log("✅ SMTP Connection Successful!");
        console.log("   Server responded:", info);

        // Try sending a test email
        console.log("📧 Attempting to send test email...");
        const result = await transporter.sendMail({
            from: process.env.SMTP_USER,
            to: process.env.SMTP_USER, // Send to self
            subject: "AetherPay SMTP Configuration Test",
            text: "If you receive this, your SMTP settings are correct!",
        });
        console.log("✅ Test Email Sent!");
        console.log("   Message ID:", result.messageId);

    } catch (error) {
        console.error("❌ SMTP Connection Failed:");
        console.error(error);
    }
}

testSMTP();
