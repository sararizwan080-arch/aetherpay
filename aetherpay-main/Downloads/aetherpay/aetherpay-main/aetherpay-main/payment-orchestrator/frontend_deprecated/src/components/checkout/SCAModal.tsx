"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, ShieldCheck, X, Loader2 } from "lucide-react";

interface SCAModalProps {
    isOpen: boolean;
    onClose: () => void;
    action: {
        type: "REDIRECT" | "IFRAME" | "FORM";
        url: string;
        method?: string;
        data?: Record<string, string>;
    } | null;
}

export default function SCAModal({ isOpen, onClose, action }: SCAModalProps) {
    if (!isOpen || !action) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="absolute inset-0 bg-slate-950/60 backdrop-blur-xl"
                />

                <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-[32px] shadow-2xl overflow-hidden border border-white/10"
                >
                    {/* Header */}
                    <div className="p-6 bg-slate-50 dark:bg-slate-800 flex items-center justify-between border-b border-slate-100 dark:border-slate-700">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
                                <ShieldCheck className="w-5 h-5" />
                            </div>
                            <div>
                                <h3 className="text-sm font-black dark:text-white uppercase tracking-widest">Bank Verification</h3>
                                <div className="flex items-center gap-1.5">
                                    <Lock className="w-3 h-3 text-emerald-500" />
                                    <span className="text-[10px] font-bold text-slate-500 uppercase">Secure Link Established</span>
                                </div>
                            </div>
                        </div>
                        <button onClick={onClose} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors text-slate-400">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Challenge Content */}
                    <div className="p-8 aspect-square min-h-[500px] flex flex-col items-center justify-center relative">
                        {action.type === 'REDIRECT' ? (
                            <div className="text-center space-y-6">
                                <div className="relative">
                                    <div className="h-24 w-24 rounded-full border-t-4 border-indigo-500 animate-spin mx-auto" />
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <Lock className="w-8 h-8 text-indigo-500" />
                                    </div>
                                </div>
                                <div>
                                    <h4 className="text-xl font-black dark:text-white">Redirecting to Issuer...</h4>
                                    <p className="text-sm font-medium text-slate-500 mt-2">We are opening a secure portal for your bank to verify this transaction.</p>
                                </div>
                                <a
                                    href={action.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-2 px-8 py-4 premium-gradient text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-indigo-500/20"
                                >
                                    Continue to Bank
                                </a>
                            </div>
                        ) : (
                            <iframe
                                src={action.url}
                                className="w-full h-full border-none rounded-2xl bg-white"
                                title="3DS Challenge"
                            />
                        )}
                    </div>

                    {/* Footer */}
                    <div className="p-4 bg-slate-50 dark:bg-slate-800 text-center">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">
                            AetherPay SCA Layer • PCI-DSS v4.0 Compliant
                        </p>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
