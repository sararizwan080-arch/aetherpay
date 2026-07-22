import React from "react";
import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/app/providers";

export const metadata: Metadata = {
    title: "AetherPay | Enterprise Payment Orchestration",
    description: "The world's most intelligent multi-PSP payment orchestration platform. Smart routing, fraud prevention, and global coverage.",
    keywords: ["payments", "payment orchestrator", "PSP", "fraud prevention", "smart routing"],
    authors: [{ name: "AetherPay" }],
    icons: {
        icon: "/logo.svg",
        shortcut: "/logo.svg",
        apple: "/logo.svg",
    },
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body>
                <Providers>{children}</Providers>
            </body>
        </html>
    );
}
