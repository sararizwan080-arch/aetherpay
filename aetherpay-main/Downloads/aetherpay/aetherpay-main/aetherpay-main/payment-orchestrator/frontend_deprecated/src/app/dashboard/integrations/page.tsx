"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Plus,
    Search,
    Filter,
    ChevronRight,
    ArrowLeft,
    CheckCircle2,
    Trash2,
    Lock,
    ExternalLink,
    X,
    LayoutGrid,
    List,
    Loader2
} from "lucide-react";
import {
    INTEGRATIONS,
    ProviderLogo,
    MethodIcon,
    IntegrationMetadata
} from "./metadata";

interface PSPConnection {
    id: string;
    name: string;
    pspType: string; // This will map to INTEGRATIONS.id
    isLive: boolean;
    createdAt: string;
    credentials: any;
}

export default function IntegrationsPage() {
    const [view, setView] = useState<"LIST" | "CATALOG" | "CONFIG">("LIST");
    const [activeTab, setActiveTab] = useState<"ALL" | "CONNECTED">("ALL");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedIntegration, setSelectedIntegration] = useState<IntegrationMetadata | null>(null);
    const [connections, setConnections] = useState<PSPConnection[]>([]);
    const [loading, setLoading] = useState(true);
    const [connecting, setConnecting] = useState(false);

    // Form State
    const [formData, setFormData] = useState<any>({});
    const [friendlyName, setFriendlyName] = useState("");
    const [isLive, setIsLive] = useState(false);

    const fetchConnections = async () => {
        try {
            const res = await fetch("/api/psp-connections");
            const data = await res.json();
            setConnections(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("Fetch connections failed", err);
            setConnections([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchConnections();
    }, []);

    const filteredCatalog = INTEGRATIONS.filter(item =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleSelectForConfig = (integration: IntegrationMetadata) => {
        setSelectedIntegration(integration);
        // Reset form
        setFormData({});
        setFriendlyName("");
        setIsLive(true);
        setView("CONFIG");
    };

    const handleConnect = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedIntegration) return;

        setConnecting(true);

        try {
            const payload = {
                pspType: selectedIntegration.id.toUpperCase(), // API expects uppercase usually
                name: friendlyName || selectedIntegration.name,
                credentials: formData,
                isLive
            };

            const res = await fetch("/api/psp-connections", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Failed to connect");
            }

            // Success
            alert(`Successfully connected ${selectedIntegration.name}!`);
            setView("LIST");
            fetchConnections(); // Refresh list

        } catch (error: any) {
            console.error("Connection failed:", error);
            alert(`Connection failed: ${error.message}`);
        } finally {
            setConnecting(false);
        }
    };

    return (
        <div className="space-y-8 pb-20">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white">
                        Integrations
                    </h1>
                    <div className="flex items-center gap-6 mt-4 border-b border-slate-200 dark:border-slate-800">
                        <button
                            onClick={() => { setActiveTab("ALL"); setView("CATALOG"); }}
                            className={`pb-3 text-sm font-bold transition-colors ${view === "CATALOG" ? "text-indigo-600 border-b-2 border-indigo-600" : "text-slate-500 hover:text-slate-900 dark:hover:text-white"}`}
                        >
                            All categories
                        </button>
                        <button
                            onClick={() => { setActiveTab("CONNECTED"); setView("LIST"); }}
                            className={`pb-3 text-sm font-bold transition-colors ${view === "LIST" ? "text-indigo-600 border-b-2 border-indigo-600" : "text-slate-500 hover:text-slate-900 dark:hover:text-white"}`}
                        >
                            Connected
                        </button>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl">
                        <button
                            onClick={() => setView("LIST")}
                            className={`p-2 rounded-lg transition-all ${view === "LIST" ? "bg-white dark:bg-slate-800 shadow-sm text-indigo-600" : "text-slate-400"}`}
                        >
                            <List className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => setView("CATALOG")}
                            className={`p-2 rounded-lg transition-all ${view === "CATALOG" ? "bg-white dark:bg-slate-800 shadow-sm text-indigo-600" : "text-slate-400"}`}
                        >
                            <LayoutGrid className="w-4 h-4" />
                        </button>
                    </div>
                    <button
                        onClick={() => setView("CATALOG")}
                        className="flex items-center gap-2 px-6 py-2.5 bg-black dark:bg-white text-white dark:text-black rounded-xl text-sm font-black hover:opacity-90 transition-all"
                    >
                        <Plus className="w-4 h-4" /> New integration
                    </button>
                </div>
            </div>

            {/* Content Area */}
            <AnimatePresence mode="wait">
                {view === "LIST" && (
                    <motion.div
                        key="list"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="glass-card overflow-hidden bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-3xl"
                    >
                        <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-white/5">
                            <div className="relative flex-1 max-w-md">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Search integrations..."
                                    className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold outline-none focus:ring-2 ring-indigo-500/20 transition-all"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-slate-50 dark:bg-slate-900/50">
                                    <tr>
                                        <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Name</th>
                                        <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Integration</th>
                                        <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Payment methods</th>
                                        <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Merchant IDs</th>
                                        <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Status</th>
                                        <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Date created</th>
                                        <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {connections.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="px-8 py-12 text-center text-slate-500">
                                                <div className="flex flex-col items-center justify-center gap-4">
                                                    <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-900 flex items-center justify-center">
                                                        <Search className="w-6 h-6 text-slate-400" />
                                                    </div>
                                                    <p className="font-bold">No integrations connected yet.</p>
                                                    <button onClick={() => setView("CATALOG")} className="text-indigo-600 hover:underline text-sm font-bold">
                                                        Browse catalog
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        connections.map((conn) => {
                                            const meta = INTEGRATIONS.find(i => i.id === conn.pspType.toLowerCase());
                                            return (
                                                <tr key={conn.id} className="group hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                                                    <td className="px-8 py-4">
                                                        <span className="text-sm font-bold text-slate-900 dark:text-white">{conn.name}</span>
                                                    </td>
                                                    <td className="px-8 py-4">
                                                        <div className="flex items-center gap-3">
                                                            <ProviderLogo id={conn.pspType.toLowerCase()} size="sm" />
                                                            <span className="text-sm font-medium text-slate-600 dark:text-slate-400">{meta?.name || conn.pspType}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-8 py-4">
                                                        <div className="flex items-center gap-1">
                                                            {meta?.supportedMethods?.slice(0, 3).map(m => (
                                                                <MethodIcon key={m} method={m} />
                                                            ))}
                                                            {meta?.supportedMethods && meta.supportedMethods.length > 3 && (
                                                                <span className="text-[10px] font-black text-slate-400 ml-1">+{meta.supportedMethods.length - 3}</span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-8 py-4 text-sm font-medium text-slate-500 text-center">1</td>
                                                    <td className="px-8 py-4">
                                                        <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1 rounded-full w-fit">
                                                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                            Active
                                                        </div>
                                                    </td>
                                                    <td className="px-8 py-4 text-xs font-medium text-slate-500">
                                                        {new Date(conn.createdAt).toLocaleDateString()}
                                                    </td>
                                                    <td className="px-8 py-4 text-right">
                                                        <button className="p-2 text-slate-400 hover:text-rose-600 transition-colors">
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </motion.div>
                )}

                {view === "CATALOG" && (
                    <motion.div
                        key="catalog"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="space-y-6"
                    >
                        <div className="flex items-center gap-4 bg-white dark:bg-slate-950 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Search Adyen, Stripe, PayPal..."
                                    className="w-full pl-12 pr-4 py-3 bg-slate-50 dark:bg-slate-900 border-none rounded-2xl text-sm font-bold outline-none focus:ring-2 ring-indigo-500/20 transition-all"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                            <button className="hidden md:flex items-center gap-2 px-6 py-3 bg-slate-50 dark:bg-slate-900 rounded-2xl text-sm font-bold text-slate-600 dark:text-slate-400">
                                <Filter className="w-4 h-4" /> All filters
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredCatalog.map((item) => (
                                <motion.div
                                    key={item.id}
                                    whileHover={{ y: -5 }}
                                    className="glass-card p-8 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-[2.5rem] flex flex-col group cursor-pointer"
                                    onClick={() => handleSelectForConfig(item)}
                                >
                                    <div className="flex justify-between items-start mb-6">
                                        <ProviderLogo id={item.id} size="lg" />
                                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 bg-slate-100 dark:bg-slate-900 px-3 py-1.5 rounded-full">
                                            {item.type}
                                        </span>
                                    </div>
                                    <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">{item.name}</h3>
                                    <p className="text-sm font-medium text-slate-500 leading-relaxed flex-1">
                                        {item.description}
                                    </p>
                                    <div className="mt-8 flex items-center justify-between">
                                        <div className="flex -space-x-1">
                                            {item.supportedMethods?.slice(0, 3).map(m => (
                                                <div key={m} className="w-6 h-6 rounded-full bg-slate-50 dark:bg-slate-900 border border-white dark:border-slate-800 flex items-center justify-center scale-90">
                                                    <MethodIcon method={m} />
                                                </div>
                                            ))}
                                        </div>
                                        <button className="text-sm font-black text-indigo-600 group-hover:translate-x-1 transition-transform flex items-center gap-1">
                                            Add integration <ChevronRight className="w-4 h-4" />
                                        </button>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </motion.div>
                )}

                {view === "CONFIG" && selectedIntegration && (
                    <motion.div
                        key="config"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4"
                    >
                        <div className="w-full max-w-5xl bg-white dark:bg-slate-950 rounded-[3rem] shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]">
                            {/* Left Panel: Instructions */}
                            <div className="w-full md:w-1/2 bg-slate-50 dark:bg-slate-900/50 p-12 overflow-y-auto no-scrollbar border-b md:border-b-0 md:border-r border-slate-100 dark:border-slate-800">
                                <button
                                    onClick={() => setView("CATALOG")}
                                    className="flex items-center gap-2 text-sm font-black text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors mb-8"
                                >
                                    <ArrowLeft className="w-4 h-4" /> Back to catalog
                                </button>

                                <ProviderLogo id={selectedIntegration.id} size="lg" />
                                <h2 className="text-4xl font-black text-slate-900 dark:text-white mt-6 mb-4">{selectedIntegration.name}</h2>
                                <div className="space-y-8 mt-10">
                                    <div>
                                        <h4 className="text-sm font-black uppercase tracking-widest text-indigo-600 mb-4">Setup Guide</h4>
                                        <ul className="space-y-4">
                                            {selectedIntegration.setupSteps.map((step, i) => (
                                                <li key={i} className="flex gap-4 items-start">
                                                    <div className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-xs font-black flex-shrink-0 mt-0.5">
                                                        {i + 1}
                                                    </div>
                                                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300 leading-relaxed">{step}</p>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    <div className="p-6 bg-white dark:bg-slate-950 rounded-3xl border border-slate-100 dark:border-slate-800">
                                        <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
                                            <Lock className="w-3 h-3" /> Security Note
                                        </h4>
                                        <p className="text-xs font-medium text-slate-500 leading-relaxed">
                                            Your credentials are encrypted using AES-256-GCM before storage. We never store raw secret keys in our primary application logs.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Right Panel: Form */}
                            <div className="w-full md:w-1/2 p-12 overflow-y-auto no-scrollbar relative">
                                <button
                                    onClick={() => setView("CATALOG")}
                                    className="absolute top-8 right-8 p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                                >
                                    <X className="w-6 h-6" />
                                </button>

                                <div className="max-w-md mx-auto h-full flex flex-col">
                                    <div className="mb-10">
                                        <h3 className="text-2xl font-black text-slate-900 dark:text-white">Credentials</h3>
                                        <p className="text-sm font-medium text-slate-500 mt-2">Enter your production or sandbox keys below.</p>
                                    </div>

                                    <form onSubmit={handleConnect} className="space-y-6 flex-1">
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Friendly Name</label>
                                            <input
                                                type="text"
                                                placeholder="e.g. Master Adyen Account"
                                                required
                                                value={friendlyName}
                                                onChange={(e) => setFriendlyName(e.target.value)}
                                                className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-900 border-2 border-transparent focus:border-indigo-500 rounded-2xl text-sm font-bold outline-none transition-all"
                                                disabled={connecting}
                                            />
                                        </div>

                                        {selectedIntegration.fields.map(field => (
                                            <div key={field.id} className="space-y-1.5">
                                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">{field.label}</label>
                                                <input
                                                    type={field.type}
                                                    placeholder={field.placeholder}
                                                    required
                                                    value={formData[field.id] || ""}
                                                    onChange={(e) => setFormData({ ...formData, [field.id]: e.target.value })}
                                                    className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-900 border-2 border-transparent focus:border-indigo-500 rounded-2xl text-sm font-bold outline-none transition-all"
                                                    disabled={connecting}
                                                />
                                                {field.instruction && (
                                                    <p className="text-[10px] font-bold text-slate-400 ml-1 flex items-center gap-1">
                                                        <ExternalLink className="w-2.5 h-2.5" /> {field.instruction}
                                                    </p>
                                                )}
                                            </div>
                                        ))}

                                        <div className="flex items-center justify-between p-6 bg-slate-50 dark:bg-slate-900 rounded-3xl mt-10">
                                            <div>
                                                <p className="text-sm font-black text-slate-900 dark:text-white">Enable Live Mode</p>
                                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Production Traffic</p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setIsLive(!isLive)}
                                                className={`h-6 w-11 rounded-full flex items-center px-1 transition-colors ${isLive ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-800'}`}
                                            >
                                                <div className={`h-4 w-4 bg-white rounded-full transition-transform ${isLive ? 'translate-x-5' : 'translate-x-0'}`} />
                                            </button>
                                        </div>

                                        <div className="mt-12 flex gap-4">
                                            <button
                                                type="button"
                                                onClick={() => setView("CATALOG")}
                                                className="flex-1 py-4 text-sm font-black text-slate-500 uppercase tracking-widest hover:text-slate-900 transition-colors"
                                                disabled={connecting}
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={connecting}
                                                className={`flex-[2] py-4 bg-black dark:bg-white text-white dark:text-black rounded-2xl text-sm font-black shadow-xl hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2 ${connecting ? 'opacity-70 cursor-not-allowed' : ''}`}
                                            >
                                                {connecting && <Loader2 className="w-4 h-4 animate-spin" />}
                                                {connecting ? 'Connecting...' : `Connect ${selectedIntegration.name}`}
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
