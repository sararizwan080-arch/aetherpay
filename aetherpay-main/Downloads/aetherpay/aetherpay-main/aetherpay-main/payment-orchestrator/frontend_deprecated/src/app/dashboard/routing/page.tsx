"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import TemplateSelector from "@/components/workflow/TemplateSelector";
import {
    GitBranch,
    Plus,
    Search,
    MoreHorizontal,
    ArrowRight,
    Filter,
    CreditCard,
    Globe,
    DollarSign,
    AlertTriangle,
    Tag,
    Layers,
    MoveRight,
    Copy,
    Trash2
} from "lucide-react";

interface Rule {
    id: string;
    priority: number;
    name: string;
    conditions: { field: string; operator: string; value: string }[];
    action: string;
    active: boolean;
}

export default function RoutingPage() {
    const router = useRouter();
    const [rules, setRules] = useState<Rule[]>([]);
    const [loading, setLoading] = useState(true);
    const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);

    useEffect(() => {
        const fetchRules = async () => {
            try {
                const res = await fetch('/api/routing/rules');
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data)) {
                        setRules(data.map((r: any) => ({
                            id: r.id,
                            priority: r.priority,
                            name: r.name,
                            conditions: r.conditions as any,
                            action: (r.actions as any)?.[0]?.type === 'route' ? `Route to ${r.actions[0].pspConnectionId}` : r.actions?.[0]?.type || 'Unknown',
                            active: r.enabled
                        })));
                    }
                }
            } catch (error) {
                console.error("Failed to fetch rules", error);
            } finally {
                setLoading(false);
            }
        };

        fetchRules();
    }, []);

    const activeRules = rules.filter(r => r.active).length;

    const handleTemplateSelect = (templateId: string) => {
        console.log("Selected template:", templateId);
        setIsTemplateModalOpen(false);
        router.push(`/dashboard/routing/builder?template=${templateId}`);
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
        >
            <TemplateSelector
                isOpen={isTemplateModalOpen}
                onClose={() => setIsTemplateModalOpen(false)}
                onSelect={handleTemplateSelect}
            />

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white sm:text-5xl">
                        Decision Engine
                    </h1>
                    <p className="mt-3 text-lg font-medium text-slate-500 dark:text-slate-400 max-w-2xl">
                        Design granular optimization logic using data from every transaction.
                        <br />
                        <span className="text-indigo-600 dark:text-indigo-400 font-bold">{activeRules} active rules</span> processing live traffic.
                    </p>
                </div>

                <button
                    onClick={() => setIsTemplateModalOpen(true)}
                    className="flex items-center gap-2 px-6 py-3 bg-black dark:bg-white text-white dark:text-black rounded-xl text-sm font-black shadow-lg shadow-black/10 hover:scale-105 transition-all"
                >
                    <Plus className="w-4 h-4" /> New Workflow
                </button>
            </div>

            {/* Visualizer / Builder */}
            <div className="glass-card bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-[2.5rem] overflow-hidden min-h-[600px] flex flex-col">
                <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Layers className="w-5 h-5 text-indigo-500" />
                        <span className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">Priority Logic Stack</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Filter rules..."
                                className="pl-10 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold outline-none"
                            />
                        </div>
                    </div>
                </div>

                <div className="flex-1 p-8 bg-slate-50/30 dark:bg-black/10 relative">
                    {/* Vertical Line */}
                    <div className="absolute left-16 top-8 bottom-8 w-0.5 bg-slate-200 dark:bg-slate-800 z-0" />

                    <div className="space-y-6 relative z-10">
                        {rules.map((rule, idx) => (
                            <div key={rule.id} className="flex gap-6 group">
                                {/* Priority Indicator */}
                                <div className="w-16 flex flex-col items-center pt-4">
                                    <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black text-xs shadow-lg shadow-indigo-500/20 z-10 border-4 border-white dark:border-slate-950">
                                        {rule.priority}
                                    </div>
                                </div>

                                {/* Rule Card */}
                                <div className="flex-1 glass-card p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm hover:shadow-xl hover:border-indigo-500/30 transition-all cursor-pointer">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <h3 className="text-lg font-black text-slate-900 dark:text-white group-hover:text-indigo-600 transition-colors">
                                                {rule.name}
                                            </h3>

                                            {/* Conditions */}
                                            <div className="mt-4 flex flex-wrap gap-2">
                                                <span className="px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded text-[10px] font-black uppercase tracking-wider self-center">IF</span>
                                                {rule.conditions.map((cond, cIdx) => (
                                                    <div key={cIdx} className="flex items-center gap-2">
                                                        {cIdx > 0 && <span className="text-[10px] font-black text-slate-300 uppercase">AND</span>}
                                                        <div className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 rounded-lg flex items-center gap-2">
                                                            {getIconForField(cond.field)}
                                                            <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                                                                <span className="opacity-70">{cond.field}</span> <span className="text-indigo-500">{cond.operator}</span> <span className="text-indigo-900 dark:text-white">{cond.value}</span>
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-4">
                                            {/* Action */}
                                            <div className="flex items-center gap-3 pl-8 border-l border-slate-100 dark:border-slate-800">
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">THEN</span>
                                                <div className="px-4 py-2 bg-emerald-500 text-white rounded-xl shadow-lg shadow-emerald-500/20 text-xs font-black flex items-center gap-2">
                                                    <MoveRight className="w-4 h-4" />
                                                    {rule.action}
                                                </div>
                                            </div>

                                            {/* Actions */}
                                            <div className="flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button className="p-2 text-slate-400 hover:text-indigo-600 transition-colors">
                                                    <Copy className="w-4 h-4" />
                                                </button>
                                                <button className="p-2 text-slate-400 hover:text-rose-500 transition-colors">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {/* Default Fallback */}
                        <div className="flex gap-6 opacity-60">
                            <div className="w-16 flex flex-col items-center pt-4">
                                <div className="w-4 h-4 rounded-full bg-slate-300 dark:bg-slate-700 z-10 border-2 border-white dark:border-slate-950" />
                            </div>
                            <div className="flex-1 p-6 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl flex items-center gap-4">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">ELSE DEFAULT TO</span>
                                <div className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl text-xs font-black flex items-center gap-2">
                                    <GitBranch className="w-4 h-4" />
                                    Smart Routing (Auto-Pilot)
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </motion.div>
    );
}

function getIconForField(field: string) {
    if (field.includes("Country")) return <Globe className="w-3 h-3 text-indigo-500" />;
    if (field.includes("Card")) return <CreditCard className="w-3 h-3 text-indigo-500" />;
    if (field.includes("Amount") || field.includes("Currency")) return <DollarSign className="w-3 h-3 text-indigo-500" />;
    if (field.includes("Risk")) return <AlertTriangle className="w-3 h-3 text-indigo-500" />;
    return <Tag className="w-3 h-3 text-indigo-500" />;
}
