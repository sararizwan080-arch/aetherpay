"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import {
    Activity,
    CreditCard,
    Shield,
    Zap,
    ArrowRight,
    TrendingUp,
    Users,
    Globe,
    Plus,
    Box,
    Link2
} from "lucide-react";
import Link from "next/link";
import { useBranding } from "@/components/providers/branding-provider";

interface DashboardStats {
    totalVolume: number;
    transactionCount: number;
    activeProviders: number;
    successRate: number;
    chartData: { date: string; volume: number }[];
}

export default function DashboardOverviewPage() {
    const { data: session } = useSession();
    const { brandName } = useBranding();
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchStats();
    }, []);

    const fetchStats = async () => {
        try {
            const res = await fetch("/api/dashboard/stats");
            if (res.ok) {
                const data = await res.json();
                setStats(data);
            }
        } catch (error) {
            console.error("Failed to fetch dashboard stats:", error);
        } finally {
            setLoading(false);
        }
    };

    // Get time-based greeting
    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return "Good morning";
        if (hour < 18) return "Good afternoon";
        return "Good evening";
    };

    // Format volume based on size
    const formatVolume = (amount: number) => {
        if (amount >= 1000000) {
            return `€${(amount / 1000000).toFixed(1)}M`;
        } else if (amount >= 1000) {
            return `€${(amount / 1000).toFixed(1)}K`;
        }
        return `€${amount.toFixed(2)}`;
    };

    // Get the merchant name from session or fallback
    const merchantName = session?.user?.name || brandName || "there";

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
        >
            {/* 1. Welcome & Status Section */}
            <div className="flex flex-col lg:flex-row justify-between items-end gap-6">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white sm:text-5xl mb-2">
                        {getGreeting()}, <span className="text-indigo-600">{merchantName}</span>
                    </h1>
                    <p className="text-lg font-medium text-slate-500 dark:text-slate-400">
                        Here's what's happening with your payments today.
                    </p>
                </div>
                <div className="flex items-center gap-3 bg-white dark:bg-slate-950 p-2 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 dark:bg-emerald-500/10 rounded-xl">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">System Operational</span>
                    </div>
                </div>
            </div>

            {/* 2. Global Health Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatusCard
                    label="Total Volume"
                    value={loading ? "—" : formatVolume(stats?.totalVolume || 0)}
                    trend={stats?.totalVolume ? "+0.0%" : null}
                    icon={CreditCard}
                    color="indigo"
                    loading={loading}
                />
                <StatusCard
                    label="Success Rate"
                    value={loading ? "—" : `${stats?.successRate || 0}%`}
                    trend={stats?.successRate ? "+0.0%" : null}
                    icon={Activity}
                    color="emerald"
                    loading={loading}
                />
                <StatusCard
                    label="Transactions"
                    value={loading ? "—" : String(stats?.transactionCount || 0)}
                    trend={null}
                    icon={Shield}
                    color="rose"
                    loading={loading}
                />
                <StatusCard
                    label="Active PSPs"
                    value={loading ? "—" : String(stats?.activeProviders || 0)}
                    trend="Connected"
                    icon={Globe}
                    color="amber"
                    loading={loading}
                />
            </div>

            {/* 3. Quick Actions & Feature Areas */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* Main Feature Navigation */}
                <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FeatureCard
                        title="Smart Routing"
                        description="Optimize your payment flows."
                        icon={Zap}
                        href="/dashboard/routing"
                        color="bg-amber-500"
                        bg="bg-amber-50 dark:bg-amber-950/30"
                    />
                    <FeatureCard
                        title="Risk Management"
                        description="Monitor and prevent fraud."
                        icon={Shield}
                        href="/dashboard/risk"
                        color="bg-rose-500"
                        bg="bg-rose-50 dark:bg-rose-950/30"
                    />
                    <FeatureCard
                        title="Connect PSP"
                        description="Add and manage payment processors."
                        icon={Globe}
                        href="/dashboard/integrations"
                        color="bg-violet-500"
                        bg="bg-violet-50 dark:bg-violet-950/30"
                    />
                    <FeatureCard
                        title="Observability"
                        description="Real-time performance monitors."
                        icon={Activity}
                        href="/dashboard/monitors"
                        color="bg-emerald-500"
                        bg="bg-emerald-50 dark:bg-emerald-950/30"
                    />
                </div>

                {/* Quick Actions Panel */}
                <div className="glass-card p-8 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-[2.5rem] flex flex-col">
                    <h3 className="text-xl font-black text-slate-900 dark:text-white mb-6">Quick Actions</h3>

                    <div className="space-y-4 flex-1">
                        <Link
                            href="/dashboard/payment-links"
                            className="flex items-center gap-4 p-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xl shadow-indigo-500/30 hover:scale-[1.02] active:scale-95 transition-all group"
                        >
                            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                                <Link2 className="w-5 h-5" />
                            </div>
                            <div>
                                <span className="font-black text-sm uppercase tracking-wider">New Payment</span>
                                <p className="text-[10px] text-white/70 mt-0.5">Create payment links</p>
                            </div>
                            <ArrowRight className="w-4 h-4 ml-auto group-hover:translate-x-1 transition-transform" />
                        </Link>
                        <ActionButton href="/dashboard/routing/builder" icon={Plus} label="New Workflow" />
                        <ActionButton href="/dashboard/terminal" icon={CreditCard} label="Virtual Terminal" />
                    </div>

                    <div className="mt-8 pt-8 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-900 flex items-center justify-center text-lg">🚀</div>
                            <div>
                                <h4 className="text-sm font-bold text-slate-900 dark:text-white">Pro Tip</h4>
                                <p className="text-xs text-slate-500 mt-0.5">Connect a PSP to start processing payments.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
}

function StatusCard({ label, value, trend, icon: Icon, color, loading }: any) {
    const colors = {
        indigo: "text-indigo-600 bg-indigo-50 dark:bg-indigo-500/10",
        emerald: "text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10",
        rose: "text-rose-600 bg-rose-50 dark:bg-rose-500/10",
        amber: "text-amber-600 bg-amber-50 dark:bg-amber-500/10",
    };

    return (
        <div className="glass-card p-6 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-3xl hover:-translate-y-1 transition-transform duration-300">
            <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-xl ${colors[color as keyof typeof colors]}`}>
                    <Icon className="w-5 h-5" />
                </div>
                {trend && (
                    <span className={`text-[10px] font-black px-2 py-1 rounded-full uppercase tracking-wide ${trend.includes('+') ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' :
                        trend.includes('-') ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400' : 'bg-slate-50 dark:bg-slate-800 text-slate-500'
                        }`}>
                        {trend}
                    </span>
                )}
            </div>
            <h3 className="text-3xl font-black text-slate-900 dark:text-white mb-1 tabular-nums">
                {loading ? (
                    <div className="h-9 w-24 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
                ) : value}
            </h3>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{label}</p>
        </div>
    );
}

function FeatureCard({ title, description, icon: Icon, href, color, bg }: any) {
    return (
        <Link href={href} className={`block group p-6 rounded-3xl border border-transparent hover:border-slate-200 dark:hover:border-slate-800 transition-all duration-300 ${bg}`}>
            <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 rounded-2xl ${color} flex items-center justify-center text-white shadow-lg shadow-indigo-500/20 group-hover:scale-110 transition-transform duration-300`}>
                    <Icon className="w-6 h-6" />
                </div>
                <div className="w-8 h-8 rounded-full bg-white/50 dark:bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <ArrowRight className="w-4 h-4 text-slate-900 dark:text-white" />
                </div>
            </div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">{title}</h3>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 leading-snug">
                {description}
            </p>
        </Link>
    );
}

function ActionButton({ href, icon: Icon, label }: any) {
    return (
        <Link
            href={href}
            className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors group"
        >
            <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-950 shadow-sm flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
                <Icon className="w-5 h-5" />
            </div>
            <span className="font-bold text-slate-700 dark:text-slate-200">{label}</span>
            <ArrowRight className="w-4 h-4 text-slate-400 ml-auto group-hover:translate-x-1 transition-transform" />
        </Link>
    );
}
