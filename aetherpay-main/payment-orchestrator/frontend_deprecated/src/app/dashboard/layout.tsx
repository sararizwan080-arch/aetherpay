"use client";

import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
    LayoutDashboard,
    CreditCard,
    Settings,
    Shuffle,
    FileText,
    ShieldCheck,
    Terminal,
    Activity, // Workflows
    ShoppingCart, // Checkout
    Lock, // Vault
    Link as LinkIcon, // Payment Links (aliased to avoid conflict with next/link)
    Laptop, // Terminal
    ChevronRight, // Sidebar toggle or breadcrumb
    Sun,
    Moon,
    Palette
} from "lucide-react";
import { useState, useEffect } from "react";
import { useBranding } from "@/components/providers/branding-provider";
import { useEnvironment } from "@/components/providers/environment-provider";
import { useTheme } from "next-themes";
import AIAssistant from "@/components/dashboard/AIAssistant";
import { CommandPalette } from "@/components/dashboard/CommandPalette";
import UserMenu from "@/components/dashboard/UserMenu";
import PageTransition from "@/components/dashboard/PageTransition";

const navigationGroups = [
    {
        name: "Overview",
        items: [
            { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        ]
    },
    {
        name: "Connect",
        items: [
            { name: "Integrations", href: "/dashboard/integrations", icon: Shuffle },
            { name: "Vault", href: "/dashboard/vault", icon: Lock },
        ]
    },
    {
        name: "Build",
        items: [
            { name: "Workflows", href: "/dashboard/routing", icon: Activity },
            { name: "Checkout", href: "/dashboard/checkout", icon: ShoppingCart },
            { name: "Payment Links", href: "/dashboard/payment-links", icon: LinkIcon },
        ]
    },
    {
        name: "Manage",
        items: [
            { name: "Payments", href: "/dashboard/payments", icon: CreditCard },
            { name: "Recurring", href: "/dashboard/recurring", icon: Shuffle },
            { name: "Reconciliation", href: "/dashboard/reconciliation", icon: FileText },
            { name: "Risk & Fraud", href: "/dashboard/risk", icon: ShieldCheck },
        ]
    },
    {
        name: "Developers",
        items: [
            { name: "Developers", href: "/dashboard/developers", icon: Terminal },
            { name: "Plugins", href: "/dashboard/developers/plugins", icon: Shuffle },
            { name: "Virtual Terminal", href: "/dashboard/terminal", icon: Laptop },
        ]
    },
    {
        name: "Observability",
        items: [
            { name: "Monitors", href: "/dashboard/monitors", icon: Activity },
        ]
    },
    {
        name: "Settings",
        items: [
            { name: "Settings", href: "/dashboard/settings", icon: Settings },
        ]
    }
];

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { data: session } = useSession();
    const pathname = usePathname();
    const { brandName, logoUrl, primaryColor } = useBranding();
    const { environment, setEnvironment, isSandbox } = useEnvironment();
    const { theme, setTheme } = useTheme();

    // Sidebar State
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        const handleScroll = () => setScrolled(window.scrollY > 10);
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    if (!mounted) return null;

    return (
        <div className="flex min-h-screen bg-zinc-50 dark:bg-[#050505] text-slate-900 dark:text-slate-100 font-sans selection:bg-indigo-500/30 transition-colors duration-500 overflow-hidden">

            {/* 
              LEFT SIDEBAR ("Mission Control")
              Fixed, Collapsible, Module-focused
            */}
            <motion.aside
                initial={false}
                animate={{ width: sidebarCollapsed ? 80 : 280 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className="fixed inset-y-0 left-0 z-40 flex flex-col border-r border-black/5 dark:border-white/5 bg-white/80 dark:bg-[#050505]/80 backdrop-blur-xl"
            >
                {/* Logo Area */}
                <div className="h-16 flex items-center px-6 flex-shrink-0">
                    <Link href="/dashboard" className="flex items-center gap-3 group cursor-pointer overflow-hidden">
                        <div className="relative flex-shrink-0">
                            <div className="absolute -inset-2 bg-indigo-500/20 rounded-full blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                            <img
                                src="/logo.svg"
                                alt="AetherPay"
                                className="relative h-10 w-10 object-contain drop-shadow-lg"
                            />
                        </div>
                        <motion.span
                            animate={{ opacity: sidebarCollapsed ? 0 : 1, x: sidebarCollapsed ? -20 : 0 }}
                            className="font-black tracking-tight text-xl bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400 whitespace-nowrap"
                        >
                            {brandName || 'AETHERPAY'}
                        </motion.span>
                    </Link>
                </div>

                {/* Modules Navigation */}
                <div className="flex-1 overflow-y-auto py-6 px-3 flex flex-col no-scrollbar">
                    <div className="space-y-6">
                        {navigationGroups.map((group) => (
                            <div key={group.name}>
                                {!sidebarCollapsed && (
                                    <h3 className="px-3 text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 transition-opacity duration-200">
                                        {group.name}
                                    </h3>
                                )}
                                <div className="space-y-0.5">
                                    {group.items.map((item) => {
                                        const isActive = item.href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(item.href);
                                        const Icon = item.icon;
                                        return (
                                            <Link
                                                key={item.name}
                                                href={item.href}
                                                className={`relative group flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 overflow-hidden ${isActive
                                                    ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                                                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
                                                    }`}
                                                title={sidebarCollapsed ? item.name : undefined}
                                            >
                                                <Icon className={`flex-shrink-0 w-5 h-5 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300'}`} />
                                                <motion.span
                                                    animate={{ opacity: sidebarCollapsed ? 0 : 1, width: sidebarCollapsed ? 0 : "auto" }}
                                                    className="text-sm font-semibold whitespace-nowrap overflow-hidden"
                                                >
                                                    {item.name}
                                                </motion.span>
                                                {isActive && !sidebarCollapsed && (
                                                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-indigo-500" />
                                                )}
                                            </Link>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Collapse Toggle */}
                <div className="p-4 border-t border-black/5 dark:border-white/5 bg-white/50 dark:bg-black/20 backdrop-blur-md">
                    <button
                        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                        className="w-full flex items-center justify-center p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                    >
                        <ChevronRight className={`w-5 h-5 transition-transform ${sidebarCollapsed ? '' : 'rotate-180'}`} />
                    </button>
                </div>
            </motion.aside >

            {/* 
              MAIN CONTENT AREA
              Top Bar + Page Content
            */}
            < div className={`flex-1 transition-all duration-300 flex flex-col ${sidebarCollapsed ? 'ml-[80px]' : 'ml-[280px]'}`
            }>

                {/* TOP BAR ("Heads Up Display") */}
                < div className={`sticky top-0 z-30 px-8 h-20 flex items-center justify-between transition-all duration-300 ${scrolled
                    ? 'bg-zinc-50/80 dark:bg-[#050505]/80 backdrop-blur-xl border-b border-black/5 dark:border-white/5'
                    : 'bg-transparent'
                    }`}>

                    {/* Search / Command */}
                    < div className="w-full max-w-lg" >
                        <CommandPalette />
                    </div >

                    {/* Right Actions */}
                    < div className="flex items-center gap-6" >

                        <div className="flex items-center gap-3">
                            <Link
                                href="/dashboard/integrations"
                                className="hidden md:flex items-center gap-3 bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-6 py-3 rounded-xl text-sm font-black uppercase tracking-wider shadow-xl shadow-indigo-500/30 hover:scale-105 hover:shadow-2xl hover:shadow-indigo-500/40 active:scale-95 transition-all"
                            >
                                <Shuffle className="w-5 h-5" />
                                <span>Connect PSP</span>
                            </Link>

                            <Link
                                href="/dashboard/monitors"
                                className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                                title="System Monitor"
                            >
                                <Activity className="w-5 h-5" />
                            </Link>
                        </div>

                        <div className="h-8 w-px bg-slate-200 dark:bg-white/10 hidden md:block" />

                        {/* Environment Switcher */}
                        <button
                            onClick={() => setEnvironment(isSandbox ? 'live' : 'sandbox')}
                            className={`relative h-10 px-6 rounded-xl border flex items-center gap-3 transition-all ${isSandbox
                                ? 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-500'
                                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-500'
                                }`}
                        >
                            <div className={`w-2.5 h-2.5 rounded-full animate-pulse ${isSandbox ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                            <span className="text-xs font-black uppercase tracking-widest hidden md:inline">
                                {environment}
                            </span>
                        </button>

                        <div className="h-8 w-px bg-slate-200 dark:bg-white/10 mx-2 hidden md:block" />

                        {/* Theme Toggle */}
                        <button
                            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                            className="p-2.5 rounded-full text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                        >
                            <div className="relative w-6 h-6">
                                <Sun className="w-6 h-6 absolute inset-0 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                                <Moon className="w-6 h-6 absolute inset-0 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                            </div>
                        </button>

                        {/* User Profile */}
                        <UserMenu />

                    </div >
                </div >

                {/* Page Content */}
                < main className="flex-1 px-6 md:px-8 pt-[88px] pb-10 overflow-x-hidden min-h-screen" >
                    <div className="max-w-[1800px] mx-auto">
                        <PageTransition>
                            {children}
                        </PageTransition>
                    </div>
                </main >
            </div >

            <AIAssistant />
        </div >
    );
}
