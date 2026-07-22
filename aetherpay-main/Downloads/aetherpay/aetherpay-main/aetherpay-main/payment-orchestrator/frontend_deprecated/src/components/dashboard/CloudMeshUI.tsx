"use client";

import React, { useState, useEffect } from "react";
import {
    Cloud,
    Share2,
    Cpu,
    TrendingUp,
    ShieldCheck,
    RefreshCw,
    Network
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function CloudMeshUI() {
    const cloudNodes = [
        { provider: "AWS", region: "us-east-1", load: 38, health: "HEALTHY", traffic: "4.2k rps" },
        { provider: "GCP", region: "europe-west1", load: 12, health: "HEALTHY", traffic: "1.1k rps" },
        { provider: "AWS", region: "ap-southeast-1", load: 92, health: "SCALING", traffic: "8.9k rps" }
    ];

    const [isScaling, setIsScaling] = useState(false);

    useEffect(() => {
        const interval = setInterval(() => {
            setIsScaling(prev => !prev);
        }, 5000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="space-y-8 mt-12">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-3">
                        <Cloud className="h-6 w-6 text-sky-500" />
                        Hybrid Cloud Resilience
                    </h3>
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">
                        Active multi-cloud auto-scaling • Dynamic Traffic Steering
                    </p>
                </div>
                <div className="bg-sky-50 dark:bg-sky-500/10 px-3 py-1.5 rounded-lg border border-sky-100 dark:border-sky-500/20 flex items-center gap-2">
                    <RefreshCw className={`h-3 w-3 text-sky-600 ${isScaling ? 'animate-spin' : ''}`} />
                    <span className="text-[10px] font-black text-sky-700 dark:text-sky-300 uppercase tracking-widest">Topology Balanced</span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {cloudNodes.map((node, i) => (
                    <div key={i} className="glass-card p-6 border-slate-200 dark:border-slate-800 relative group overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-5">
                            <Network className="w-16 h-16" />
                        </div>

                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                                <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${node.provider === 'AWS' ? 'bg-orange-500/10 text-orange-500' : 'bg-blue-500/10 text-blue-500'
                                    }`}>
                                    <Cpu className="h-5 w-5" />
                                </div>
                                <div>
                                    <p className="text-xs font-black dark:text-white uppercase">{node.provider}</p>
                                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{node.region}</p>
                                </div>
                            </div>
                            <div className={`h-2 w-2 rounded-full ${node.health === 'HEALTHY' ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`} />
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-slate-400">
                                <span>Cluster Load</span>
                                <span>{node.load}%</span>
                            </div>
                            <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${node.load}%` }}
                                    className={`h-full ${node.load > 90 ? 'bg-amber-500' : 'bg-sky-500'}`}
                                />
                            </div>
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-tighter">
                                <span>Traffic: {node.traffic}</span>
                                <span>Auto-Scale: {node.health === 'HEALTHY' ? 'Standby' : 'EXEC'}</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="glass-card p-6 bg-gradient-to-br from-sky-900/20 to-indigo-900/20 border-sky-500/10 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-2xl bg-sky-500/20 flex items-center justify-center text-sky-400">
                        <Share2 className="h-6 w-6" />
                    </div>
                    <div>
                        <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">Indestructible Traffic Steering</h4>
                        <p className="text-xs text-slate-500 font-medium">99.999% SLA achieved via multi-provider failover. Traffic currently routed to AWS us-east-1.</p>
                    </div>
                </div>
                <button className="px-6 py-2.5 bg-sky-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-sky-500/20 hover:scale-105 transition-all">
                    Cluster Topology
                </button>
            </div>
        </div>
    );
}
