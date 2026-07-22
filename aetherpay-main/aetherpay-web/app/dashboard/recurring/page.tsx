"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    RefreshCw,
    Calendar,
    TrendingUp,
    Users,
    AlertCircle,
    CheckCircle2,
    MoreHorizontal,
    Search,
    Filter,
    X,
    Plus
} from "lucide-react";

export default function RecurringPage() {
    const [isNewPlanOpen, setIsNewPlanOpen] = useState(false);

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8 relative"
        >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white sm:text-5xl">
                        Recurring <span className="text-indigo-600">Payments</span>
                    </h1>
                    <p className="mt-3 text-lg font-medium text-slate-500 dark:text-slate-400 max-w-2xl">
                        Manage subscriptions, billing cycles, and retention.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button className="flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                        <Filter className="w-4 h-4" /> Filter
                    </button>
                    <button
                        onClick={() => setIsNewPlanOpen(true)}
                        className="flex items-center gap-2 px-6 py-2.5 premium-gradient text-white rounded-xl text-sm font-black shadow-lg shadow-indigo-500/25 hover:scale-105 transition-all"
                    >
                        <RefreshCw className="w-4 h-4" /> New Plan
                    </button>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {[
                    { label: "MRR", value: "$42,500", change: "+12%", icon: TrendingUp },
                    { label: "Active Subs", value: "1,240", change: "+5%", icon: Users },
                    { label: "Churn Rate", value: "2.1%", change: "-0.5%", icon: RefreshCw },
                    { label: "Failed Renewals", value: "14", change: "+2", icon: AlertCircle, alert: true },
                ].map((kpi, i) => (
                    <div key={i} className="glass-card p-6 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-3xl">
                        <div className="flex items-center justify-between mb-4">
                            <div className={`p-3 rounded-xl ${kpi.alert ? 'bg-rose-500/10 text-rose-500' : 'bg-indigo-500/10 text-indigo-500'}`}>
                                <kpi.icon className="w-5 h-5" />
                            </div>
                            <span className={`text-xs font-bold px-2 py-1 rounded-full ${kpi.change.startsWith('+') ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                                {kpi.change}
                            </span>
                        </div>
                        <h3 className="text-3xl font-black text-slate-900 dark:text-white tabular-nums">{kpi.value}</h3>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">{kpi.label}</p>
                    </div>
                ))}
            </div>

            {/* Subscriptions Table */}
            <div className="glass-card overflow-hidden bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-3xl">
                <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">Active Subscriptions</h3>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search customer or plan..."
                            className="pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-xs font-bold outline-none focus:ring-2 ring-indigo-500/20 w-64"
                        />
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 dark:bg-slate-900/50">
                            <tr>
                                <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Customer</th>
                                <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Plan</th>
                                <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Status</th>
                                <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Next Billing</th>
                                <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 text-right">Amount</th>
                                <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 text-right"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            <tr>
                                <td colSpan={6} className="px-8 py-12 text-center text-slate-500 text-sm">
                                    No active subscriptions found. Create a new plan to get started.
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* New Plan Modal */}
            <AnimatePresence>
                {isNewPlanOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="w-full max-w-lg bg-white dark:bg-slate-950 rounded-3xl shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800"
                        >
                            <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
                                <h2 className="text-xl font-black text-slate-900 dark:text-white">Create Subscription Plan</h2>
                                <button
                                    onClick={() => setIsNewPlanOpen(false)}
                                    className="p-2 -mr-2 text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <div className="p-8 space-y-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Plan Name</label>
                                    <input type="text" placeholder="e.g. Pro Monthly" className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-bold outline-none focus:ring-2 ring-indigo-500/20" />
                                </div>
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Amount</label>
                                        <div className="relative">
                                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                                            <input type="number" placeholder="49.00" className="w-full pl-8 pr-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-bold outline-none focus:ring-2 ring-indigo-500/20" />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Interval</label>
                                        <select className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-bold outline-none focus:ring-2 ring-indigo-500/20 text-slate-600 dark:text-slate-300">
                                            <option>Monthly</option>
                                            <option>Yearly</option>
                                            <option>Weekly</option>
                                        </select>
                                    </div>
                                </div>
                                <button
                                    onClick={() => { setIsNewPlanOpen(false); alert("Plan created!"); }}
                                    className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-black shadow-lg shadow-indigo-500/20 transition-all"
                                >
                                    Create Plan
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}
