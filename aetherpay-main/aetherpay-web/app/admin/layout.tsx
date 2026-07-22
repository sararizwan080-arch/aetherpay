"use client";

import React, { useState, ReactNode, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { ThemeToggle } from "@/app/components/ThemeToggle";

// ===========================
// PREMIUM ICONS
// ===========================

const DashboardIcon = () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v5a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
    </svg>
);

const TransactionsIcon = () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

const MerchantsIcon = () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
    </svg>
);

const RevenueIcon = () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
);

const SettingsIcon = () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
);

const LogoutIcon = () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
    </svg>
);

const DemoRequestsIcon = () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
    </svg>
);

// ===========================
// NAVIGATION
// ===========================

const navItems = [
    { href: "/admin", label: "Overview", icon: <DashboardIcon />, exact: true },
    { href: "/admin/demo-requests", label: "Demo Requests", icon: <DemoRequestsIcon /> },
    { href: "/admin/transactions", label: "Monitor", icon: <TransactionsIcon /> },
    { href: "/admin/merchants", label: "Merchants", icon: <MerchantsIcon /> },
    { href: "/admin/users", label: "Users", icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg> },
    { href: "/admin/revenue", label: "Analytics", icon: <RevenueIcon /> },
    { href: "/admin/settings", label: "Config", icon: <SettingsIcon /> },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const router = useRouter();
    const { data: session, status } = useSession();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    // Authentication check - redirect if not logged in or not admin
    useEffect(() => {
        if (status === "loading") return; // Still loading, wait

        if (!session) {
            // Not logged in, redirect to sign in
            router.push("/auth/signin?callbackUrl=/admin");
            return;
        }

        // Strict check for admin role
        if ((session.user as any)?.role !== "admin") {
            router.push("/dashboard");
            return;
        }
    }, [session, status, router]);

    const isActive = (href: string, exact?: boolean) => {
        if (exact) return pathname === href;
        return pathname.startsWith(href);
    };

    // Show loading state while checking auth
    if (status === "loading") {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-slate-500 text-sm">Verifying access...</p>
                </div>
            </div>
        );
    }

    // Don't render if not authenticated
    if (!session) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-slate-500 text-sm">Redirecting to login...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-950 font-outfit selection:bg-primary-500/30">
            {/* Top Header */}
            <header className="fixed top-0 left-0 right-0 h-20 glass-navbar border-b border-white/5 z-50 flex items-center justify-between px-8">
                <Link href="/admin" className="flex items-center gap-3 group">
                    <img src="/aetherpay-logo.png" alt="AetherPay" className="w-12 h-12 drop-shadow-[0_0_12px_rgba(129,140,248,0.5)] group-hover:drop-shadow-[0_0_20px_rgba(129,140,248,0.7)] transition-all duration-300" />
                    <span className="text-xl font-black text-white tracking-tighter">
                        Admin<span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">Hub</span>
                    </span>
                </Link>

                <div className="flex items-center gap-6">
                    <ThemeToggle />

                    <div className="flex items-center gap-2.5 px-4 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full group">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_#10b981]" />
                        <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Nodes Operational</span>
                    </div>

                    <div className="flex items-center gap-3 px-4 py-1.5 bg-white/5 rounded-full">
                        <span className="text-sm font-medium text-slate-400">{session.user?.email}</span>
                    </div>

                    <Link href="/" className="btn-secondary py-2 px-5 text-xs font-black uppercase tracking-widest border-white/10 hover:bg-white/5 focus:outline-none">Exit</Link>
                </div>
            </header>

            {/* Sidebar Overlay */}
            {sidebarOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
            )}

            {/* Sidebar */}
            <aside className={`fixed top-20 left-0 bottom-0 w-72 border-r border-white/5 z-40 transform transition-transform duration-300 lg:translate-x-0 bg-slate-950/20 backdrop-blur-xl ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
                <div className="p-6 space-y-1.5">
                    {navItems.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setSidebarOpen(false)}
                            className={`flex items-center gap-4 px-5 py-3.5 rounded-2xl text-sm font-bold transition-all
                                ${isActive(item.href, item.exact)
                                    ? "bg-primary-500/10 text-primary-400 border border-primary-500/20 shadow-inner"
                                    : "text-slate-500 hover:bg-white/5 hover:text-white"}`}
                        >
                            <span className={isActive(item.href, item.exact) ? "text-primary-400" : "text-slate-600"}>
                                {item.icon}
                            </span>
                            {item.label}
                        </Link>
                    ))}
                </div>

                <div className="absolute bottom-0 left-0 right-0 p-6">
                    <button
                        onClick={() => signOut({ callbackUrl: "/" })}
                        className="flex items-center gap-4 px-5 py-4 w-full rounded-2xl text-sm font-bold text-slate-500 hover:bg-rose-500/10 hover:text-rose-400 transition-all group"
                    >
                        <LogoutIcon />
                        Sign Out
                    </button>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className={`lg:ml-72 pt-20 min-h-screen relative`}>
                <div className="p-8 lg:p-12 relative z-10">
                    {children}
                </div>

                {/* Background Accents */}
                <div className="fixed top-20 right-0 w-[500px] h-[500px] bg-primary-600/5 blur-[120px] rounded-full pointer-events-none -z-10" />
                <div className="fixed bottom-0 left-72 w-[400px] h-[400px] bg-accent-500/5 blur-[100px] rounded-full pointer-events-none -z-10" />
            </main>
        </div>
    );
}
