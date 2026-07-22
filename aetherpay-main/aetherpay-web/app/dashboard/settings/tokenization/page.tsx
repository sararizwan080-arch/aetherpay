"use client";

import { useState } from "react";
import { Save, ShieldCheck, CreditCard, Activity, ArrowRight, Info } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export default function TokenizationPage() {
    const [rolloutPercentage, setRolloutPercentage] = useState(10);
    const [isSaved, setIsSaved] = useState(false);

    const data = [
        { name: 'Auth Rate', PAN: 82, NetworkToken: 89 },
        { name: 'Fraud Decline', PAN: 4, NetworkToken: 0.5 },
    ];

    const handleSave = () => {
        setIsSaved(true);
        setTimeout(() => setIsSaved(false), 2000);
    };

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Network Tokenization</h1>
                    <p className="text-gray-500">Manage your transition from PANs to Network Tokens (VTS/MDES).</p>
                </div>
                <button
                    onClick={handleSave}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${isSaved ? 'bg-green-600 text-white' : 'bg-indigo-600 text-white hover:bg-indigo-700'
                        }`}
                >
                    {isSaved ? <ShieldCheck className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                    {isSaved ? 'Strategy Updated' : 'Update Strategy'}
                </button>
            </div>

            {/* Performance Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-medium text-gray-500">Uplift</h3>
                        <Activity className="w-4 h-4 text-green-500" />
                    </div>
                    <div className="text-3xl font-bold text-gray-900">+7.2%</div>
                    <p className="text-xs text-green-600 mt-1 font-medium">Auth Rate Improvement</p>
                </div>
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-medium text-gray-500">Tokens Active</h3>
                        <ShieldCheck className="w-4 h-4 text-indigo-500" />
                    </div>
                    <div className="text-3xl font-bold text-gray-900">1,240</div>
                    <p className="text-xs text-gray-500 mt-1">Vaulted Network Tokens</p>
                </div>
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-medium text-gray-500">Cost Saving</h3>
                        <CreditCard className="w-4 h-4 text-blue-500" />
                    </div>
                    <div className="text-3xl font-bold text-gray-900">$420.00</div>
                    <p className="text-xs text-gray-500 mt-1">Interchange Optimization</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Rollout Control */}
                <div className="bg-white p-6 rounded-xl border border-gray-200 space-y-6">
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900 mb-2">Rollout Strategy</h2>
                        <p className="text-sm text-gray-500">Control the percentage of traffic that attempts to vault using Network Tokens vs Standard PAN.</p>
                    </div>

                    <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-100 flex gap-3">
                        <Info className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                        <div className="text-sm text-indigo-800">
                            <strong>Experiment Mode Active:</strong> We recommend keeping rollout below 20% for the first week to establish a baseline comparison.
                        </div>
                    </div>

                    <div className="pt-8 pb-4 px-2">
                        <div className="relative">
                            <input
                                type="range"
                                min="0"
                                max="100"
                                value={rolloutPercentage}
                                onChange={(e) => setRolloutPercentage(parseInt(e.target.value))}
                                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                            />
                            <div className="flex justify-between mt-2 text-xs font-medium text-gray-500">
                                <span>PAN Only (0%)</span>
                                <span>Hybrid (50%)</span>
                                <span>Full Migration (100%)</span>
                            </div>

                            {/* Value Bubble */}
                            <div
                                className="absolute -top-10 px-3 py-1 bg-gray-900 text-white text-sm font-bold rounded transform -translate-x-1/2 transition-all"
                                style={{ left: `${rolloutPercentage}%` }}
                            >
                                {rolloutPercentage}%
                            </div>
                        </div>
                    </div>

                    <div className="border-t pt-6">
                        <h4 className="font-medium text-gray-900 mb-3">Projected Impact</h4>
                        <div className="space-y-3 text-sm">
                            <div className="flex justify-between">
                                <span className="text-gray-500">Affected Transactions</span>
                                <span className="font-medium">~450 / day</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">Est. Auth Uplift</span>
                                <span className="font-medium text-green-600">+2-3%</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Comparison Chart */}
                <div className="bg-white p-6 rounded-xl border border-gray-200">
                    <h2 className="text-lg font-semibold text-gray-900 mb-6">Real-Time Performance</h2>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={data}>
                                <XAxis dataKey="name" fontSize={12} stroke="#888888" />
                                <YAxis fontSize={12} stroke="#888888" />
                                <Tooltip cursor={{ fill: 'transparent' }} />
                                <Bar dataKey="PAN" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="NetworkToken" fill="#6366f1" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="flex items-center justify-center gap-6 mt-4 text-sm">
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 bg-slate-400 rounded-full"></div>
                            <span className="text-gray-600">Standard PAN</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 bg-indigo-500 rounded-full"></div>
                            <span className="text-gray-900 font-medium">Network Token</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
