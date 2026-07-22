"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Check, DollarSign, Globe, Settings, Smartphone, Sparkles, Link as LinkIcon, Loader2, CreditCard } from "lucide-react";
import Link from "next/link";

export default function CreatePaymentLinkPage() {
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({
        amount: "",
        currency: "USD",
        title: "",
        description: "",
        redirectUrl: "",
        requirePhone: false
    });

    const handleCreate = async () => {
        if (!formData.amount || !formData.title) {
            alert("Please fill in the required fields (Price and Title).");
            return;
        }

        setLoading(true);
        try {
            const res = await fetch("/api/payment-links", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    amount: parseFloat(formData.amount),
                    currency: formData.currency,
                    description: formData.title + (formData.description ? `\n${formData.description}` : ""),
                    redirectUrl: formData.redirectUrl
                }),
            });

            if (!res.ok) throw new Error("Failed to create link");

            router.push("/dashboard/payment-links");
        } catch (err) {
            console.error(err);
            alert("Error creating payment link. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-6xl mx-auto h-[calc(100vh-140px)] flex gap-8">

            {/* LEFT: Builder Tools */}
            <div className="w-full max-w-xl flex flex-col">
                <div className="mb-6">
                    <Link href="/dashboard/payment-links" className="text-sm font-bold text-slate-400 hover:text-indigo-500 mb-4 inline-flex items-center gap-1 transition-colors">
                        <ArrowLeft className="w-4 h-4" />
                        Back to Links
                    </Link>
                    <h1 className="text-3xl font-black text-slate-900 dark:text-white">
                        Create Payment Link
                    </h1>
                    <p className="text-slate-500 mt-1">
                        Customize your checkout experience.
                    </p>
                </div>

                <div className="flex-1 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-3xl p-6 md:p-8 backdrop-blur-xl shadow-xl flex flex-col gap-6 overflow-y-auto">
                    {/* Amount & Currency */}
                    <div className="space-y-3">
                        <label className="text-sm font-bold text-slate-700 dark:text-slate-300">Price</label>
                        <div className="flex gap-4">
                            <div className="relative flex-1">
                                <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input
                                    type="number"
                                    placeholder="0.00"
                                    className="w-full h-12 pl-12 pr-4 bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 rounded-xl font-bold text-lg outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
                                    value={formData.amount}
                                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                />
                            </div>
                            <select
                                className="h-12 px-4 bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 rounded-xl font-bold outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
                                value={formData.currency}
                                onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                            >
                                <option value="USD">USD</option>
                                <option value="EUR">EUR</option>
                                <option value="GBP">GBP</option>
                            </select>
                        </div>
                    </div>

                    {/* Product Info */}
                    <div className="space-y-3">
                        <label className="text-sm font-bold text-slate-700 dark:text-slate-300">Product / Service</label>
                        <input
                            type="text"
                            placeholder="e.g. Design Consultation"
                            className="w-full h-12 px-4 bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 rounded-xl font-medium outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        />
                        <textarea
                            placeholder="Optional description..."
                            className="w-full h-24 px-4 py-3 bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 rounded-xl font-medium resize-none outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        />
                    </div>

                    <div className="h-px bg-slate-200 dark:bg-white/10 my-2" />

                    {/* Options */}
                    <div className="space-y-4">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Advanced Options</span>

                        <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer transition-colors">
                            <input
                                type="checkbox"
                                className="w-5 h-5 rounded text-indigo-500 focus:ring-indigo-500 bg-slate-100 dark:bg-black/20 border-slate-300 dark:border-white/10"
                                checked={formData.requirePhone}
                                onChange={(e) => setFormData({ ...formData, requirePhone: e.target.checked })}
                            />
                            <div className="flex-1">
                                <div className="font-bold text-sm text-slate-700 dark:text-slate-200">Collect Phone Number</div>
                                <div className="text-xs text-slate-500">Require customers to provide a contact number.</div>
                            </div>
                        </label>

                        <div className="space-y-2">
                            <div className="flex items-center gap-2">
                                <Globe className="w-4 h-4 text-slate-400" />
                                <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Redirect URL</span>
                            </div>
                            <input
                                type="url"
                                placeholder="https://..."
                                className="w-full h-10 px-3 bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 rounded-lg text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
                                value={formData.redirectUrl}
                                onChange={(e) => setFormData({ ...formData, redirectUrl: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="flex-1" />

                    <button
                        onClick={handleCreate}
                        disabled={loading}
                        className="w-full h-14 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-lg shadow-xl shadow-indigo-500/30 flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:scale-100">
                        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <LinkIcon className="w-5 h-5" />}
                        <span>{loading ? "Creating..." : "Create Link"}</span>
                    </button>
                </div>
            </div>

            {/* RIGHT: Live Preview */}
            <div className="flex-1 hidden lg:flex flex-col items-center justify-center relative">
                <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/20 to-purple-500/20 rounded-3xl blur-3xl opacity-50" />

                <div className="relative w-full max-w-[420px] bg-white dark:bg-[#0A0A0A] rounded-[40px] shadow-2xl border-[8px] border-slate-900 overflow-hidden aspect-[9/19]">
                    {/* Notch */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-slate-900 rounded-b-2xl z-20" />

                    {/* Preview Content */}
                    <div className="h-full overflow-y-auto bg-zinc-50 dark:bg-black text-slate-900 dark:text-slate-100 p-6 pt-12 flex flex-col">

                        {/* Header */}
                        <div className="flex items-center gap-3 mb-8">
                            <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center font-black text-white text-xs">A</div>
                            <div className="font-bold">Aether</div>
                        </div>

                        {/* Product */}
                        <div className="mb-8">
                            <div className="text-slate-500 text-sm font-medium uppercase tracking-wide">Pay Aether Inc</div>
                            <div className="text-4xl font-black mt-2 tracking-tight">
                                {formData.currency === 'USD' ? '$' : '€'}
                                {formData.amount || '0.00'}
                            </div>
                            <div className="text-lg font-bold mt-4 text-slate-800 dark:text-slate-200">
                                {formData.title || 'Product Name'}
                            </div>
                            {formData.description && (
                                <div className="text-sm text-slate-500 mt-2 leading-relaxed">
                                    {formData.description}
                                </div>
                            )}
                        </div>

                        {/* Form Stub */}
                        <div className="space-y-4 flex-1">
                            <div className="h-12 w-full bg-slate-100 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10" />
                            <div className="h-12 w-full bg-slate-100 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 flex items-center px-4 gap-3 text-slate-400 text-xs font-bold uppercase tracking-wider">
                                <CreditCard className="w-4 h-4" />
                                <span>Card Information</span>
                            </div>
                            <div className="h-12 w-full bg-slate-100 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10" />
                        </div>

                        {/* Pay Button */}
                        <div className="mt-8">
                            <div className="w-full h-12 bg-black dark:bg-white text-white dark:text-black rounded-xl font-bold flex items-center justify-center">
                                Pay {formData.currency === 'USD' ? '$' : '€'}{formData.amount || '0.00'}
                            </div>
                            <div className="text-center mt-4 text-xs text-slate-400">
                                Powered by <span className="font-bold text-slate-600 dark:text-slate-300">Aether</span>
                            </div>
                        </div>

                    </div>
                </div>

                <div className="mt-8 flex items-center gap-2 text-slate-400 text-sm font-medium">
                    <Smartphone className="w-4 h-4" />
                    <span>Live Mobile Preview</span>
                </div>
            </div>
        </div>
    );
}
