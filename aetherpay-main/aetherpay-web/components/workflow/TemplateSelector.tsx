"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Layout,
    Globe,
    CreditCard,
    ShieldCheck,
    Truck,
    Users,
    Zap,
    X,
    ArrowRight
} from "lucide-react";

interface Template {
    id: string;
    title: string;
    description: string;
    icon: React.ElementType;
    color: string;
    category: string;
}

const templates: Template[] = [
    {
        id: "blank",
        title: "Create a blank workflow",
        description: "Start from scratch and build your own logic.",
        icon: Layout,
        color: "bg-slate-100 dark:bg-slate-800",
        category: "All"
    },
    {
        id: "routing-geo",
        title: "Route by Geography",
        description: "Route transactions based on card issuing country.",
        icon: Globe,
        color: "bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400",
        category: "Payment orchestration"
    },
    {
        id: "routing-amount",
        title: "High Value Routing",
        description: "Send high-value transactions to premium providers.",
        icon: CreditCard,
        color: "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400",
        category: "Payment orchestration"
    },
    {
        id: "fraud-check",
        title: "Risk-Based 3DS",
        description: "Trigger 3D Secure only for high-risk scores.",
        icon: ShieldCheck,
        color: "bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400",
        category: "Operational efficiency"
    },
    {
        id: "loyalty-vip",
        title: "VIP Customer Flow",
        description: "Offer specific payment methods to VIP tags.",
        icon: Users,
        color: "bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400",
        category: "Customer loyalty"
    },
    {
        id: "shipping-return",
        title: "Automated Refunds",
        description: "Process refunds automatically for return labels.",
        icon: Truck,
        color: "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400",
        category: "Shipping and returns"
    }
];

const categories = [
    "All",
    "Customer loyalty",
    "Operational efficiency",
    "Payment orchestration",
    "Shipping and returns"
];

interface TemplateSelectorProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (templateId: string) => void;
}

export default function TemplateSelector({
    isOpen,
    onClose,
    onSelect
}: TemplateSelectorProps) {
    const [selectedCategory, setSelectedCategory] = useState("All");

    const filteredTemplates = selectedCategory === "All"
        ? templates
        : templates.filter(t => t.category === selectedCategory || t.id === 'blank');

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="fixed inset-0 z-[101] flex items-center justify-center p-4 pointer-events-none"
                    >
                        <div className="bg-white dark:bg-slate-900 w-full max-w-5xl h-[80vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col pointer-events-auto border border-slate-200 dark:border-slate-800">

                            {/* Header */}
                            <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900 z-10">
                                <div>
                                    <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                                        Create new workflow
                                    </h2>
                                    <p className="text-slate-500 dark:text-slate-400 font-medium">
                                        Choose a template or start from scratch.
                                    </p>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                >
                                    <X className="w-6 h-6 text-slate-400" />
                                </button>
                            </div>

                            <div className="flex flex-1 overflow-hidden">
                                {/* Sidebar Categories */}
                                <div className="w-64 border-r border-slate-100 dark:border-slate-800 p-6 bg-slate-50/50 dark:bg-slate-950/50 overflow-y-auto hidden md:block">
                                    <div className="space-y-1">
                                        {categories.map((cat) => (
                                            <button
                                                key={cat}
                                                onClick={() => setSelectedCategory(cat)}
                                                className={`w-full text-left px-4 py-3 rounded-xl text-sm font-bold transition-all ${selectedCategory === cat
                                                        ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20"
                                                        : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                                                    }`}
                                            >
                                                {cat}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Content */}
                                <div className="flex-1 p-8 overflow-y-auto bg-slate-50/30 dark:bg-black/20">
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        {filteredTemplates.map((template) => (
                                            <motion.div
                                                layoutId={template.id}
                                                key={template.id}
                                                onClick={() => onSelect(template.id)}
                                                className="group relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 hover:shadow-xl hover:border-indigo-500/30 hover:-translate-y-1 transition-all cursor-pointer flex flex-col h-64"
                                            >
                                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${template.color}`}>
                                                    <template.icon className="w-6 h-6" />
                                                </div>
                                                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 group-hover:text-indigo-600 transition-colors">
                                                    {template.title}
                                                </h3>
                                                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                                                    {template.description}
                                                </p>
                                                <div className="mt-auto pt-4 flex items-center text-indigo-600 dark:text-indigo-400 text-sm font-black opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0">
                                                    Use Template <ArrowRight className="w-4 h-4 ml-2" />
                                                </div>
                                            </motion.div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
