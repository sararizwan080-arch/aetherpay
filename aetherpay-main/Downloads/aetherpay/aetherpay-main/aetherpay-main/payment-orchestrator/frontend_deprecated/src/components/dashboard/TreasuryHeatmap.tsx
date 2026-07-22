"use client";

import React from "react";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Cell
} from 'recharts';
import { DollarSign, TrendingUp, Zap } from "lucide-react";

const data = [
    { day: 'Mon', amount: 45000, confidence: 98 },
    { day: 'Tue', amount: 52000, confidence: 95 },
    { day: 'Wed', amount: 38000, confidence: 92 },
    { day: 'Thu', amount: 61000, confidence: 90 },
    { day: 'Fri', amount: 58000, confidence: 88 },
    { day: 'Sat', amount: 22000, confidence: 85 },
    { day: 'Sun', amount: 18000, confidence: 82 }
];

export default function TreasuryHeatmap() {
    return (
        <div className="glass-card p-8 bg-slate-900 border-indigo-500/20 shadow-2xl overflow-hidden relative group">
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-indigo-500/10 rounded-full blur-[80px] group-hover:bg-indigo-500/20 transition-all duration-1000" />

            <div className="relative z-10 flex flex-col h-full">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h3 className="text-xl font-black text-white flex items-center gap-3">
                            <TrendingUp className="h-5 w-5 text-indigo-400" />
                            Liquidity Forecast
                        </h3>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">7-Day Predictive Cashflow Mesh</p>
                    </div>
                    <div className="flex gap-4">
                        <div className="text-right">
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">Projected Payout</p>
                            <p className="text-lg font-black text-indigo-400">$294,000</p>
                        </div>
                    </div>
                </div>

                <div className="flex-1 h-[250px] mt-4">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                            <XAxis
                                dataKey="day"
                                stroke="#475569"
                                fontSize={10}
                                fontWeight="bold"
                                axisLine={false}
                                tickLine={false}
                            />
                            <YAxis
                                stroke="#475569"
                                fontSize={10}
                                fontWeight="bold"
                                axisLine={false}
                                tickLine={false}
                                tickFormatter={(val) => `$${val / 1000}k`}
                            />
                            <Tooltip
                                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px' }}
                                itemStyle={{ color: '#818cf8', fontWeight: 'bold' }}
                            />
                            <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                                {data.map((entry, index) => (
                                    <Cell
                                        key={`cell-${index}`}
                                        fill={entry.confidence > 90 ? '#6366f1' : '#4f46e5'}
                                        fillOpacity={entry.confidence / 100}
                                    />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Zap className="h-4 w-4 text-amber-500" />
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">AI Consensus: 94% Stability</span>
                    </div>
                    <button className="text-[10px] font-black text-indigo-300 uppercase tracking-widest hover:text-indigo-200 transition-colors">
                        View Detailed Ledger
                    </button>
                </div>
            </div>
        </div>
    );
}
