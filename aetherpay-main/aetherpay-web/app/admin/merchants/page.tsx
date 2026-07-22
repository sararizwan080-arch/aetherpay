"use client";

import React, { useState } from "react";
import Link from "next/link";

// ===========================
// MOCK DATA
// ===========================

const merchants = [
    { id: "mer_001", name: "Nexus Global", tier: "Enterprise", volume: 2345678.90, successRate: 98.2, status: "active", nodes: 4, joined: "2023-11-01" },
    { id: "mer_002", name: "Apex Dynamics", tier: "Growth", volume: 1876543.21, successRate: 97.8, status: "active", nodes: 2, joined: "2023-12-15" },
    { id: "mer_003", name: "Velovise", tier: "Enterprise", volume: 1234567.89, successRate: 99.1, status: "active", nodes: 5, joined: "2024-01-05" },
    { id: "mer_004", name: "Lumina Co", tier: "Startup", volume: 98765.43, successRate: 96.4, status: "active", nodes: 1, joined: "2024-01-20" },
    { id: "mer_005", name: "CyberStream", tier: "Growth", volume: 543210.00, successRate: 94.2, status: "warning", nodes: 2, joined: "2024-01-25" },
    { id: "mer_006", name: "Titan Holdings", tier: "Enterprise", volume: 0, successRate: 0, status: "onboarding", nodes: 0, joined: "2024-02-01" },
];

// ===========================
// COMPONENTS
// ===========================

const StatusBadge = ({ status }: { status: string }) => {
    const styles: Record<string, string> = {
        active: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
        warning: "text-amber-400 bg-amber-500/10 border-amber-500/20",
        onboarding: "text-blue-400 bg-blue-500/10 border-blue-500/20",
        inactive: "text-slate-500 bg-slate-500/10 border-slate-500/20",
    };
    return (
        <span className={`px-2 py-0.5 text-[10px] font-black uppercase tracking-widest rounded-md border ${styles[status] || styles.inactive}`}>
            {status}
        </span>
    );
};

const TierBadge = ({ tier }: { tier: string }) => {
    const styles: Record<string, string> = {
        Enterprise: "bg-primary-500/20 text-primary-400",
        Growth: "bg-indigo-500/20 text-indigo-400",
        Startup: "bg-slate-500/20 text-slate-400",
    };
    return (
        <span className={`px-2 py-0.5 text-[10px] font-black uppercase tracking-widest rounded-md ${styles[tier] || styles.Startup}`}>
            {tier}
        </span>
    );
};

export default function MerchantsPage() {
    const formatCurrency = (val: number) =>
        new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact' }).format(val);

    return (
        <div className="animate-fade-in space-y-10">
            {/* Header Area */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-white mb-2 tracking-tighter">Merchant Matrix.</h1>
                    <p className="text-slate-500 font-medium italic">Advanced management of global merchant nodes and tiers.</p>
                </div>
                <div className="flex items-center gap-3">
                    <button className="btn-primary py-2.5 px-6 text-[10px] uppercase font-black tracking-widest shadow-glow-sm">Provision Merchant</button>
                </div>
            </div>

            {/* Merchant Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {merchants.map((merchant) => (
                    <div key={merchant.id} className="group glass-card rounded-[2.5rem] p-8 border-white/5 hover:border-primary-500/20 transition-all duration-500 flex flex-col">
                        <div className="flex items-center justify-between mb-8">
                            <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-white/5 flex items-center justify-center text-xl font-black text-primary-400 group-hover:shadow-glow-sm transition-all">
                                {merchant.name[0]}
                            </div>
                            <StatusBadge status={merchant.status} />
                        </div>

                        <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                                <h3 className="text-2xl font-black text-white tracking-tight group-hover:text-primary-400 transition-colors">{merchant.name}</h3>
                                <TierBadge tier={merchant.tier} />
                            </div>
                            <div className="text-[10px] font-mono text-slate-600 mb-8 uppercase tracking-widest">{merchant.id} / Node Count: {merchant.nodes}</div>

                            <div className="grid grid-cols-2 gap-8 mb-8">
                                <div>
                                    <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Volume 30D</div>
                                    <div className="text-lg font-black text-white">{formatCurrency(merchant.volume)}</div>
                                </div>
                                <div>
                                    <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Success Rate</div>
                                    <div className={`text-lg font-black ${merchant.successRate > 95 ? "text-emerald-400" : "text-amber-400"}`}>
                                        {merchant.successRate}%
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="pt-6 border-t border-white/5 flex items-center justify-between">
                            <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Joined {merchant.joined}</div>
                            <button className="text-[10px] font-black text-primary-400 uppercase tracking-widest hover:text-white transition-colors">Configure →</button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
