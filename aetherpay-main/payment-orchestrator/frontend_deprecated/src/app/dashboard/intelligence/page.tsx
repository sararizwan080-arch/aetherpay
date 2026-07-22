"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
    BrainCircuit,
    TrendingUp,
    TrendingDown,
    Minus,
    ArrowRight,
    ShieldCheck,
    Target,
    Zap
} from "lucide-react";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Cell
} from "recharts";

interface Forecast {
    corridor: string;
    currentSuccess: number;
    predictedSuccess: number;
    confidence: number;
    trend: 'UP' | 'DOWN' | 'STABLE';
    recommendedPSP: string;
}

const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const item = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1 }
};

export default function IntelligencePage() {
    const [forecasts, setForecasts] = useState<Forecast[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchForecasts = async () => {
            try {
                const res = await fetch("/api/intelligence/predictive");
                const data = await res.json();
                setForecasts(data.forecasts);
            } catch (err) {
                console.error("Failed to fetch forecasts", err);
            } finally {
                setLoading(false);
            }
        };
        fetchForecasts();
    }, []);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px]">
                <div className="h-16 w-16 rounded-2xl bg-indigo-600 animate-pulse flex items-center justify-center text-white">
                    <BrainCircuit className="w-8 h-8" />
                </div>
                <p className="mt-6 text-sm font-black text-slate-400 uppercase tracking-[0.3em]">Synapsing Data Mesh...</p>
            </div>
        );
    }

    return (
        <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="space-y-10 pb-20"
        >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <motion.div variants={item}>
                    <h1 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white sm:text-5xl">
                        Predictive <span className="text-indigo-600">Intelligence</span>
                    </h1>
                    <p className="mt-3 text-lg font-medium text-slate-500 dark:text-slate-400 max-w-2xl">
                        Forecasting corridor performance with the AetherPay Intelligence Layer.
                    </p>
                </motion.div>

                <motion.div variants={item} className="flex items-center gap-3">
                    <div className="flex items-center gap-2 px-4 py-2 bg-slate-900 rounded-xl border border-slate-700 shadow-xl">
                        <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                        <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Model: AetherPay-Alpha v4</span>
                    </div>
                </motion.div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Forecast Grid */}
                <div className="lg:col-span-2 space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {forecasts.map((fc, idx) => (
                            <motion.div
                                key={idx}
                                variants={item}
                                className="glass-card p-8 group hover:border-indigo-500/30 transition-all"
                            >
                                <div className="flex justify-between items-start mb-6">
                                    <div className="h-12 w-12 rounded-2xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-400 group-hover:text-indigo-600 group-hover:bg-indigo-50 dark:group-hover:bg-indigo-500/10 transition-colors">
                                        <Target className="w-6 h-6" />
                                    </div>
                                    <div className="flex flex-col items-end">
                                        <div className={`flex items-center gap-1 text-xs font-black uppercase tracking-wider ${fc.trend === 'UP' ? 'text-emerald-500' : fc.trend === 'DOWN' ? 'text-rose-500' : 'text-slate-400'
                                            }`}>
                                            {fc.trend === 'UP' ? <TrendingUp className="w-3 h-3" /> : fc.trend === 'DOWN' ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                                            {fc.trend}
                                        </div>
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight mt-1">7D Accuracy: {fc.confidence}%</span>
                                    </div>
                                </div>

                                <h4 className="text-xl font-black text-slate-900 dark:text-white mb-1">{fc.corridor}</h4>
                                <p className="text-sm font-medium text-slate-500 mb-6">Confidence index: High</p>

                                <div className="flex items-end justify-between gap-4">
                                    <div className="flex-1 space-y-4">
                                        <div>
                                            <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-1">
                                                <span className="text-slate-400">Current</span>
                                                <span className="text-slate-900 dark:text-white">{fc.currentSuccess}%</span>
                                            </div>
                                            <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                                <div className="h-full bg-slate-300 dark:bg-slate-600 rounded-full" style={{ width: `${fc.currentSuccess}%` }} />
                                            </div>
                                        </div>
                                        <div>
                                            <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-1">
                                                <span className="text-indigo-500">Predicted (Next 24h)</span>
                                                <span className="text-indigo-600 font-bold">{fc.predictedSuccess}%</span>
                                            </div>
                                            <div className="h-1.5 w-full bg-indigo-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                                <motion.div
                                                    initial={{ width: 0 }}
                                                    animate={{ width: `${fc.predictedSuccess}%` }}
                                                    className="h-full premium-gradient rounded-full shadow-[0_0_12px_rgba(99,102,241,0.5)]"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-center justify-center p-4 bg-emerald-50 dark:bg-emerald-500/10 rounded-2xl border border-emerald-100 dark:border-emerald-500/20">
                                        <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest mb-1 text-center">Top Routing</span>
                                        <span className="text-sm font-black text-emerald-700 dark:text-emerald-400">{fc.recommendedPSP}</span>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>

                    {/* Chart Visualization */}
                    <motion.div variants={item} className="glass-card p-10">
                        <div className="flex items-center justify-between mb-10">
                            <div>
                                <h3 className="text-2xl font-black dark:text-white">Trend Volatility</h3>
                                <p className="text-sm font-medium text-slate-500">Visual comparison of current vs predicted mesh health</p>
                            </div>
                            <div className="flex items-center gap-6">
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full bg-slate-200" />
                                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Current</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full bg-indigo-500" />
                                    <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Forecast</span>
                                </div>
                            </div>
                        </div>

                        <div className="h-[400px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={forecasts}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                    <XAxis dataKey="corridor" stroke="#94A3B8" fontSize={10} fontWeight={900} tickLine={false} axisLine={false} />
                                    <YAxis domain={[80, 100]} stroke="#94A3B8" fontSize={10} fontWeight={900} tickLine={false} axisLine={false} />
                                    <Tooltip
                                        cursor={{ fill: 'transparent' }}
                                        contentStyle={{ backgroundColor: '#0F172A', border: 'none', borderRadius: '16px', color: '#fff' }}
                                    />
                                    <Bar dataKey="currentSuccess" fill="#E2E8F0" radius={[10, 10, 0, 0]} barSize={40} />
                                    <Bar dataKey="predictedSuccess" radius={[10, 10, 0, 0]} barSize={40}>
                                        {forecasts.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.trend === 'UP' ? '#6366f1' : '#f43f5e'} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </motion.div>
                </div>

                {/* Recommendations Sidebar */}
                <motion.div variants={item} className="space-y-8">
                    <div className="glass-card p-8 bg-slate-900 border-slate-800 shadow-2xl relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
                            <Zap className="w-20 h-20 text-white" />
                        </div>
                        <h3 className="text-white font-black text-xl mb-2">Auto-Optimizer</h3>
                        <p className="text-slate-400 text-sm mb-8 leading-relaxed">Let AetherPay AI automatically re-route traffic based on these 24h forecasts.</p>

                        <div className="space-y-4">
                            <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-800/50 border border-slate-700/50">
                                <div className="h-10 w-10 rounded-xl bg-indigo-500 flex items-center justify-center text-white flex-shrink-0">
                                    <ShieldCheck className="w-5 h-5" />
                                </div>
                                <div>
                                    <p className="text-xs font-black text-white uppercase tracking-widest">Fail-over Lock</p>
                                    <p className="text-[10px] text-slate-500 font-medium">Auto-preempt hardware PSP outages</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-800/50 border border-slate-700/50 opacity-40 grayscale">
                                <div className="h-10 w-10 rounded-xl bg-indigo-500 flex items-center justify-center text-white flex-shrink-0">
                                    <TrendingUp className="w-5 h-5" />
                                </div>
                                <div>
                                    <p className="text-xs font-black text-white uppercase tracking-widest">Fee Optimizer</p>
                                    <p className="text-[10px] text-slate-500 font-medium">Dynamic lowest-cost routing</p>
                                </div>
                            </div>
                        </div>

                        <button className="w-full mt-8 py-4 premium-gradient text-white rounded-2xl text-xs font-black uppercase tracking-[0.2em] shadow-lg shadow-indigo-500/20 active:scale-95 transition-all">
                            Enable Auto-Routing
                        </button>
                    </div>

                    <div className="glass-card p-8">
                        <h3 className="text-xl font-black dark:text-white mb-6">Model Insights</h3>
                        <div className="space-y-6">
                            {[
                                { label: "Data Samples", val: "14.2M" },
                                { label: "Neural Confidence", val: "94.8%" },
                                { label: "Refresh Cycle", val: "15 min" }
                            ].map((row, i) => (
                                <div key={i} className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-slate-800 last:border-0">
                                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{row.label}</span>
                                    <span className="text-sm font-black text-slate-900 dark:text-white">{row.val}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </motion.div>
            </div>
        </motion.div>
    );
}
