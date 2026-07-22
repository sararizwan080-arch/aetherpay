"use client";

import React from "react";

export default function SettingsPage() {
    return (
        <div className="animate-fade-in space-y-12">
            {/* Header Area */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-white mb-2 tracking-tighter italic">Global Config.</h1>
                    <p className="text-slate-500 font-medium">Fine-tune the orchestration engine and platform defaults.</p>
                </div>
                <div className="flex items-center gap-3">
                    <button className="btn-primary py-2.5 px-6 text-[10px] uppercase font-black tracking-widest shadow-glow-sm">Save Changes</button>
                </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-8">
                {/* Platform Identity */}
                <div className="glass-card rounded-[2.5rem] p-10 border-white/5 bg-slate-900/40">
                    <div className="flex items-center gap-4 mb-10">
                        <div className="w-1.5 h-6 bg-primary-500 rounded-full shadow-glow-sm" />
                        <h2 className="text-xl font-black text-white tracking-tight">Platform Identity</h2>
                    </div>

                    <div className="space-y-8">
                        <div>
                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Network Name</label>
                            <input
                                type="text"
                                defaultValue="AetherPay Enterprise"
                                className="w-full bg-slate-950/50 border border-white/5 rounded-2xl px-5 py-4 text-sm text-white focus:outline-none focus:border-primary-500/20 transition-all font-bold"
                            />
                        </div>
                        <div>
                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Support Gateway</label>
                            <input
                                type="email"
                                defaultValue="provisioning@aetherpay.co"
                                className="w-full bg-slate-950/50 border border-white/5 rounded-2xl px-5 py-4 text-sm text-white focus:outline-none focus:border-primary-500/20 transition-all font-bold"
                            />
                        </div>
                    </div>
                </div>

                {/* Default Yields */}
                <div className="glass-card rounded-[2.5rem] p-10 border-white/5 bg-slate-900/40">
                    <div className="flex items-center gap-4 mb-10">
                        <div className="w-1.5 h-6 bg-accent-500 rounded-full shadow-glow-sm" />
                        <h2 className="text-xl font-black text-white tracking-tight">Yield Structure</h2>
                    </div>

                    <div className="space-y-6">
                        {[
                            { label: "Base Processing Fee", val: "2.5", detail: "Global transaction baseline" },
                            { label: "Platform Residual", val: "0.5", detail: "Orchestration service fee" },
                            { label: "FX Spread Markup", val: "1.0", detail: "Inter-currency optimization" },
                        ].map((f) => (
                            <div key={f.label} className="flex items-center justify-between p-6 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.03] transition-all">
                                <div>
                                    <div className="text-sm font-bold text-white mb-1">{f.label}</div>
                                    <div className="text-[10px] font-medium text-slate-600">{f.detail}</div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <input
                                        type="number"
                                        defaultValue={f.val}
                                        step="0.1"
                                        className="w-16 bg-slate-950 border border-white/5 rounded-lg px-2 py-1.5 text-right text-sm font-black text-primary-400 focus:outline-none"
                                    />
                                    <span className="text-xs font-black text-slate-700">%</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Security & Access */}
                <div className="lg:col-span-2 glass-card rounded-[2.5rem] p-10 border-white/5 bg-slate-900/40">
                    <div className="flex items-center gap-4 mb-10">
                        <div className="w-1.5 h-6 bg-rose-500 rounded-full" />
                        <h2 className="text-xl font-black text-white tracking-tight">Security & Governance</h2>
                    </div>

                    <div className="grid md:grid-cols-2 gap-10">
                        <div>
                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Administrative Node</label>
                            <input
                                type="text"
                                defaultValue="admin-root-01"
                                readOnly
                                className="w-full bg-slate-900 border border-white/5 rounded-2xl px-5 py-4 text-sm text-slate-500 font-bold cursor-not-allowed"
                            />
                        </div>
                        <div className="flex items-end">
                            <button className="w-full btn-secondary py-4 px-6 text-xs font-black uppercase tracking-widest border-rose-500/20 text-rose-400 hover:bg-rose-500/10">Rotate Secrets</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
