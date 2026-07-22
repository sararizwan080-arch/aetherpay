"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
    RefreshCw,
    CheckCircle2,
    Filter,
    Download,
    ChevronDown
} from "lucide-react";

export default function ReconciliationPage() {
    const [activeTab, setActiveTab] = useState('Reports');

    // Mock Data for Processor Breakdown
    const processors = [
        { name: "JPMC", saleFees: 49000.31, totalFees: 50000.21, gross: 536700.40 },
        { name: "Checkout.com", saleFees: 64000.21, totalFees: 65000.46, gross: 689200.50 },
        { name: "Stripe", saleFees: 45000.43, totalFees: 50000.22, gross: 510200.30 },
        { name: "Klarna", saleFees: 62000.05, totalFees: 68000.34, gross: 688900.50 },
    ];

    // Mock Data for Batches
    const batches = [
        { id: "302-MerchantA", date: "Jun 11, 2026", processor: "Wordplay", method: "Visa", amount: 23000.00, currency: "USD", txns: 3778, status: "Reconciled" },
        { id: "304-MerchantA", date: "Jun 11, 2026", processor: "Checkout.com", method: "Mastercard", amount: 10000.00, currency: "EUR", txns: 7827, status: "Reconciled" },
        { id: "307-MerchantA", date: "Jun 11, 2026", processor: "Mollie", method: "iDEAL", amount: 21240.00, currency: "SGD", txns: 1802, status: "Reconciled" },
        { id: "124-MerchantA", date: "Jun 10, 2026", processor: "Mollie", method: "Visa", amount: 20000.00, currency: "USD", txns: 1256, status: "Conflicts" },
        { id: "125-MerchantA", date: "Jun 10, 2026", processor: "Stripe", method: "Amex", amount: 15400.00, currency: "USD", txns: 982, status: "Updating" },
    ];

    const tabs = ['Reports', 'Costs overview', 'Processing', 'Connections'];

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
        >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white sm:text-5xl">
                        Reconciliation
                    </h1>
                    <ul className="flex items-center gap-6 mt-6 border-b border-slate-200 dark:border-slate-800 w-full md:w-auto overflow-x-auto">
                        {tabs.map((tab) => (
                            <li
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`pb-3 text-sm font-bold cursor-pointer transition-colors ${activeTab === tab
                                        ? 'text-indigo-600 border-b-2 border-indigo-600'
                                        : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                            >
                                {tab}
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            {activeTab === 'Reports' && (
                <>
                    {/* KPI Section */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Reconciliation Rate */}
                        <div className="glass-card p-8 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-3xl relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
                                <CheckCircle2 className="w-32 h-32" />
                            </div>
                            <div className="relative z-10">
                                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-1">Reconciliation Rate @ (30d)</h3>
                                <div className="text-5xl font-black text-slate-900 dark:text-white mt-4">98.24 %</div>
                                <div className="mt-4 flex items-center gap-2">
                                    <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                        <div className="h-full bg-indigo-600 w-[98.24%]" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Total Fees & Breakdown */}
                        <div className="lg:col-span-2 glass-card p-8 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-3xl">
                            <div className="flex flex-col md:flex-row justify-between gap-8">
                                <div>
                                    <h3 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-1">Total Fees @ (30d)</h3>
                                    <div className="text-4xl font-black text-slate-900 dark:text-white mt-2 tabular-nums">USD 320,210.00</div>
                                </div>

                                <div className="flex-1 overflow-x-auto">
                                    <table className="w-full text-right text-xs">
                                        <thead>
                                            <tr className="text-slate-400 font-bold uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
                                                <th className="text-left pb-2">Processor</th>
                                                <th className="pb-2">Sale Fees</th>
                                                <th className="pb-2">Total Fees</th>
                                                <th className="pb-2">Gross Sales</th>
                                            </tr>
                                        </thead>
                                        <tbody className="font-medium text-slate-600 dark:text-slate-300">
                                            {processors.map((p) => (
                                                <tr key={p.name} className="border-b border-slate-50 dark:border-slate-800/50 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                                                    <td className="text-left py-2 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                                        <div className="w-2 h-2 rounded-full bg-indigo-500" />
                                                        {p.name}
                                                    </td>
                                                    <td className="py-2 opacity-70">USD {p.saleFees.toLocaleString()}</td>
                                                    <td className="py-2 font-bold">USD {p.totalFees.toLocaleString()}</td>
                                                    <td className="py-2 opacity-70">USD {p.gross.toLocaleString()}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Batch Table */}
                    <div className="glass-card bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-3xl overflow-hidden">
                        <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4">
                            <div className="flex items-center gap-3">
                                {['Reconciled', 'Updating', 'Conflicts', 'Failed'].map(status => (
                                    <button key={status} className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                                        <div className={`w-1.5 h-1.5 rounded-full ${status === 'Reconciled' ? 'bg-emerald-500' :
                                            status === 'Updating' ? 'bg-blue-500' :
                                                status === 'Conflicts' ? 'bg-amber-500' : 'bg-rose-500'
                                            }`} />
                                        {status}
                                    </button>
                                ))}
                            </div>

                            <div className="flex items-center gap-3">
                                <button className="flex items-center gap-2 px-4 py-2 bg-slate-50 dark:bg-slate-900 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-indigo-600 transition-colors">
                                    <Filter className="w-3.5 h-3.5" /> Filters
                                </button>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800">
                                        <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Batch Status</th>
                                        <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Batch ID</th>
                                        <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Payout Date</th>
                                        <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Processor</th>
                                        <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Amount</th>
                                        <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {batches.map((batch) => (
                                        <tr key={batch.id} className="group hover:bg-slate-50 dark:hover:bg-slate-800/20 transition-colors">
                                            <td className="px-8 py-4">
                                                <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${batch.status === 'Reconciled' ? 'bg-emerald-100/50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400' :
                                                    batch.status === 'Updating' ? 'bg-blue-100/50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400' :
                                                        'bg-amber-100/50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
                                                    }`}>
                                                    <div className={`w-1.5 h-1.5 rounded-full ${batch.status === 'Reconciled' ? 'bg-emerald-500' :
                                                        batch.status === 'Updating' ? 'bg-blue-500' : 'bg-amber-500'
                                                        }`} />
                                                    {batch.status}
                                                </div>
                                            </td>
                                            <td className="px-8 py-4 text-xs font-bold text-slate-500 font-mono">{batch.id}</td>
                                            <td className="px-8 py-4 text-sm font-bold text-slate-700 dark:text-slate-300">{batch.date}</td>
                                            <td className="px-8 py-4">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[10px] font-black text-slate-500">
                                                        {batch.processor[0]}
                                                    </div>
                                                    <span className="text-sm font-bold text-slate-900 dark:text-white">{batch.processor}</span>
                                                </div>
                                            </td>
                                            <td className="px-8 py-4">
                                                <div className="text-right w-fit">
                                                    <div className="text-sm font-black text-slate-900 dark:text-white tabular-nums">{batch.amount.toLocaleString()} {batch.currency}</div>
                                                    <div className="text-[10px] font-bold text-slate-400">{batch.txns} Txns</div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button className="p-2 text-slate-400 hover:text-indigo-600 transition-colors bg-transparent border border-transparent hover:border-slate-200 hover:bg-white rounded-lg">
                                                        <RefreshCw className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button className="p-2 text-slate-400 hover:text-indigo-600 transition-colors bg-transparent border border-transparent hover:border-slate-200 hover:bg-white rounded-lg">
                                                        <Download className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button className="p-2 text-slate-400 hover:text-indigo-600 transition-colors">
                                                        <ChevronDown className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {/* Placeholder for other tabs */}
            {activeTab !== 'Reports' && (
                <div className="p-12 text-center bg-white dark:bg-slate-950 rounded-3xl border border-slate-200 dark:border-slate-800 border-dashed">
                    <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Filter className="w-6 h-6 text-slate-400" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        {activeTab} Module
                    </h3>
                    <p className="text-slate-500 mt-2">
                        Detailed analysis for {activeTab.toLowerCase()} is coming in the next update.
                    </p>
                </div>
            )}
        </motion.div>
    );
}
