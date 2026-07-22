"use client";

import { useState, useEffect } from "react";
import {
    ShieldAlert,
    ShieldCheck,
    FileText,
    Clock,
    ChevronRight,
    Download,
    Cpu,
    CheckCircle2,
    Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function DisputeCenterPage() {
    const [generatingId, setGeneratingId] = useState<string | null>(null);
    const [wizardStep, setWizardStep] = useState(0);

    // Mock Data
    const [disputes, setDisputes] = useState([
        {
            id: "dp_837482",
            txnId: "tx_998372",
            amount: 149.00,
            currency: "USD",
            reason: "Fraudulent Transaction (10.4)",
            status: "OPEN",
            dueBy: "2026-02-04",
            customer: "alex.doe@example.com",
            evidenceReady: false
        },
        {
            id: "dp_112344",
            txnId: "tx_773623",
            amount: 59.50,
            currency: "USD",
            reason: "Product Not Received (13.1)",
            status: "WON",
            dueBy: "2026-01-15",
            customer: "sahil@test.com",
            evidenceReady: true
        }
    ]);

    const handleGenerateEvidence = async (id: string) => {
        setGeneratingId(id);
        setWizardStep(0);

        // Step 1: Analyze
        await new Promise(r => setTimeout(r, 1000));
        setWizardStep(1);

        // Step 2: Logs
        await new Promise(r => setTimeout(r, 1000));
        setWizardStep(2);

        // Step 3: PDF
        await new Promise(r => setTimeout(r, 1500));
        setWizardStep(3); // Complete

        // Close
        await new Promise(r => setTimeout(r, 500));

        setDisputes(prev => prev.map(d =>
            d.id === id ? { ...d, status: "EVIDENCE_SUBMITTED", evidenceReady: true } : d
        ));
        setGeneratingId(null);
    };

    return (
        <div className="space-y-8 max-w-5xl mx-auto">

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                        Dispute Defense
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">
                        Use AI to automatically build and submit evidence packages.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <div className="px-4 py-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl font-bold text-sm border border-emerald-500/20">
                        Win Rate: 92%
                    </div>
                </div>
            </div>

            {/* List */}
            <div className="grid grid-cols-1 gap-4">
                {disputes.map((dispute) => (
                    <motion.div
                        key={dispute.id}
                        layout
                        className="p-6 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl flex flex-col lg:flex-row items-start lg:items-center gap-6 shadow-sm hover:shadow-md transition-all"
                    >
                        {/* Status Icon */}
                        <div className={`p-4 rounded-2xl flex-shrink-0 ${dispute.status === 'WON' ? 'bg-emerald-500/10 text-emerald-500' :
                            dispute.status === 'OPEN' ? 'bg-rose-500/10 text-rose-500' :
                                'bg-indigo-500/10 text-indigo-500'
                            }`}>
                            {dispute.status === 'WON' ? <ShieldCheck className="w-8 h-8" /> : <ShieldAlert className="w-8 h-8" />}
                        </div>

                        {/* Details */}
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 mb-1">
                                <h3 className="font-black text-xl text-slate-900 dark:text-white">
                                    {dispute.amount.toFixed(2)} {dispute.currency}
                                </h3>
                                <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${dispute.status === 'OPEN' ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400' :
                                    dispute.status === 'WON' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' :
                                        'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-400'
                                    }`}>
                                    {dispute.status.replace('_', ' ')}
                                </span>
                            </div>
                            <p className="text-slate-700 dark:text-slate-300 font-bold text-sm">
                                {dispute.reason}
                            </p>
                            <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
                                Customer: {dispute.customer}
                            </p>

                            <div className="flex items-center gap-4 mt-3 text-xs font-bold text-slate-400">
                                <span className="flex items-center gap-1">
                                    <Clock className="w-3 h-3" /> Due {dispute.dueBy}
                                </span>
                                <span>ID: {dispute.id}</span>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-3 w-full lg:w-auto">
                            {dispute.status === 'OPEN' ? (
                                <button
                                    onClick={() => handleGenerateEvidence(dispute.id)}
                                    disabled={!!generatingId}
                                    className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-lg shadow-indigo-500/20 transition-all active:scale-95 disabled:opacity-50"
                                >
                                    <Cpu className="w-4 h-4" />
                                    <span>Auto-Generate Evidence</span>
                                </button>
                            ) : (
                                <button className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/10 text-slate-700 dark:text-white rounded-xl font-bold transition-all">
                                    <Download className="w-4 h-4" />
                                    <span>Download Evidence PDF</span>
                                </button>
                            )}
                        </div>
                    </motion.div>
                ))}
            </div>

            {/* Evidence Wizard Modal */}
            <AnimatePresence>
                {generatingId && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="w-full max-w-md bg-white dark:bg-[#0a0a0a] border border-white/10 rounded-3xl p-8 shadow-2xl"
                        >
                            <div className="flex items-center gap-4 mb-6">
                                <div className="p-3 bg-indigo-600 rounded-xl text-white">
                                    <Cpu className="w-6 h-6 animate-pulse" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-slate-900 dark:text-white">AI Investigator</h2>
                                    <p className="text-sm text-slate-500">Building defense package...</p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <WizardStep status={wizardStep >= 0 ? 'active' : 'idle'} completed={wizardStep > 0} label="Analyzing Transaction Metadata" />
                                <WizardStep status={wizardStep >= 1 ? 'active' : 'idle'} completed={wizardStep > 1} label="Retrieving Access Logs (IP/Device)" />
                                <WizardStep status={wizardStep >= 2 ? 'active' : 'idle'} completed={wizardStep > 2} label="Compiling Customer Order History" />
                                <WizardStep status={wizardStep >= 3 ? 'active' : 'idle'} completed={wizardStep > 3} label="Generating Legal PDF" />
                            </div>

                            {wizardStep === 3 && (
                                <div className="mt-8 flex justify-center">
                                    <div className="flex items-center gap-2 text-emerald-500 font-bold animate-bounce">
                                        <CheckCircle2 className="w-5 h-5" /> Evidence Ready!
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

function WizardStep({ status, completed, label }: { status: string, completed: boolean, label: string }) {
    return (
        <div className="flex items-center gap-4">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-colors ${completed ? 'bg-emerald-500 text-white' :
                    status === 'active' ? 'bg-indigo-500 text-white' :
                        'bg-slate-200 dark:bg-white/10 text-slate-400'
                }`}>
                {completed ? <CheckCircle2 className="w-4 h-4" /> :
                    status === 'active' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> :
                        <div className="w-2 h-2 rounded-full bg-current" />}
            </div>
            <span className={`text-sm font-bold transition-opacity ${status === 'active' || completed ? 'text-slate-900 dark:text-white opacity-100' : 'text-slate-500 opacity-50'
                }`}>
                {label}
            </span>
        </div>
    );
}
