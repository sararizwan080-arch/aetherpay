import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const body = await req.json();

        // In a real scenario, this would connect to the Docker DB or send an email.
        // For now, we log it to the console which mimics "processing".
        console.log("Contact Form Submission:", body);

        // TODO: Insert into `contacts` table in Postgres (Docker)
        // const result = await db.query('INSERT INTO contacts ...', [body]);

        return NextResponse.json({ success: true, message: "Message received" });
    } catch (error) {
        return NextResponse.json(
            { success: false, message: "Internal Server Error" },
            { status: 500 }
        );
    }
}
