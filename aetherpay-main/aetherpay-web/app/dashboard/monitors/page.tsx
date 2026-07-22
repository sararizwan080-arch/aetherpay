"use client";

import React from "react";
import { AreaChart, Area, BarChart, Bar, ResponsiveContainer, Tooltip } from 'recharts';
import { ArrowUpRight, ArrowDownRight, MoreHorizontal, ArrowRight } from "lucide-react";
import Link from 'next/link';

export default function MonitorsPage() {
    // Mock Data for mini charts
    const authRateData = [
        { val: 92 }, { val: 95 }, { val: 94 }, { val: 98 }, { val: 85 }, { val: 92 }, { val: 96 }
    ];
    const secureData = [
        { val: 20 }, { val: 25 }, { val: 30 }, { val: 25 }, { val: 40 }, { val: 35 }, { val: 45 }
    ];
    const salesData = [
        { val: 100 }, { val: 120 }, { val: 110 }, { val: 140 }, { val: 130 }, { val: 150 }, { val: 170 }
    ];
    const refundData = [
        { val: 10 }, { val: 5 }, { val: 12 }, { val: 8 }, { val: 15 }, { val: 5 }, { val: 2 }
    ];

    const recoveryData = [
        { name: 'Fallbacks', val: 45000 },
        { name: 'Retries', val: 32000 },
        { name: 'Auto-Update', val: 18000 },
    ];

    const declinesData = [
        { name: 'Insufficient', val: 65 },
        { name: 'Fraud', val: 25 },
        { name: 'Do Not Honor', val: 10 },
    ];

    return (
        <div className="space-y-12">

            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white">Snapshot</h1>
                </div>
                <Link href="/dashboard" className="flex items-center gap-1 text-sm font-bold text-slate-500 hover:text-indigo-600 transition-colors">
                    View dashboard <ArrowRight className="w-4 h-4" />
                </Link>
            </div>

            {/* Snapshot Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                <div className="glass-card p-8 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-[2rem]">
                    <h3 className="text-sm font-bold text-slate-500 mb-4">Total sales value</h3>
                    <div className="flex items-baseline gap-2">
                        <span className="text-4xl font-black text-slate-900 dark:text-white">EUR 342K</span>
                        <span className="text-sm font-bold text-slate-400">last 30 days</span>
                    </div>
                </div>

                <div className="glass-card p-8 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-[2rem]">
                    <h3 className="text-sm font-bold text-slate-500 mb-4">Authorization rate</h3>
                    <div className="flex items-baseline gap-2">
                        <span className="text-4xl font-black text-slate-900 dark:text-white">96.48%</span>
                        <span className="text-sm font-bold text-slate-400">last 30 days</span>
                    </div>
                </div>

                <div className="glass-card p-8 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-[2rem]">
                    <h3 className="text-sm font-bold text-slate-500 mb-4">Declines count</h3>
                    <div className="flex items-baseline gap-2">
                        <span className="text-4xl font-black text-slate-900 dark:text-white">147</span>
                        <span className="text-sm font-bold text-slate-400">last 30 days</span>
                    </div>
                </div>

            </div>

            {/* Curated Dashboards */}
            <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Curated dashboards</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

                    {/* Payments */}
                    <DashboardCard
                        title="Auth rate"
                        subtitle="Payment card %"
                        color="#6366f1"
                        data={authRateData}
                        category="Payments"
                        description="Get a unified view of your payment performance."
                    />

                    {/* 3D Secure */}
                    <DashboardCard
                        title="3DS attempt"
                        subtitle="Skipped %"
                        color="#eab308"
                        data={secureData}
                        category="3D Secure"
                        description="Identify the true impact of 3DS on your conversion."
                    />

                    {/* Sales */}
                    <DashboardCard
                        title="Sales value"
                        subtitle="Subscription €"
                        color="#14b8a6"
                        data={salesData}
                        category="Sales"
                        description="Track the influence of payments on your revenue growth."
                    />

                    {/* Refunds */}
                    <DashboardCard
                        title="Refund value"
                        subtitle="United States $"
                        color="#f43f5e"
                        data={refundData}
                        category="Refunds"
                        description="Gain clarity on where refunds stem from."
                    />

                </div>

                {/* Bottom Row - Bar Charts */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">

                    {/* Sales Recovery */}
                    <div className="glass-card p-8 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-[2rem] flex flex-col justify-between min-h-[300px]">
                        <div className="h-40 w-full mb-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={recoveryData}>
                                    <Bar dataKey="val" fill="#818cf8" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>

                        <div className="bg-white dark:bg-slate-900 -mx-4 -mb-4 p-6 rounded-3xl shadow-sm border border-slate-50 dark:border-slate-800 relative">
                            <div className="absolute -top-6 left-6 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 px-4 py-2 rounded-xl shadow-sm text-xs font-bold flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-indigo-500" />
                                Sales recovered
                                <span className="text-slate-400">Fallbacks €</span>
                            </div>

                            <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-2">Sales Recovery</h3>
                            <p className="text-xs text-slate-500 font-medium leading-relaxed mt-1">
                                Monitor and measure the value of revenue recovered through Primer.
                            </p>
                        </div>
                    </div>

                    {/* Declines */}
                    <div className="glass-card p-8 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-[2rem] flex flex-col justify-between min-h-[300px]">
                        <div className="h-40 w-full mb-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={declinesData}>
                                    <Bar dataKey="val" fill="#f87171" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>

                        <div className="bg-white dark:bg-slate-900 -mx-4 -mb-4 p-6 rounded-3xl shadow-sm border border-slate-50 dark:border-slate-800 relative">
                            <div className="absolute -top-6 left-6 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 px-4 py-2 rounded-xl shadow-sm text-xs font-bold flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-rose-500" />
                                Declines
                                <span className="text-slate-400">Insufficient funds %</span>
                            </div>

                            <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-2">Declines</h3>
                            <p className="text-xs text-slate-500 font-medium leading-relaxed mt-1">
                                Pinpoint the precise reasons behind each payment decline for better insights.
                            </p>
                        </div>
                    </div>

                </div>
            </div>

        </div>
    );
}

function DashboardCard({ title, subtitle, color, data, category, description }: any) {
    return (
        <div className="glass-card bg-amber-50/50 dark:bg-slate-900/50 border border-white dark:border-slate-800 shadow-lg rounded-[2.5rem] overflow-hidden relative group hover:-translate-y-1 transition-transform duration-300">
            {/* Background Chart */}
            <div className="absolute top-0 left-0 right-0 h-48 opacity-40">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data}>
                        <defs>
                            <linearGradient id={`grad-${category}`} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={color} stopOpacity={0.4} />
                                <stop offset="100%" stopColor={color} stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <Area
                            type="monotone"
                            dataKey="val"
                            stroke={color}
                            strokeWidth={3}
                            fill={`url(#grad-${category})`}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>

            {/* Content Overlay */}
            <div className="relative pt-32 p-6">

                {/* Floating Label */}
                <div className="absolute top-20 left-6 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-sm rounded-xl px-4 py-2 flex items-center gap-2 z-10">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                    <div>
                        <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider leading-none mb-0.5">{title}</div>
                        <div className="text-xs font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">{subtitle}</div>
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-950 rounded-3xl p-6 shadow-sm border border-slate-50 dark:border-slate-800">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{category}</h3>
                    <p className="text-xs text-slate-500 font-medium leading-relaxed">
                        {description}
                    </p>
                </div>
            </div>
        </div>
    );
}
