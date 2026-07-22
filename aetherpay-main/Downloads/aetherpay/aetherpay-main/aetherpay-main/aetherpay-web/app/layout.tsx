import type { Metadata, Viewport } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

export const viewport: Viewport = {
    themeColor: "#020617",
    width: "device-width",
    initialScale: 1,
    maximumScale: 5,
};

export const metadata: Metadata = {
    metadataBase: new URL("https://aetherpay.co"),
    title: {
        template: "%s | AetherPay",
        default: "AetherPay | Enterprise Payment Orchestration Platform",
    },
    description: "The world's first AI-native payment orchestrator. Optimize acceptance rates, reduce costs, and manage 50+ PSPs with a single integration. Built for high-volume enterprise merchants.",
    keywords: [
        "payment orchestration",
        "payment routing",
        "smart routing logic",
        "multi-psp integration",
        "payment vault",
        "network tokens",
        "payment optimization",
        "enterprise payments",
        "high risk processing",
        "payment analytics",
        "fraud prevention ai",
        "payment switch",
    ],
    authors: [{ name: "AetherPay Inc." }],
    creator: "AetherPay Inc.",
    publisher: "AetherPay Inc.",
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
        },
    },
    openGraph: {
        title: "AetherPay | Enterprise Payment Orchestration",
        description: "Maximize approval rates and minimize fees with AI-powered payment routing. Connect to 50+ providers instantly.",
        url: "https://aetherpay.co",
        siteName: "AetherPay",
        locale: "en_US",
        type: "website",
        images: [
            {
                url: "/og-image.jpg",
                width: 1200,
                height: 630,
                alt: "AetherPay Platform Preview",
            },
        ],
    },
    twitter: {
        card: "summary_large_image",
        title: "AetherPay | AI-Native Payment Orchestration",
        description: "Optimize your payment stack with AetherPay. Smart routing, universal vault, and unified analytics for enterprise growth.",
        site: "@aetherpay",
        creator: "@aetherpay",
        images: ["/og-image.jpg"],
    },
    icons: {
        icon: "/favicon-advanced.png",
        shortcut: "/favicon-advanced.png",
        apple: "/favicon-advanced.png",
    },
    manifest: "/site.webmanifest",
    alternates: {
        canonical: "https://aetherpay.co",
    },
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className="dark scroll-smooth">
            <body className={`${inter.variable} ${outfit.variable} antialiased bg-slate-950 text-white selection:bg-primary-500/30 selection:text-primary-200`}>
                <Providers>
                    {children}
                </Providers>
            </body>
        </html>
    );
}
