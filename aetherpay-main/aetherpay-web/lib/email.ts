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
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <title>Verify your AetherPay Account</title>
                </head>
                <body style="margin: 0; padding: 0; background-color: #0f172a; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
                    <table role="presentation" style="width: 100%; border-collapse: collapse;">
                        <tr>
                            <td align="center" style="padding: 40px 0;">
                                <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #1e293b; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); border: 1px solid #334155;">
                                    <!-- Header -->
                                    <tr>
                                        <td style="padding: 40px 40px 20px 40px; text-align: center; border-bottom: 1px solid #334155;">
                                            <h1 style="margin: 0; font-size: 28px; font-weight: 800; color: #ffffff; letter-spacing: -0.025em;">
                                                Aether<span style="color: #6366f1;">Pay</span>
                                            </h1>
                                        </td>
                                    </tr>
                                    
                                    <!-- Body -->
                                    <tr>
                                        <td style="padding: 40px;">
                                            <h2 style="margin: 0 0 20px 0; font-size: 24px; font-weight: 600; color: #f8fafc;">Verify your identity</h2>
                                            <p style="margin: 0 0 30px 0; font-size: 16px; line-height: 24px; color: #94a3b8;">
                                                Welcome to AetherPay. Use the secure code below to complete your authentication. This code will expire in 15 minutes.
                                            </p>
                                            
                                            <div style="background: rgba(99, 102, 241, 0.1); border: 1px solid rgba(99, 102, 241, 0.2); border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 30px;">
                                                <span style="font-family: 'Courier New', monospace; font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #818cf8; display: block;">${code}</span>
                                            </div>
                                            
                                            <p style="margin: 0; font-size: 14px; line-height: 22px; color: #64748b;">
                                                If you did not request this verification, please disregard this email. Your account remains secure.
                                            </p>
                                        </td>
                                    </tr>
                                    
                                    <!-- Footer -->
                                    <tr>
                                        <td style="padding: 30px; background-color: #0f172a; border-top: 1px solid #334155; text-align: center;">
                                            <p style="margin: 0 0 10px 0; font-size: 12px; color: #475569;">
                                                &copy; ${new Date().getFullYear()} AetherPay Inc. All rights reserved.
                                            </p>
                                            <p style="margin: 0; font-size: 12px; color: #475569;">
                                                Enterprise Payment Orchestration Platform
                                            </p>
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>
                    </table>
                </body>
                </html>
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
