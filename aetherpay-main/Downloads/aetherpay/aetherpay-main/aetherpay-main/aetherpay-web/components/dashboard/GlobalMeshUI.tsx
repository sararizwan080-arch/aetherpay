"use client";

import React, { useState, useEffect } from "react";
import {
    Globe,
    Activity,
    Server,
    ShieldCheck,
    Zap,
    MapPin,
    BarChart3
} from "lucide-react";
import { motion } from "framer-motion";

export default function GlobalMeshUI() {
    const nodes = [
        { id: "node-us-east", region: "North America", city: "Virginia", status: "HEALTHY", latency: "12ms" },
        { id: "node-eu-west", region: "Europe", city: "Dublin", status: "HEALTHY", latency: "24ms" },
        { id: "node-ap-south", region: "Asia Pacific", city: "Mumbai", status: "DEGRADED", latency: "142ms" },
        { id: "node-local", region: "Edge", city: "Current Node", status: "HEALTHY", latency: "2ms" }
    ];

    const [pulse, setPulse] = useState(false);

    useEffect(() => {
        const interval = setInterval(() => setPulse(p => !p), 2000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-3">
                        <Globe className={`h-6 w-6 text-indigo-600 ${pulse ? 'animate-pulse' : ''}`} />
                        Sovereign Global Mesh
                    </h2>
                    <p className="text-slate-500 font-medium text-sm mt-1">
                        Real-time synchronization across the decentralized AetherPay node network.
                    </p>
                </div>
                <div className="flex items-center gap-2 bg-indigo-50/50 dark:bg-indigo-500/10 px-4 py-2 rounded-xl border border-indigo-100 dark:border-indigo-500/20">
                    <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-black text-indigo-700 dark:text-indigo-300 uppercase tracking-widest">Mesh Online</span>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {nodes.map((node) => (
                    <div key={node.id} className="glass-card p-6 border-slate-200 dark:border-slate-800/50 hover:border-indigo-500/30 transition-all group relative overflow-hidden">
                        <div className="flex items-center justify-between mb-4">
                            <div className={`p-2 rounded-lg ${node.status === 'HEALTHY' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'}`}>
                                <Server className="h-5 w-5" />
                            </div>
                            <div className="flex flex-col items-end">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Latency</span>
                                <span className="text-xs font-bold font-mono">{node.latency}</span>
                            </div>
                        </div>

                        <div className="space-y-1">
                            <p className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">{node.id}</p>
                            <div className="flex items-center gap-1.5 text-slate-500">
                                <MapPin className="h-3 w-3" />
                                <span className="text-[10px] font-bold uppercase tracking-widest">{node.region} • {node.city}</span>
                            </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                            <span className={`text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest ${node.status === 'HEALTHY' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'
                                }`}>
                                {node.status}
                            </span>
                            <div className="flex gap-0.5">
                                {[1, 2, 3, 4, 5].map(i => (
                                    <div key={i} className={`h-1.5 w-1.5 rounded-full ${i <= (node.status === 'HEALTHY' ? 5 : 3) ? 'bg-indigo-500' : 'bg-slate-200 dark:bg-slate-800'}`} />
                                ))}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Mesh Visualization Chart Placeholder */}
            <div className="glass-card p-8 bg-slate-900 border-indigo-500/20 shadow-2xl relative overflow-hidden h-[300px] flex items-center justify-center">
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-indigo-500 rounded-full blur-[120px]" />
                </div>

                <div className="relative z-10 flex flex-col items-center gap-6">
                    <BarChart3 className="h-12 w-12 text-indigo-400 opacity-50" />
                    <div className="text-center">
                        <p className="text-lg font-black text-white italic opacity-50 uppercase tracking-widest">Propagation Topology Visualization</p>
                        <p className="text-xs text-slate-500 font-bold mt-2 uppercase tracking-tighter">Syncing 1,421 events/sec • Average mesh consensus: 42ms</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
