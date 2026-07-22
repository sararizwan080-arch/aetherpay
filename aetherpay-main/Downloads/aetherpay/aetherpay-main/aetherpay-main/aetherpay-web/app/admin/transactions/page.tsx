"use client";

import React, { useState } from "react";

// ===========================
// MOCK DATA
// ===========================

const transactions = [
    { id: "TX_1001", merchant: "Apex Dynamics", amount: 1250, currency: "USD", status: "succeeded", psp: "Stripe", method: "Mastercard •• 4412", date: "2024-02-05 14:30" },
    { id: "TX_1002", merchant: "Nexus Global", amount: 49.99, currency: "EUR", status: "succeeded", psp: "Adyen", method: "Visa •• 9012", date: "2024-02-05 14:25" },
    { id: "TX_1003", merchant: "Velovise", amount: 1290, currency: "USD", status: "pending", psp: "Checkout", method: "Amex •• 0019", date: "2024-02-05 14:22" },
    { id: "TX_1004", merchant: "Lumina Co", amount: 850, currency: "GBP", status: "failed", psp: "Stripe", method: "Visa •• 1156", date: "2024-02-05 14:18" },
    { id: "TX_1005", merchant: "Apex Dynamics", amount: 230, currency: "USD", status: "succeeded", psp: "Stripe", method: "Apple Pay", date: "2024-02-05 14:15" },
    { id: "TX_1006", merchant: "Nexus Global", amount: 75.50, currency: "EUR", status: "refunded", psp: "Adyen", method: "Visa •• 9012", date: "2024-02-05 14:10" },
];

// ===========================
// COMPONENTS
// ===========================

const StatusBadge = ({ status }: { status: string }) => {
    const styles: Record<string, string> = {
        succeeded: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
        pending: "text-amber-400 bg-amber-500/10 border-amber-500/20",
        failed: "text-rose-400 bg-rose-500/10 border-rose-500/20",
        refunded: "text-purple-400 bg-purple-500/10 border-purple-500/20",
    };
    return (
        <span className={`px-2 py-0.5 text-[10px] font-black uppercase tracking-widest rounded-md border ${styles[status] || styles.pending}`}>
            {status}
        </span>
    );
};

const TableHeader = ({ children }: { children: React.ReactNode }) => (
    <th className="px-8 py-5 text-[10px] font-black text-slate-600 uppercase tracking-widest text-left">{children}</th>
);

export default function TransactionsPage() {
    const [search, setSearch] = useState("");

    const formatCurrency = (val: number, cur: string) =>
        new Intl.NumberFormat('en-US', { style: 'currency', currency: cur }).format(val);

    return (
        <div className="animate-fade-in space-y-10">
            {/* Header Area */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-white mb-2 tracking-tighter">Transaction Monitor.</h1>
                    <p className="text-slate-500 font-medium italic">High-performance stream of global orchestration events.</p>
                </div>
                <div className="flex items-center gap-3">
                    <button className="btn-secondary py-2.5 px-6 text-[10px] uppercase font-black tracking-widest">Filters</button>
                    <button className="btn-primary py-2.5 px-6 text-[10px] uppercase font-black tracking-widest shadow-glow-sm">Export Data</button>
                </div>
            </div>

            {/* Stats bar */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { label: "Total Streamed", val: "1,240", detail: "Active Sessions" },
                    { label: "Success Rate", val: "99.2%", detail: "Regional Average" },
                    { label: "Avg Latency", val: "142ms", detail: "Provider Roundtrip" },
                    { label: "Fraud Blocks", val: "12", detail: "Last 60 Minutes" },
                ].map((s) => (
                    <div key={s.label} className="glass-card rounded-2xl p-6 border-white/5">
                        <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-3">{s.label}</div>
                        <div className="text-2xl font-black text-white mb-1">{s.val}</div>
                        <div className="text-[10px] font-medium text-slate-500 italic">{s.detail}</div>
                    </div>
                ))}
            </div>

            {/* Main Table */}
            <div className="glass-card rounded-[2.5rem] overflow-hidden border-white/5 bg-slate-900/20 backdrop-blur-xl">
                <div className="p-8 border-b border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="relative group flex-1 max-w-md">
                        <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 group-focus-within:text-primary-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="text"
                            placeholder="Trace transaction ID, merchant, or psp..."
                            className="w-full bg-slate-950/50 border border-white/5 rounded-xl pl-12 pr-4 py-3 text-sm text-white placeholder:text-slate-700 focus:outline-none focus:border-primary-500/20 transition-all font-medium"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest bg-white/5 px-3 py-1.5 rounded-lg border border-white/5">Live Stream</div>
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-glow-sm" />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-white/[0.01]">
                            <tr>
                                <TableHeader>Reference</TableHeader>
                                <TableHeader>Merchant Node</TableHeader>
                                <TableHeader>Amount</TableHeader>
                                <TableHeader>Pathway / Source</TableHeader>
                                <TableHeader>Timestamp</TableHeader>
                                <th className="px-8 py-5 text-[10px] font-black text-slate-600 uppercase tracking-widest text-right">State</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {transactions.map((t) => (
                                <tr key={t.id} className="group hover:bg-white/[0.02] transition-colors cursor-pointer">
                                    <td className="px-8 py-6">
                                        <div className="text-sm font-black text-white font-mono group-hover:text-primary-400 transition-colors tracking-tight">{t.id}</div>
                                        <div className="text-[10px] font-bold text-slate-600 uppercase tracking-widest mt-1">Universal UUID</div>
                                    </td>
                                    <td className="px-8 py-6 text-sm font-bold text-white italic">{t.merchant}</td>
                                    <td className="px-8 py-6">
                                        <div className="text-sm font-black text-white">{formatCurrency(t.amount, t.currency)}</div>
                                        <div className="text-[10px] text-slate-600 font-medium">Auto-FX applied</div>
                                    </td>
                                    <td className="px-8 py-6">
                                        <div className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">{t.psp}</div>
                                        <div className="text-[10px] font-medium text-slate-600 italic">{t.method}</div>
                                    </td>
                                    <td className="px-8 py-6 text-xs font-medium text-slate-500">{t.date}</td>
                                    <td className="px-8 py-6 text-right">
                                        <StatusBadge status={t.status} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="p-8 border-t border-white/5 flex items-center justify-between">
                    <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Showing 6 nodes of 1,240</div>
                    <div className="flex gap-2">
                        <button className="p-2 rounded-lg bg-white/5 border border-white/5 hover:bg-white/10 transition-all text-slate-600 hover:text-white">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" /></svg>
                        </button>
                        <button className="p-2 rounded-lg bg-white/5 border border-white/5 hover:bg-white/10 transition-all text-slate-600 hover:text-white">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" /></svg>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
