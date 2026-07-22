"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
    Lock,
    ShieldCheck,
    Globe,
    CreditCard,
    Database,
    ArrowRightLeft,
    Share2,
    Cloud,
    CheckCircle2,
    Search,
    Download,
    Upload,
    RefreshCw
} from "lucide-react";

export default function VaultPage() {
    const [cards, setCards] = useState<any[]>([]);

    useEffect(() => {
        fetch('/api/vault/cards')
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data)) setCards(data);
            })
            .catch(err => console.error(err));
    }, []);

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
        >
            {/* Header */}
            <div>
                <h1 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white sm:text-5xl">
                    Cloud Vault
                </h1>
                <p className="mt-3 text-lg font-medium text-slate-500 dark:text-slate-400 max-w-3xl">
                    Centralized, processor-agnostic storage for your payment data.
                    <br />
                    <span className="text-indigo-600 dark:text-indigo-400">{cards.length} Vaulted Instruments</span> secure.
                </p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {(cards.length > 0 ? [
                    { label: "Vaulted Instruments", value: cards.length.toString(), icon: Database, color: "text-indigo-500", bg: "bg-indigo-500/10" },
                    // Add other dynamic stats here if available, otherwise hide
                ] : [
                    { label: "Vaulted Instruments", value: "0", icon: Database, color: "text-indigo-500", bg: "bg-indigo-500/10" },
                    { label: "Network Tokens", value: "0", sub: "None active", icon: ShieldCheck, color: "text-emerald-500", bg: "bg-emerald-500/10" },
                    { label: "Card Updates", value: "0", sub: "No activity", icon: RefreshCw, color: "text-blue-500", bg: "bg-blue-500/10" },
                    { label: "Forwarding Calls", value: "0", sub: "No endpoints", icon: Share2, color: "text-amber-500", bg: "bg-amber-500/10" },
                ]).map((stat, i) => (
                    <div key={i} className="glass-card p-6 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-3xl">
                        <div className="flex items-center justify-between mb-4">
                            <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
                                <stat.icon className="w-5 h-5" />
                            </div>
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-right leading-tight">
                                Live<br />Data
                            </span>
                        </div>
                        <h3 className="text-3xl font-black text-slate-900 dark:text-white">{stat.value}</h3>
                        <p className="text-xs font-bold text-slate-500 mt-1">{stat.label} {stat.sub && <span className="opacity-60 font-normal">• {stat.sub}</span>}</p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left: Network Tokenization Status */}
                <div className="lg:col-span-2 glass-card p-8 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-[2.5rem]">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className="text-xl font-black text-slate-900 dark:text-white">Network Tokenization</h3>
                            <p className="text-sm font-medium text-slate-500 mt-1">Direct integration with Visa VTS and Mastercard MDES.</p>
                        </div>
                        <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/10 rounded-full border border-emerald-500/20">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span className="text-xs font-black text-emerald-600 uppercase tracking-wider">Active</span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 relative overflow-hidden group">
                            <div className="flex items-center justify-center h-48 text-slate-400 text-sm font-medium">
                                No active VTS tokens
                            </div>
                        </div>

                        <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 relative overflow-hidden group">
                            <div className="flex items-center justify-center h-48 text-slate-400 text-sm font-medium">
                                No active MDES tokens
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right: Data Portability */}
                <div className="glass-card p-8 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-[2.5rem] flex flex-col justify-between">
                    <div>
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-slate-100 dark:bg-slate-900 rounded-xl">
                                <ArrowRightLeft className="w-5 h-5 text-slate-600 dark:text-slate-400" />
                            </div>
                            <h3 className="text-lg font-black text-slate-900 dark:text-white">Data Portability</h3>
                        </div>
                        <p className="text-sm font-medium text-slate-500 mb-8">
                            Migrate data in or out of the Vault without vendor lock-in. Fully compliant PCI-DSS piping.
                        </p>

                        <div className="space-y-3">
                            <button className="w-full py-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-center justify-between px-6 hover:border-indigo-500 group transition-all">
                                <span className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-3">
                                    <Upload className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 transition-colors" /> Import from PSP
                                </span>
                                <span className="text-[10px] font-black bg-indigo-500 text-white px-2 py-1 rounded">NEW</span>
                            </button>
                            <button className="w-full py-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-center justify-between px-6 hover:border-indigo-500 group transition-all">
                                <span className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-3">
                                    <Download className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 transition-colors" /> Export Data
                                </span>
                            </button>
                        </div>
                    </div>

                    <div className="mt-8 pt-8 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-2 mb-2">
                            <ShieldCheck className="w-4 h-4 text-emerald-500" />
                            <span className="text-xs font-black text-emerald-600 uppercase tracking-wider">PCI-DSS Level 1</span>
                        </div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Vault ID: vlt_live_8392ns92ks
                        </p>
                    </div>
                </div>
            </div>

            {/* Bottom: Card Forwarding */}
            <div className="glass-card p-8 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-[2.5rem]">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-8">
                    <div>
                        <h3 className="text-xl font-black text-slate-900 dark:text-white">Card Forwarding Proxy</h3>
                        <p className="text-sm font-medium text-slate-500 mt-1">Securely share vaulted card data with 3rd party APIs (e.g. Loyalty, Travel Booking) without it touching your servers.</p>
                    </div>
                    <button className="flex items-center gap-2 px-6 py-2.5 bg-black dark:bg-white text-white dark:text-black rounded-xl text-sm font-black shadow-lg shadow-black/10 hover:scale-105 transition-all">
                        <Share2 className="w-4 h-4" /> New Proxy Endpoint
                    </button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-slate-100 dark:border-slate-800">
                                <th className="pb-4 pl-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Target Service</th>
                                <th className="pb-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Endpoint</th>
                                <th className="pb-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Method</th>
                                <th className="pb-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Fields Shared</th>
                                <th className="pb-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            <tr>
                                <td colSpan={5} className="py-8 text-center text-slate-500 text-sm">
                                    No forwarding endpoints configured.
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </motion.div>
    );
}
