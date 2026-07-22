"use client";

import { motion } from "framer-motion";
import { RevenueChart } from "@/components/dashboard/analytics/RevenueChart";
import { DeclineReasonChart } from "@/components/dashboard/analytics/DeclineReasonChart";
import {
    TrendingUp,
    AlertTriangle,
    Activity,
    Calendar,
    Download,
    Lightbulb,
    ArrowUpRight,
    ArrowDownRight
} from "lucide-react";

export default function ReportsPage() {
    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                        Analytics & Insights
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">
                        Real-time performance metrics and AI-driven optimization tips.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/10 transition-colors">
                        <Calendar className="w-4 h-4" />
                        <span>Last 7 Days</span>
                    </button>
                    <button className="p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-lg shadow-indigo-500/20 transition-all">
                        <Download className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* AI Insight Banner */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-6 rounded-3xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white relative overflow-hidden shadow-2xl shadow-indigo-500/20"
            >
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16" />
                <div className="relative z-10 flex items-start gap-4">
                    <div className="p-3 bg-white/20 backdrop-blur-md rounded-xl">
                        <Lightbulb className="w-6 h-6 text-yellow-300" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold">Optimization Opportunity Detected</h3>
                        <p className="text-indigo-100 mt-1 max-w-2xl text-sm leading-relaxed">
                            We noticed a 15% spike in "Do Not Honor" declines from <strong>Visa Cards in Brazil</strong>.
                            Enabling 3D Secure for transactions over $50 in this region could recover approximately <strong>$4,200</strong> in revenue.
                        </p>
                        <button className="mt-4 px-4 py-2 bg-white text-indigo-600 rounded-lg text-xs font-black uppercase tracking-wider hover:bg-indigo-50 transition-colors">
                            Apply Fix
                        </button>
                    </div>
                </div>
            </motion.div>

            {/* KPI Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { label: "Gross Volume", value: "$128,430", change: "+12.5%", trend: "up", icon: Activity },
                    { label: "Success Rate", value: "94.2%", change: "+0.8%", trend: "up", icon: TrendingUp },
                    { label: "Failed Txns", value: "142", change: "-5.0%", trend: "down", icon: AlertTriangle }, // down is good for failure
                    { label: "Saved by Routing", value: "$12,450", change: "+8.2%", trend: "up", icon: ShieldCheck },
                ].map((kpi, i) => (
                    <motion.div
                        key={kpi.label}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="p-6 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl backdrop-blur-xl"
                    >
                        <div className="flex justify-between items-start">
                            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 text-slate-500 dark:text-slate-400">
                                <kpi.icon className="w-5 h-5" />
                            </div>
                            <div className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${kpi.trend === 'up' && kpi.label !== 'Failed Txns' ? 'bg-emerald-500/10 text-emerald-600' :
                                    kpi.trend === 'down' && kpi.label === 'Failed Txns' ? 'bg-emerald-500/10 text-emerald-600' :
                                        'bg-rose-500/10 text-rose-600'
                                }`}>
                                {kpi.trend === 'up' ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                                {kpi.change}
                            </div>
                        </div>
                        <div className="mt-4">
                            <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">{kpi.value}</h3>
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">{kpi.label}</p>
                        </div>
                    </motion.div>
                ))}
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Revenue Chart */}
                <div className="lg:col-span-2 p-6 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-3xl backdrop-blur-xl">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="font-bold text-slate-900 dark:text-white text-lg">Revenue Trends</h3>
                        <div className="flex gap-2">
                            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                                <span className="w-2 h-2 rounded-full bg-indigo-500" /> Volume
                            </div>
                        </div>
                    </div>
                    <RevenueChart />
                </div>

                {/* Decline Analysis */}
                <div className="p-6 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-3xl backdrop-blur-xl">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="font-bold text-slate-900 dark:text-white text-lg">Decline Reasons</h3>
                    </div>
                    <DeclineReasonChart />
                    <div className="mt-4 p-4 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20">
                        <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wide mb-1">Top Offender</div>
                        <div className="text-sm text-indigo-900 dark:text-indigo-100 font-medium">
                            "Do Not Honor" accounts for <strong>42%</strong> of all failures this week.
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// Helper icon
function ShieldCheck({ className }: { className?: string }) {
    return (
        <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></svg>
    )
}
