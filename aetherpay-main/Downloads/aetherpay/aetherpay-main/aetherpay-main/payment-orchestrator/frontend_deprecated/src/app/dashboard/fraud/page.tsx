"use client";

import React, { useState, useEffect } from "react";
import {
    Shield,
    ShieldAlert,
    ShieldCheck,
    Plus,
    Trash2,
    Search,
    UserX,
    Server,
    Globe,
    AlertTriangle,
    CheckCircle2,
    Activity,
    Zap,
    ChevronRight
} from "lucide-react";

interface BlocklistEntry {
    id: string;
    type: "EMAIL" | "IP" | "BIN" | "COUNTRY";
    value: string;
    reason: string;
    createdAt: string;
}

interface FraudRule {
    id: string;
    name: string;
    type: string;
    weight: number;
    active: boolean;
}

export default function FraudDashboard() {
    const [blocklist, setBlocklist] = useState<BlocklistEntry[]>([]);
    const [rules, setRules] = useState<FraudRule[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAdd, setShowAdd] = useState(false);

    // Form states
    const [newEntry, setNewEntry] = useState({
        type: "EMAIL",
        value: "",
        reason: ""
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/fraud");
            const data = await res.json();
            setBlocklist(data.blocklist || []);
            setRules(data.rules || []);
        } catch (e) {
            console.error("Failed to fetch fraud data");
        } finally {
            setLoading(false);
        }
    };

    const handleAddBlocklist = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch("/api/fraud", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(newEntry)
            });
            if (res.ok) {
                setShowAdd(false);
                setNewEntry({ type: "EMAIL", value: "", reason: "" });
                fetchData();
            }
        } catch (e) {
            alert("Failed to add entry");
        }
    };

    const deleteEntry = async (id: string) => {
        if (!confirm("Are you sure?")) return;
        try {
            await fetch(`/api/fraud?id=${id}`, { method: "DELETE" });
            fetchData();
        } catch (e) {
            alert("Delete failed");
        }
    };

    return (
        <div className="space-y-12">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 dark:text-white flex items-center gap-4">
                        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-xl shadow-primary/20">
                            <Shield className="h-7 w-7" />
                        </div>
                        <span className="text-gradient">Risk & Fraud Control</span>
                    </h1>
                    <p className="text-slate-500 font-bold mt-2 uppercase tracking-widest text-xs">
                        Protecting your business with Indestructible Sovereign Intelligence.
                    </p>
                </div>
                <div className="flex gap-3">
                    <div className="glass shadow-lg border-emerald-500/20 px-6 py-3 rounded-2xl flex items-center gap-3">
                        <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Signal Mesh Active</span>
                    </div>
                </div>
            </div>

            {/* Metrics Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                <div className="glass-card p-8 bg-slate-950/40 border-white/5 shadow-2xl relative overflow-hidden group">
                    <div className="absolute -right-6 -top-6 text-white/5 rotate-12 transition-transform group-hover:scale-125 duration-700">
                        <Activity className="w-24 h-24" />
                    </div>
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2">Protection Index</p>
                    <div className="flex items-end gap-3">
                        <h3 className="text-4xl font-black text-white tabular-nums tracking-tighter">99.98%</h3>
                        <span className="text-emerald-400 text-[10px] font-black mb-2 uppercase tracking-tight flex items-center gap-1">
                            PERFECT
                        </span>
                    </div>
                </div>

                <div className="glass-card p-8 bg-white/50 dark:bg-slate-900/50">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2">Active Blocklist</p>
                    <div className="flex items-end gap-3">
                        <h3 className="text-4xl font-black text-slate-900 dark:text-white tabular-nums tracking-tighter">{blocklist.length}</h3>
                        <span className="text-slate-400 text-[10px] font-black mb-2 uppercase tracking-tight italic">ENTITIES</span>
                    </div>
                </div>

                <div className="glass-card p-8 bg-white/50 dark:bg-slate-900/50">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2">Neural Rules</p>
                    <div className="flex items-end gap-3">
                        <h3 className="text-4xl font-black text-slate-900 dark:text-white tabular-nums tracking-tighter">{rules.length}</h3>
                        <span className="text-slate-400 text-[10px] font-black mb-2 uppercase tracking-tight">TRIGGERS</span>
                    </div>
                </div>

                <div className="glass-card p-8 bg-rose-500/10 border-rose-500/20">
                    <p className="text-[10px] font-black text-rose-500 uppercase tracking-[0.2em] mb-2 font-black">Blocks (24H)</p>
                    <div className="flex items-end gap-3">
                        <h3 className="text-4xl font-black text-rose-600 dark:text-rose-400 tabular-nums tracking-tighter">1,242</h3>
                        <div className="h-6 w-px bg-rose-500/20 mb-2" />
                        <span className="text-rose-400 text-[9px] font-black mb-2 uppercase tracking-tighter leading-none">Global<br />Intercept</span>
                    </div>
                </div>
            </div>

            {/* Sovereign Mesh Section */}
            <div className="glass-card p-10 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 border-white/10 shadow-3xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-12 opacity-[0.03] pointer-events-none scale-150 transform rotate-12">
                    <Globe className="w-96 h-96 text-white" />
                </div>

                <div className="absolute -left-20 -bottom-20 w-64 h-64 bg-indigo-500/20 rounded-full blur-[100px]" />

                <div className="relative z-10 max-w-3xl">
                    <div className="flex items-center gap-4 mb-6">
                        <div className="h-14 w-14 rounded-2xl bg-primary flex items-center justify-center text-white shadow-2xl shadow-primary/40 group overflow-hidden">
                            <Zap className="h-8 w-8 transition-transform group-hover:scale-125 duration-500" />
                        </div>
                        <div>
                            <h2 className="text-3xl font-black text-white tracking-tight">Sovereign Signal Mesh</h2>
                            <p className="text-indigo-400 font-black text-[10px] uppercase tracking-[0.3em] mt-1">Real-Time Decentralized Defense</p>
                        </div>
                    </div>
                    <p className="text-slate-300 font-medium text-xl leading-relaxed">
                        Protected by AetherPay's <span className="text-white font-black">Neural Core</span>. We analyze signal drift across all merchants to intercept high-velocity attacks <span className="text-gradient">at the edge</span>.
                    </p>

                    <div className="mt-10 flex items-center gap-10">
                        <div className="flex flex-col">
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Mesh Nodes</span>
                            <span className="text-2xl font-black text-white tracking-tighter">3,892</span>
                        </div>
                        <div className="h-10 w-px bg-white/10" />
                        <div className="flex flex-col">
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Signal Health</span>
                            <span className="text-xl font-bold text-emerald-400 flex items-center gap-2">
                                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                                Optimal
                            </span>
                        </div>
                        <button className="ml-auto flex items-center gap-3 px-8 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border border-white/10 active:scale-95">
                            Audit Neural Signals
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Blocklist Management */}
                <div className="lg:col-span-2 glass-card overflow-hidden">
                    <div className="p-8 border-b border-white/5 flex items-center justify-between bg-white/5">
                        <div>
                            <h2 className="text-xl font-black text-slate-900 dark:text-white">Manual Perimeter Control</h2>
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mt-1">Exclusive Merchant Blocklist</p>
                        </div>
                        <button
                            onClick={() => setShowAdd(true)}
                            className="premium-gradient text-white px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:scale-105 active:scale-95 transition-all shadow-xl shadow-primary/20"
                        >
                            <Plus className="h-4 w-4" />
                            Provision Block
                        </button>
                    </div>

                    {showAdd && (
                        <div className="p-8 bg-slate-950/20 border-b border-white/5 animate-in fade-in slide-in-from-top-4 duration-500">
                            <form onSubmit={handleAddBlocklist} className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest px-1 pb-2">Target Class</label>
                                    <select
                                        value={newEntry.type}
                                        onChange={(e) => setNewEntry({ ...newEntry, type: e.target.value as any })}
                                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-xs font-bold outline-none ring-primary/20 focus:ring-4 transition-all"
                                    >
                                        <option value="EMAIL">Email Entity</option>
                                        <option value="IP">Network IP</option>
                                        <option value="BIN">Card BIN (6-8)</option>
                                        <option value="COUNTRY">Jurisdiction</option>
                                    </select>
                                </div>
                                <div className="md:col-span-1">
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest px-1 pb-2">Identification</label>
                                    <input
                                        required
                                        type="text"
                                        placeholder="e.g. fraud@mesh.io"
                                        value={newEntry.value}
                                        onChange={(e) => setNewEntry({ ...newEntry, value: e.target.value })}
                                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-xs font-bold outline-none ring-primary/20 focus:ring-4 transition-all"
                                    />
                                </div>
                                <div className="md:col-span-1">
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest px-1 pb-2">Rationale</label>
                                    <input
                                        type="text"
                                        placeholder="Behavioral drift"
                                        value={newEntry.reason}
                                        onChange={(e) => setNewEntry({ ...newEntry, reason: e.target.value })}
                                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-xs font-bold outline-none ring-primary/20 focus:ring-4 transition-all"
                                    />
                                </div>
                                <div className="flex items-end gap-2">
                                    <button
                                        type="submit"
                                        className="flex-1 bg-slate-900 dark:bg-white text-white dark:text-slate-900 py-3.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:opacity-90 transition-all active:scale-95"
                                    >
                                        Enforce
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowAdd(false)}
                                        className="bg-white/5 dark:bg-white/5 border border-white/10 text-slate-500 p-3 rounded-xl hover:bg-white/10 transition-all"
                                    >
                                        <XComp className="h-5 w-5" />
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50/50 dark:bg-white/5 text-slate-500 text-[10px] uppercase font-black tracking-[0.2em]">
                                <tr>
                                    <th className="px-8 py-5">Entity Node</th>
                                    <th className="px-8 py-5">Class</th>
                                    <th className="px-8 py-5">Rationale</th>
                                    <th className="px-8 py-5">Enforced</th>
                                    <th className="px-8 py-5 text-right">Ops</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                                {blocklist.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-8 py-20 text-center text-slate-400 font-bold italic tracking-tight">
                                            The perimeter is currently clear. No manual blocks active.
                                        </td>
                                    </tr>
                                ) : (
                                    blocklist.map((entry) => (
                                        <tr key={entry.id} className="hover:bg-primary/5 transition-all group cursor-default">
                                            <td className="px-8 py-6 font-mono font-black text-slate-900 dark:text-white text-xs">{entry.value}</td>
                                            <td className="px-8 py-6">
                                                <span className="bg-rose-500/10 text-rose-600 dark:text-rose-400 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest border border-rose-500/20">
                                                    {entry.type}
                                                </span>
                                            </td>
                                            <td className="px-8 py-6 text-xs font-bold text-slate-500">{entry.reason}</td>
                                            <td className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-tighter">
                                                {new Date(entry.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                            </td>
                                            <td className="px-8 py-6 text-right">
                                                <button
                                                    onClick={() => deleteEntry(entry.id)}
                                                    className="p-2.5 text-slate-300 hover:text-rose-500 hover:bg-rose-500/5 rounded-xl transition-all"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Risk Rules Sidebar */}
                <div className="space-y-8">
                    <div className="glass-card p-8 bg-white/50 dark:bg-slate-900/50">
                        <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-3">
                            <AlertTriangle className="h-6 w-6 text-amber-500" />
                            Neural Rules
                        </h2>
                        <div className="mt-8 space-y-6">
                            {rules.length === 0 ? (
                                <div className="text-center py-6 bg-white/10 rounded-2xl border border-dashed border-slate-300 dark:border-white/10">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Autonomous rules active.</p>
                                    <button
                                        onClick={() => alert("Auto-initializing rules...")}
                                        className="text-primary text-[10px] font-black uppercase tracking-widest mt-3 hover:underline"
                                    >
                                        Re-Sync Library
                                    </button>
                                </div>
                            ) : (
                                rules.map(rule => (
                                    <div key={rule.id} className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-white/5 shadow-sm group hover:scale-[1.02] transition-all">
                                        <div className="flex items-center gap-4">
                                            <div className="h-10 w-10 bg-primary/10 rounded-xl flex items-center justify-center font-black text-xs text-primary shadow-inner">
                                                +{rule.weight}
                                            </div>
                                            <div>
                                                <p className="text-sm font-black text-slate-900 dark:text-white tracking-tight">{rule.name}</p>
                                                <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest">{rule.type}</p>
                                            </div>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input type="checkbox" checked={rule.active} className="sr-only peer" readOnly />
                                            <div className="w-10 h-6 bg-slate-200 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                                        </label>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div className="glass-card p-8 bg-gradient-to-br from-primary via-violet-600 to-indigo-900 text-white shadow-2xl relative overflow-hidden group">
                        <div className="absolute -right-6 -bottom-6 opacity-10 transform -rotate-12 transition-transform group-hover:scale-125 duration-700">
                            <Globe className="w-40 h-40" />
                        </div>
                        <h3 className="text-lg font-black flex items-center gap-3">
                            <Globe className="h-5 w-5" />
                            Geo-Perimeter
                        </h3>
                        <p className="text-[11px] font-bold text-white/70 mt-3 leading-relaxed">
                            Enforce regional blockades in sub-millisecond response times. Standard high-risk zones are intercepted by default.
                        </p>
                        <button className="w-full mt-6 bg-white text-primary text-[10px] font-black uppercase tracking-widest py-4 rounded-xl shadow-2xl shadow-black/20 hover:scale-[1.02] active:scale-95 transition-all">
                            Manage Geo-Logic
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

const XComp = ({ className, onClick }: any) => (
    <svg
        onClick={onClick}
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        <path d="M18 6 6 18" />
        <path d="m6 6 12 12" />
    </svg>
);
