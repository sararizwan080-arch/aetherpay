"use client";

import React, { useState } from "react";

// ===========================
// MOCK DATA
// ===========================

const revenueData = {
    totalRevenue: 125478.93,
    processingFees: 89234.56,
    platformFees: 25678.90,
    fxMarkup: 8234.12,
    otherFees: 2331.35,
    growth: "+15.2%",
    projected: 145000,
};

const merchantRevenue = [
    { name: "Nexus Global", revenue: 12345.67, share: "24%", color: "bg-primary-500" },
    { name: "Apex Dynamics", revenue: 9876.54, share: "18%", color: "bg-accent-500" },
    { name: "Velovise", revenue: 8765.43, share: "15%", color: "bg-indigo-400" },
    { name: "Lumina Co", revenue: 7654.32, share: "12%", color: "bg-purple-500" },
];

const monthlyTrend = [
    { month: "Sep", val: 82 },
    { month: "Oct", val: 88 },
    { month: "Nov", val: 94 },
    { month: "Dec", val: 102 },
    { month: "Jan", val: 115 },
    { month: "Feb", val: 125 },
];

// ===========================
// COMPONENTS
// ===========================

const StatCard = ({ title, value, detail, trend, up }: { title: string; value: string; detail: string; trend: string; up: boolean }) => (
    <div className="glass-card rounded-[2rem] p-8 border-white/5 hover:border-primary-500/20 transition-all duration-500">
        <div className="flex items-center justify-between mb-6">
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">{title}</div>
            <div className={`text-[10px] font-black px-2 py-0.5 rounded-md ${up ? "text-emerald-400 bg-emerald-500/10 border border-emerald-500/20" : "text-rose-400 bg-rose-500/10 border border-rose-500/20"}`}>
                {trend}
            </div>
        </div>
        <div className="text-4xl font-black text-white mb-2 tracking-tighter">{value}</div>
        <div className="text-xs font-medium text-slate-500">{detail}</div>
    </div>
);

export default function RevenuePage() {
    const formatCurrency = (val: number) =>
        new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

    return (
        <div className="animate-fade-in space-y-12">
            {/* Header Area */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-white mb-2 tracking-tighter">Revenue Analytics.</h1>
                    <p className="text-slate-500 font-medium italic">Deep-dive into platform residuals and merchant contributions.</p>
                </div>
                <div className="flex items-center gap-3 bg-white/5 p-1 rounded-2xl border border-white/5">
                    {["30D", "90D", "1Y", "ALL"].map((r) => (
                        <button key={r} className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${r === "30D" ? "bg-primary-600 text-white shadow-glow-sm" : "text-slate-500 hover:text-white"}`}>{r}</button>
                    ))}
                </div>
            </div>

            {/* Top Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Total Residuals" value={formatCurrency(revenueData.totalRevenue)} detail="Platform Net" trend="+15.2%" up={true} />
                <StatCard title="Processing Share" value={formatCurrency(revenueData.processingFees)} detail="Gross Volume Fees" trend="+8.4%" up={true} />
                <StatCard title="Markup Revenue" value={formatCurrency(revenueData.fxMarkup)} detail="FX Spreads" trend="+12.1%" up={true} />
                <StatCard title="Success Bonus" value={formatCurrency(revenueData.platformFees)} detail="Performance Share" trend="+5.2%" up={true} />
            </div>

            <div className="grid lg:grid-cols-2 gap-8">
                {/* Trend Chart */}
                <div className="glass-card rounded-[2.5rem] p-10 border-white/5 bg-slate-900/40">
                    <div className="flex items-center justify-between mb-12">
                        <div className="flex items-center gap-4">
                            <div className="w-1.5 h-6 bg-primary-500 rounded-full shadow-glow-sm" />
                            <h2 className="text-xl font-black text-white italic">Growth Trend</h2>
                        </div>
                        <div className="text-[10px] font-black text-emerald-400 uppercase tracking-widest bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20">Alpha Performance</div>
                    </div>

                    <div className="flex items-end justify-between gap-4 h-64 px-4">
                        {monthlyTrend.map((m, i) => (
                            <div key={m.month} className="flex-1 flex flex-col items-center gap-6 group">
                                <div className="relative w-full">
                                    <div
                                        className={`w-full rounded-2xl transition-all duration-1000 group-hover:shadow-[0_0_30px_rgba(99,102,241,0.3)] ${i === monthlyTrend.length - 1 ? "bg-gradient-to-t from-primary-600 to-primary-400 opacity-100" : "bg-white/[0.03] grayscale group-hover:grayscale-0 group-hover:opacity-40"}`}
                                        style={{ height: `${m.val}px` }}
                                    />
                                    {i === monthlyTrend.length - 1 && (
                                        <div className="absolute -top-12 left-1/2 -translate-x-1/2 text-xs font-black text-white animate-pulse whitespace-nowrap">
                                            $125K PEAK
                                        </div>
                                    )}
                                </div>
                                <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest group-hover:text-slate-400 transition-colors">{m.month}</div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Contribution */}
                <div className="glass-card rounded-[2.5rem] p-10 border-white/5 flex flex-col">
                    <div className="flex items-center gap-4 mb-12">
                        <div className="w-1.5 h-6 bg-accent-500 rounded-full" />
                        <h2 className="text-xl font-black text-white italic">Node Attribution</h2>
                    </div>

                    <div className="space-y-10 flex-1">
                        {merchantRevenue.map((m) => (
                            <div key={m.name} className="group">
                                <div className="flex items-center justify-between mb-4 px-1">
                                    <div className="text-sm font-black text-white group-hover:text-primary-400 transition-colors uppercase tracking-tight">{m.name}</div>
                                    <div className="text-xs font-black text-slate-500">{m.share} Contribution</div>
                                </div>
                                <div className="h-3 w-full bg-slate-900/50 rounded-full overflow-hidden p-0.5 border border-white/5">
                                    <div
                                        className={`h-full ${m.color} rounded-full transition-all duration-1000 group-hover:shadow-glow-sm`}
                                        style={{ width: m.share }}
                                    />
                                </div>
                                <div className="flex items-center justify-between mt-4 px-1">
                                    <div className="text-lg font-black text-white group-hover:text-glow transition-all">{formatCurrency(m.revenue)}</div>
                                    <div className="text-[10px] font-black text-slate-700 uppercase tracking-widest group-hover:text-slate-400 transition-colors">Yield Optimized</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
