"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Ping {
    id: string;
    lat: number;
    lng: number;
    color: string;
}

export function LiveGlobe() {
    const [pings, setPings] = useState<Ping[]>([]);
    const containerRef = useRef<HTMLDivElement>(null);

    // Mock live feed
    useEffect(() => {
        const interval = setInterval(() => {
            const newPing = {
                id: Date.now().toString(),
                lat: Math.random() * 180 - 90,
                lng: Math.random() * 360 - 180,
                color: Math.random() > 0.5 ? "#6366f1" : "#d946ef", // Indigo or Fuchsia
            };
            setPings((prev) => [...prev.slice(-10), newPing]);
        }, 2000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="relative w-full h-[400px] flex items-center justify-center overflow-hidden rounded-3xl bg-slate-900/50 border border-white/10 glass-card">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900 via-[#020617] to-black"></div>

            {/* Abstract Globe Representation */}
            <div className="relative w-64 h-64 rounded-full border border-indigo-500/30 animate-spin-slow">
                <div className="absolute inset-0 rounded-full border-t border-indigo-400 opacity-50"></div>
                <div className="absolute inset-2 rounded-full border-b border-fuchsia-500/50 opacity-50 rotate-45"></div>

                {/* Core Glow */}
                <div className="absolute inset-0 bg-indigo-500/10 blur-xl rounded-full"></div>
            </div>

            {/* Live Pings (Simulated 3D) */}
            <div className="absolute inset-0 pointer-events-none">
                <AnimatePresence>
                    {pings.map((ping) => (
                        <PingMarker key={ping.id} />
                    ))}
                </AnimatePresence>
            </div>

            <div className="absolute bottom-4 left-4 flex gap-2 text-xs font-mono text-cyan-400">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse mt-1"></div>
                LIVE TRAFFIC FEED :: ORCHESTRATION ACTIVE
            </div>
        </div>
    );
}

function PingMarker() {
    // Random position on the "screen" for effect
    const top = Math.random() * 80 + 10 + "%";
    const left = Math.random() * 80 + 10 + "%";

    return (
        <motion.div
            initial={{ scale: 0, opacity: 1 }}
            animate={{ scale: 3, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2 }}
            className="absolute w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]"
            style={{ top, left }}
        />
    );
}
