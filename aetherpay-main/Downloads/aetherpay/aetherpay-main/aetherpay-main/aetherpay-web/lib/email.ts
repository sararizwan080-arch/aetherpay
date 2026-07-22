import nodemailer from 'nodemailer';

const port = parseInt(process.env.SMTP_PORT || '587');

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: port,
    secure: port === 465, // true for 465, false for other ports
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
    },
});

export const sendVerificationEmail = async (email: string, code: string) => {
    // If no credentials, log to console for development
    if (!process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
        console.log(`
====================================================
🔐 SIMULATED EMAIL TO: ${email}
📝 VERIFICATION CODE: ${code}
====================================================
        `);
        return;
    }

    try {
        await transporter.sendMail({
            from: `"AetherPay Security" <${process.env.SMTP_USER}>`, // Zoho requires the sender to match the auth user
            to: email,
            subject: 'Your AetherPay Verification Code',
            html: `
                <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
                    <h1 style="color: #4f46e5;">Welcome to AetherPay</h1>
                    <p>Please use the following 6-digit code to verify your account:</p>
                    <div style="background: #f3f4f6; padding: 20px; border-radius: 10px; text-align: center; font-size: 24px; letter-spacing: 5px; font-weight: bold; color: #111827;">
                        ${code}
                    </div>
                    <p>This code will expire in 15 minutes.</p>
                    <p style="color: #6b7280; font-size: 12px; margin-top: 20px;">If you didn't request this, please ignore this email.</p>
                </div>
            `,
        });
        console.log(`[Email] Verification code sent to ${email}`);
    } catch (error) {
        console.error('[Email] Failed to send verification email:', error);
        // Fallback log in case of SMTP error
        console.log(`[Fallback] Code for ${email}: ${code}`);
        throw error; // Re-throw so the API knows it failed
    }
};
