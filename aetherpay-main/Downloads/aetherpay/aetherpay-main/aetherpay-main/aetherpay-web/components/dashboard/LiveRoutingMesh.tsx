"use client";

import { motion } from "framer-motion";
import { useDndMonitor, useDraggable, useDroppable, DndContext } from "@dnd-kit/core";
import { useState } from "react";
import { Zap, Shield, DollarSign, Globe, Lock } from "lucide-react";

export default function LiveRoutingMesh() {
    const [activeRoute, setActiveRoute] = useState("OPTIMIZED");

    return (
        <div className="glass-card p-6 min-h-[300px] relative overflow-hidden group">
            <div className="flex items-center justify-between mb-6 relative z-10">
                <div>
                    <h3 className="text-xl font-black dark:text-white">Smart Routing Mesh</h3>
                    <p className="text-sm font-medium text-slate-500">Live decision engine optimization</p>
                </div>
                <div className="flex gap-2">
                    <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 text-xs font-bold rounded-lg border border-emerald-500/20 animate-pulse">
                        AI OPTIMIZED
                    </span>
                </div>
            </div>

            {/* Visual Mesh Representation */}
            <div className="relative h-[200px] w-full flex items-center justify-between px-10 z-10">

                {/* Source: Merchant */}
                <div className="relative">
                    <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-indigo-500/50 flex items-center justify-center shadow-[0_0_30px_rgba(99,102,241,0.3)]">
                        <Globe className="text-indigo-400 w-8 h-8" />
                    </div>
                    <p className="text-xs font-bold text-center mt-2 text-slate-400">Incoming</p>
                </div>

                {/* Connection Lines (Animated) */}
                <div className="flex-1 mx-4 relative h-full">
                    <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
                        {/* Path to Stripe */}
                        <motion.path
                            d="M 0 100 Q 150 20 300 100"
                            fill="transparent"
                            stroke="url(#gradient-stripe)"
                            strokeWidth="2"
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                        />
                        {/* Path to PayPal */}
                        <motion.path
                            d="M 0 100 Q 150 180 300 100"
                            fill="transparent"
                            stroke="url(#gradient-paypal)"
                            strokeWidth="2"
                            strokeDasharray="5,5"
                            initial={{ strokeDashoffset: 20 }}
                            animate={{ strokeDashoffset: 0 }}
                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        />
                        <defs>
                            <linearGradient id="gradient-stripe" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="#6366f1" stopOpacity="0" />
                                <stop offset="50%" stopColor="#6366f1" stopOpacity="1" />
                                <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                            </linearGradient>
                            <linearGradient id="gradient-paypal" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0" />
                                <stop offset="50%" stopColor="#0ea5e9" stopOpacity="1" />
                                <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
                            </linearGradient>
                        </defs>
                    </svg>

                    {/* Floating Particles */}
                    <motion.div
                        className="absolute top-1/2 left-0 w-3 h-3 bg-indigo-400 rounded-full shadow-[0_0_15px_#6366f1]"
                        animate={{
                            offsetDistance: "100%",
                            x: [0, 300],
                            y: [0, -40, 0] // Follows curve roughly
                        }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                    />
                </div>

                {/* Destination: PSPs */}
                <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3 p-2 pr-4 rounded-xl bg-indigo-500/10 border border-indigo-500/30 backdrop-blur-md">
                        <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
                            <Zap className="w-4 h-4" />
                        </div>
                        <div>
                            <p className="text-xs font-bold text-white">Stripe</p>
                            <p className="text-[10px] text-emerald-400">99.9% Success</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 p-2 pr-4 rounded-xl bg-sky-500/10 border border-sky-500/30 backdrop-blur-md opacity-50">
                        <div className="w-8 h-8 rounded-lg bg-sky-600 flex items-center justify-center text-white">
                            <Shield className="w-4 h-4" />
                        </div>
                        <div>
                            <p className="text-xs font-bold text-white">PayPal</p>
                            <p className="text-[10px] text-slate-400">Backup Ready</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Background Grid */}
            <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10 pointer-events-none"></div>
        </div>
    );
}
