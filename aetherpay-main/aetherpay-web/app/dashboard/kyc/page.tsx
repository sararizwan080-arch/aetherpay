"use client";

import React, { useState, useEffect } from "react";
import {
    Fingerprint,
    Upload,
    CheckCircle2,
    FileText,
    ArrowRight,
    Building2,
    Globe,
    ShieldCheck,
    Lock,
    ExternalLink
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const steps = [
    { id: 1, name: "Company Profile", icon: Building2 },
    { id: 2, name: "Identity Upload", icon: Fingerprint },
    { id: 3, name: "Orchestration Mesh", icon: Globe }
];

export default function KYCOnboarding() {
    const [currentStep, setCurrentStep] = useState(1);
    const [loading, setLoading] = useState(true);
    const [status, setStatus] = useState<any>(null);
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        fetchStatus();
    }, []);

    const fetchStatus = async () => {
        try {
            const res = await fetch("/api/kyc");
            const data = await res.json();
            setStatus(data);
            if (data.status === "APPROVED") setCurrentStep(3);
        } catch (e) {
            console.error("Failed to fetch KYC status");
        } finally {
            setLoading(false);
        }
    };

    const handleUpload = async (type: string) => {
        setUploading(true);
        // Mock upload for this session
        setTimeout(async () => {
            await fetch("/api/kyc", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    type,
                    fileUrl: "https://secure.aetherpay.com/vault/doc_mock_123.pdf",
                    metadata: { uploaded_at: new Date() }
                })
            });
            setUploading(false);
            fetchStatus();
        }, 1500);
    };

    const container = {
        hidden: { opacity: 0 },
        show: { opacity: 1, transition: { staggerChildren: 0.1 } }
    };

    return (
        <motion.div variants={container} initial="hidden" animate="show" className="space-y-10 pb-20">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white sm:text-5xl">
                        Identity <span className="text-indigo-600">& Compliance</span>
                    </h1>
                    <p className="mt-3 text-lg font-medium text-slate-500 dark:text-slate-400 max-w-2xl">
                        Verified once. Authorized everywhere. Centralize your merchant identity for global scale.
                    </p>
                </div>

                <div className="glass-card px-6 py-3 border-emerald-500/20 bg-emerald-500/5 flex items-center gap-3">
                    <div className="h-4 w-4 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
                        Status: {status?.status || "PENDING"}
                    </span>
                </div>
            </div>

            {/* Step Indicator */}
            <div className="flex items-center justify-between max-w-4xl mx-auto mb-16 relative">
                <div className="absolute top-1/2 left-0 w-full h-1 bg-slate-100 dark:bg-slate-800 -translate-y-1/2 -z-10" />
                {steps.map((step) => {
                    const isActive = currentStep === step.id;
                    const isCompleted = currentStep > step.id || status?.status === "APPROVED";
                    const Icon = step.icon;
                    return (
                        <div key={step.id} className="flex flex-col items-center">
                            <div className={`h-14 w-14 rounded-2xl flex items-center justify-center transition-all duration-500 shadow-xl ${isCompleted ? "bg-emerald-500 text-white" :
                                isActive ? "premium-gradient text-white scale-110" : "bg-white dark:bg-slate-900 text-slate-400 border border-slate-200 dark:border-slate-800"
                                }`}>
                                {isCompleted ? <CheckCircle2 className="h-6 w-6" /> : <Icon className="h-6 w-6" />}
                            </div>
                            <span className={`mt-4 text-[10px] font-black uppercase tracking-widest ${isActive ? "text-indigo-600" : "text-slate-400"}`}>
                                {step.name}
                            </span>
                        </div>
                    );
                })}
            </div>

            <AnimatePresence mode="wait">
                {currentStep === 1 && (
                    <motion.div key="step1" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="max-w-4xl mx-auto glass-card p-10 space-y-8">
                        <h2 className="text-2xl font-black dark:text-white">Business Verification</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Legal Entity Name</label>
                                <input type="text" placeholder="e.g. AetherPay Solutions Inc." className="w-full bg-slate-50 dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 rounded-2xl p-4 text-sm font-bold focus:border-indigo-500 outline-none" />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Registration Number</label>
                                <input type="text" placeholder="EIN / VAT Number" className="w-full bg-slate-50 dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 rounded-2xl p-4 text-sm font-bold focus:border-indigo-500 outline-none" />
                            </div>
                        </div>
                        <button onClick={() => setCurrentStep(2)} className="premium-gradient px-8 py-4 text-white rounded-2xl text-sm font-black shadow-xl flex items-center gap-2 hover:scale-105 active:scale-95 transition-all">
                            Proceed to Identity <ArrowRight className="h-4 w-4" />
                        </button>
                    </motion.div>
                )}

                {currentStep === 2 && (
                    <motion.div key="step2" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="max-w-4xl mx-auto space-y-8">
                        <div className="flex items-center justify-between mb-2">
                            <h2 className="text-2xl font-black dark:text-white">Document Repository</h2>
                            <div className="flex gap-2">
                                <span className="bg-emerald-500/10 text-emerald-500 text-[10px] font-black px-2 py-1 rounded uppercase tracking-tighter border border-emerald-500/20">AES-256</span>
                                <span className="bg-blue-500/10 text-blue-500 text-[10px] font-black px-2 py-1 rounded uppercase tracking-tighter border border-blue-500/20">ISO 27001</span>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <DocumentUploadCard
                                title="Passport / Gov ID"
                                description="Clear photo of the company representative's official document. High-resolution scan required."
                                onUpload={() => handleUpload("PASSPORT")}
                                isUploaded={status?.documents?.some((d: any) => d.type === "PASSPORT")}
                                loading={uploading}
                            />
                            <DocumentUploadCard
                                title="Proof of Address"
                                description="Recent utility bill or bank statement (within 3 months) showing business address."
                                onUpload={() => handleUpload("UTILITY_BILL")}
                                isUploaded={status?.documents?.some((d: any) => d.type === "UTILITY_BILL")}
                                loading={uploading}
                            />
                        </div>
                        <div className="flex flex-col md:flex-row justify-between items-center bg-indigo-500/5 p-8 rounded-[2rem] border border-indigo-500/10 gap-6">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-indigo-500/10 rounded-2xl">
                                    <Lock className="h-6 w-6 text-indigo-500" />
                                </div>
                                <div>
                                    <div className="text-sm font-black text-slate-800 dark:text-white">Sovereign Encryption</div>
                                    <div className="text-xs font-medium text-slate-500">All data is encrypted via Hardware Security Modules (HSM) before storage.</div>
                                </div>
                            </div>
                            {status?.documents?.length >= 2 && (
                                <button onClick={() => setCurrentStep(3)} className="premium-gradient px-10 py-4 text-white rounded-2xl text-sm font-black uppercase tracking-widest shadow-2xl shadow-indigo-500/20 hover:scale-105 active:scale-95 transition-all">
                                    Finalize Compliance
                                </button>
                            )}
                        </div>
                    </motion.div>
                )}

                {currentStep === 3 && (
                    <motion.div key="step3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-4xl mx-auto glass-card p-12 text-center space-y-8 border-emerald-500/20 bg-emerald-500/5">
                        <div className="h-24 w-24 rounded-full bg-emerald-500 flex items-center justify-center text-white mx-auto shadow-2xl shadow-emerald-500/20">
                            <ShieldCheck className="h-12 w-12" />
                        </div>
                        <h2 className="text-3xl font-black dark:text-white">Verify Once. Sovereign Flow Enabled.</h2>
                        <p className="text-slate-500 font-medium max-w-lg mx-auto leading-relaxed">
                            Your merchant identity has been verified by AetherPay. You can now link your credentials to any supported gateway without redundant KYC checks.
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
                            <ProviderStatus provider="Stripe" status="Verifed" />
                            <ProviderStatus provider="Adyen" status="Syncing" />
                            <ProviderStatus provider="EmerchantPay" status="Verified" />
                        </div>
                        <button onClick={() => window.location.href = "/dashboard/connections"} className="mt-8 px-10 py-5 premium-gradient text-white rounded-2xl text-sm font-black shadow-xl hover:scale-105 transition-all">
                            Manage Orchestration Mesh
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}

function DocumentUploadCard({ title, description, onUpload, isUploaded, loading }: any) {
    return (
        <div className={`glass-card p-8 border-2 transition-all group ${isUploaded ? "border-emerald-500/30 bg-emerald-500/5" : "border-slate-100 dark:border-slate-800 hover:border-indigo-500/30"}`}>
            <div className="flex items-center justify-between mb-6">
                <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${isUploaded ? "bg-emerald-500 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-400 group-hover:bg-indigo-500 group-hover:text-white"}`}>
                    {isUploaded ? <CheckCircle2 className="h-6 w-6" /> : <Upload className="h-6 w-6" />}
                </div>
                {isUploaded && <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Valid Document</span>}
            </div>
            <h3 className="text-lg font-black dark:text-white mb-2">{title}</h3>
            <p className="text-sm text-slate-500 font-medium leading-relaxed mb-6">{description}</p>
            <button
                disabled={isUploaded || loading}
                onClick={onUpload}
                className={`w-full py-4 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${isUploaded ? "bg-emerald-100/50 text-emerald-600 cursor-default" : "premium-gradient text-white shadow-lg active:scale-95 disabled:opacity-50"
                    }`}
            >
                {loading ? "SCANNING..." : isUploaded ? "UPLOADED" : "UPLOAD SOURCE"}
            </button>
        </div>
    );
}

function ProviderStatus({ provider, status }: any) {
    return (
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col items-center">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{provider}</span>
            <span className={`text-xs font-bold ${status === 'Verifed' ? 'text-emerald-500' : 'text-amber-500 animate-pulse'}`}>{status}</span>
        </div>
    );
}
