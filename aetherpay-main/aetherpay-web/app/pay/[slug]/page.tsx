"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Check, ShieldCheck, Lock, CreditCard, Apple, Smartphone } from "lucide-react";
import { useParams } from "next/navigation";

// Mock Data Fetcher (Replace with actual API call)
const getLinkDetails = async (slug: string) => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 800));

    // Mock Response
    return {
        id: "1",
        slug: slug,
        amount: 49.99,
        currency: "USD",
        title: "Growth Hacking Guide",
        description: "The ultimate guide to scaling your SaaS from 0 to $1M ARR. Includes video modules and templates.",
        merchant: {
            name: "AetherPay Inc",
            brandName: "Aether Acadmey",
            primaryColor: "#6366f1",
            logoUrl: null
        }
    };
};

export default function PublicCheckoutPage() {
    const params = useParams();
    const slug = params.slug as string;

    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<any>(null);
    const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'success'>('idle');

    useEffect(() => {
        if (slug) {
            getLinkDetails(slug).then(res => {
                setData(res);
                setLoading(false);
            });
        }
    }, [slug]);

    const handlePay = () => {
        setPaymentStatus('processing');
        setTimeout(() => setPaymentStatus('success'), 2000);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 dark:bg-[#050505] flex items-center justify-center">
                <div className="animate-spin w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
            </div>
        );
    }

    if (paymentStatus === 'success') {
        return (
            <div className="min-h-screen bg-slate-50 dark:bg-[#050505] flex items-center justify-center p-6">
                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-2xl text-center space-y-6"
                >
                    <div className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/30">
                        <Check className="w-10 h-10 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Payment Successful</h1>
                        <p className="text-slate-500 mt-2">Check your email for the receipt.</p>
                    </div>
                    <div className="p-4 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/10">
                        <div className="flex justify-between text-sm">
                            <span className="text-slate-500">Amount Paid</span>
                            <span className="font-bold text-slate-900 dark:text-white">
                                {data.currency === 'USD' ? '$' : '€'}{data.amount.toFixed(2)}
                            </span>
                        </div>
                        <div className="flex justify-between text-sm mt-2">
                            <span className="text-slate-500">Transaction ID</span>
                            <span className="font-mono text-slate-900 dark:text-white">txn_8s9d7f</span>
                        </div>
                    </div>
                </motion.div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-[#050505] flex md:items-center justify-center p-0 md:p-6 lg:p-12 font-sans">
            <div className="w-full max-w-5xl bg-white dark:bg-slate-900 md:rounded-[40px] shadow-2xl overflow-hidden flex flex-col md:flex-row min-h-[600px] border border-slate-200 dark:border-slate-800">

                {/* LEFT: Product Details */}
                <div className="flex-1 bg-slate-50/50 dark:bg-white/5 p-8 md:p-12 flex flex-col relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none" />

                    <div className="flex items-center gap-3 mb-8">
                        {data.merchant.logoUrl ? (
                            <img src={data.merchant.logoUrl} className="w-10 h-10 object-contain" />
                        ) : (
                            <div
                                className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-white shadow-lg"
                                style={{ backgroundColor: data.merchant.primaryColor }}
                            >
                                {data.merchant.brandName[0]}
                            </div>
                        )}
                        <span className="font-bold text-lg text-slate-900 dark:text-white tracking-tight">
                            {data.merchant.brandName}
                        </span>
                    </div>

                    <div className="flex-1">
                        <div className="text-slate-500 font-medium uppercase tracking-wider text-xs mb-2">Pay for</div>
                        <h1 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white leading-tight">
                            {data.title}
                        </h1>
                        <div className="text-4xl md:text-5xl font-black mt-6 text-slate-900 dark:text-white tracking-tighter">
                            {data.currency === 'USD' ? '$' : '€'}{data.amount.toFixed(2)}
                        </div>
                        <p className="text-slate-500 mt-6 leading-relaxed text-lg">
                            {data.description}
                        </p>
                    </div>

                    <div className="mt-8 pt-8 border-t border-slate-200 dark:border-white/10 flex items-center gap-3 text-slate-400 text-sm">
                        <ShieldCheck className="w-4 h-4 text-emerald-500" />
                        <span>Powered by <strong className="text-slate-600 dark:text-slate-300">Aether Secure Pay</strong></span>
                    </div>
                </div>

                {/* RIGHT: Payment Form */}
                <div className="flex-1 p-8 md:p-12 bg-white dark:bg-slate-900 flex flex-col justify-center relative">

                    {/* Apple Pay / Express */}
                    <button className="w-full h-14 bg-black text-white rounded-2xl flex items-center justify-center gap-2 font-bold hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-black/10">
                        <Apple className="w-5 h-5 mb-0.5" />
                        Pay
                    </button>

                    <div className="relative my-8 text-center">
                        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100 dark:border-white/10"></div></div>
                        <div className="relative z-10 bg-white dark:bg-slate-900 px-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Or pay with card</div>
                    </div>

                    {/* Card Form */}
                    <div className="space-y-4">
                        <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider pl-1">Email</label>
                            <input type="email" placeholder="you@example.com" className="w-full h-12 px-4 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all font-medium" />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider pl-1">Card Details</label>
                            <div className="w-full h-12 px-4 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center gap-3 text-slate-400">
                                <CreditCard className="w-5 h-5" />
                                <input type="text" placeholder="Card number" className="flex-1 bg-transparent outline-none text-slate-900 dark:text-white font-medium placeholder:text-slate-400" />
                                <div className="flex gap-2 text-sm font-bold">
                                    <input type="text" placeholder="MM/YY" className="w-16 bg-transparent outline-none text-right" />
                                    <input type="text" placeholder="CVC" className="w-12 bg-transparent outline-none text-right" />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider pl-1">Cardholder Name</label>
                            <input type="text" placeholder="John Doe" className="w-full h-12 px-4 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all font-medium" />
                        </div>
                    </div>

                    <button
                        onClick={handlePay}
                        disabled={paymentStatus === 'processing'}
                        className="w-full h-14 mt-8 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-lg shadow-xl shadow-indigo-500/30 flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                        {paymentStatus === 'processing' ? (
                            <div className="animate-spin w-5 h-5 border-2 border-white/30 border-t-white rounded-full" />
                        ) : (
                            <>
                                <Lock className="w-4 h-4" />
                                <span>Pay {data.currency === 'USD' ? '$' : '€'}{data.amount.toFixed(2)}</span>
                            </>
                        )}
                    </button>

                    <div className="mt-6 flex justify-center gap-4 opacity-50 grayscale hover:grayscale-0 transition-all duration-500">
                        <div className="h-6 w-10 bg-slate-200 rounded" />
                        <div className="h-6 w-10 bg-slate-200 rounded" />
                        <div className="h-6 w-10 bg-slate-200 rounded" />
                        <div className="h-6 w-10 bg-slate-200 rounded" />
                    </div>

                </div>
            </div>
        </div>
    );
}
