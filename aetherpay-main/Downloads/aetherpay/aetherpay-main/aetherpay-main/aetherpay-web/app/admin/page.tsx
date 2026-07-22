"use client";

import React from "react";
import Link from "next/link";

// ===========================
// MOCK DATA
// ===========================

const platformStats = {
    totalVolume: 12547893.45,
    successRate: 98.4,
    activeNodes: 12,
    todayRevenue: 24567.21,
};

const transactions = [
    { id: "TX_990182", merchant: "Nexus Global", amount: 2500.00, currency: "USD", status: "succeeded", psp: "Stripe", time: "2m ago" },
    { id: "TX_990183", merchant: "Apex Dynamics", amount: 49.99, currency: "EUR", status: "succeeded", psp: "Adyen", time: "4m ago" },
    { id: "TX_990184", merchant: "Velovise", amount: 1290.00, currency: "USD", status: "pending", psp: "Checkout", time: "5m ago" },
    { id: "TX_990185", merchant: "Lumina Co", amount: 850.00, currency: "GBP", status: "failed", psp: "Stripe", time: "7m ago" },
];

const residuals = [
    { source: "Processing Fees", amount: 89234.56, share: "71%", color: "bg-primary-500" },
    { source: "Platform Fees", amount: 25678.90, share: "21%", color: "bg-accent-500" },
    { source: "FX Spreads", amount: 8234.12, share: "6%", color: "bg-indigo-400" },
    { source: "Other", amount: 2331.35, share: "2%", color: "bg-slate-700" },
];

// ===========================
// COMPONENTS
// ===========================

const StatusBadge = ({ status }: { status: string }) => {
    const styles: Record<string, string> = {
        succeeded: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
        pending: "text-amber-400 bg-amber-500/10 border-amber-500/20",
        failed: "text-rose-400 bg-rose-500/10 border-rose-500/20",
    };
    return (
        <span className={`px-2 py-0.5 text-[10px] font-black uppercase tracking-widest rounded-md border ${styles[status] || styles.pending}`}>
            {status}
        </span>
    );
};

const StatCard = ({ title, value, detail, trend, up }: { title: string; value: string; detail: string; trend: string; up: boolean }) => (
    <div className="glass-card rounded-[2rem] p-8 border-white/5 hover:border-primary-500/20 transition-all duration-500 group">
        <div className="flex items-center justify-between mb-6">
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">{title}</div>
            <div className={`text-[10px] font-black px-2 py-0.5 rounded-md ${up ? "text-emerald-400 bg-emerald-500/10 border border-emerald-500/20" : "text-rose-400 bg-rose-500/10 border border-rose-500/20"}`}>
                {trend}
            </div>
        </div>
        <div className="text-4xl font-black text-white mb-2 tracking-tighter group-hover:text-glow transition-all">{value}</div>
        <div className="text-xs font-medium text-slate-500">{detail}</div>
    </div>
);

export default function AdminDashboard() {
    const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

    return (
        <div className="animate-fade-in space-y-12">
            {/* Header */}
            <div>
                <h1 className="text-4xl font-black text-white mb-3 tracking-tighter">Unified Overview.</h1>
                <p className="text-slate-500 font-medium">Real-time telemetry across all merchant nodes and payment pathways.</p>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Total Volume" value={formatCurrency(platformStats.totalVolume)} detail="30D Aggregated" trend="+14.2%" up={true} />
                <StatCard title="Success Rate" value={`${platformStats.successRate}%`} detail="Smart Routing Active" trend="+0.8%" up={true} />
                <StatCard title="Active Nodes" value={platformStats.activeNodes.toString()} detail="Regional Availability" trend="Stable" up={true} />
                <StatCard title="Daily Revenue" value={formatCurrency(platformStats.todayRevenue)} detail="Platform Residuals" trend="+22.1%" up={true} />
            </div>

            <div className="grid lg:grid-cols-3 gap-8">
                {/* Transaction Monitor */}
                <div className="lg:col-span-2 glass-card rounded-[2.5rem] overflow-hidden border-white/5 flex flex-col">
                    <div className="p-8 border-b border-white/5 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="w-1.5 h-6 bg-primary-500 rounded-full" />
                            <h2 className="text-xl font-black text-white italic">Node Monitor</h2>
                        </div>
                        <Link href="/admin/transactions" className="text-[10px] font-black text-primary-400 uppercase tracking-widest hover:text-white transition-colors">Global View</Link>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-white/[0.01]">
                                <tr>
                                    <th className="px-8 py-4 text-[10px] font-black text-slate-600 uppercase tracking-widest">Merchant</th>
                                    <th className="px-8 py-4 text-[10px] font-black text-slate-600 uppercase tracking-widest">Amount</th>
                                    <th className="px-8 py-4 text-[10px] font-black text-slate-600 uppercase tracking-widest">Provider</th>
                                    <th className="px-8 py-4 text-[10px] font-black text-slate-600 uppercase tracking-widest text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {transactions.map((txn) => (
                                    <tr key={txn.id} className="group hover:bg-white/[0.02] transition-colors">
                                        <td className="px-8 py-5">
                                            <div className="text-sm font-bold text-white group-hover:text-primary-400 transition-colors">{txn.merchant}</div>
                                            <div className="text-[10px] font-mono text-slate-600">{txn.id}</div>
                                        </td>
                                        <td className="px-8 py-5">
                                            <div className="text-sm font-black text-white">{txn.currency} {txn.amount.toFixed(2)}</div>
                                            <div className="text-[10px] text-slate-600">Calculated FX</div>
                                        </td>
                                        <td className="px-8 py-5">
                                            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">{txn.psp}</div>
                                        </td>
                                        <td className="px-8 py-5 text-right">
                                            <StatusBadge status={txn.status} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Residual Tracker */}
                <div className="glass-card rounded-[2.5rem] p-8 border-white/5">
                    <div className="flex items-center gap-4 mb-10">
                        <div className="w-1.5 h-6 bg-accent-500 rounded-full" />
                        <h2 className="text-xl font-black text-white italic">Residuals</h2>
                    </div>

                    <div className="space-y-8">
                        {residuals.map((r) => (
                            <div key={r.source} className="group">
                                <div className="flex items-center justify-between mb-3 px-1">
                                    <div className="text-xs font-black text-slate-400 uppercase tracking-widest">{r.source}</div>
                                    <div className="text-xs font-black text-white">{r.share}</div>
                                </div>
                                <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-white/5">
                                    <div
                                        className={`h-full ${r.color} shadow-glow-sm transition-all duration-1000 group-hover:opacity-80`}
                                        style={{ width: r.share }}
                                    />
                                </div>
                                <div className="text-lg font-black text-white mt-3 px-1 group-hover:text-primary-400 transition-colors">
                                    {formatCurrency(r.amount)}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-12 p-6 rounded-2xl bg-white/[0.03] border border-white/5">
                        <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-2">Total Platform Earnings</div>
                        <div className="text-3xl font-black text-white tracking-tighter text-glow">$125,478.93</div>
                    </div>
                </div>
            </div>
        </div>
    );
}
