"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
    Monitor,
    CreditCard,
    User,
    MapPin,
    DollarSign,
    Lock,
    History,
    Loader2
} from "lucide-react";

export default function VirtualTerminalPage() {
    const [amount, setAmount] = useState("");
    const [email, setEmail] = useState("");
    const [processing, setProcessing] = useState(false);

    const handleProcess = (e: React.FormEvent) => {
        e.preventDefault();

        if (!amount || parseFloat(amount) <= 0) {
            alert("Please enter a valid amount greater than 0.");
            return;
        }
        if (!email.includes("@")) {
            alert("Please enter a valid email address.");
            return;
        }

        setProcessing(true);
        // Mock processing delay
        setTimeout(() => {
            setProcessing(false);
            alert(`Transaction of $${amount} for ${email} processed successfully!`);
            setAmount("");
            setEmail("");
        }, 2000);
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
        >
            {/* Left: Terminal Form */}
            <div className="lg:col-span-2 space-y-6">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white sm:text-5xl">
                        Virtual Terminal
                    </h1>
                    <p className="mt-3 text-lg font-medium text-slate-500 dark:text-slate-400">
                        Process MOTO (Mail Order / Telephone Order) payments securely.
                    </p>
                </div>

                <div className="glass-card p-8 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-[2.5rem]">
                    <div className="flex items-center gap-3 mb-8 pb-8 border-b border-slate-100 dark:border-slate-800">
                        <div className="p-3 bg-indigo-500/10 rounded-xl">
                            <Monitor className="w-6 h-6 text-indigo-600" />
                        </div>
                        <div>
                            <h3 className="text-lg font-black text-slate-900 dark:text-white">New Transaction</h3>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">Enter payment details manually</p>
                        </div>
                    </div>

                    <form onSubmit={handleProcess} className="space-y-8">
                        {/* Amount */}
                        <div>
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4">Transaction Amount</label>
                            <div className="relative max-w-sm">
                                <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input
                                    type="number"
                                    placeholder="0.00"
                                    step="0.01"
                                    required
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-2xl font-black outline-none focus:ring-2 ring-indigo-500/20"
                                    disabled={processing}
                                />
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400 bg-white dark:bg-slate-800 px-2 py-1 rounded">
                                    USD
                                </div>
                            </div>
                        </div>

                        {/* Customer */}
                        <div>
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4">Customer Details</label>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="relative">
                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                    <input
                                        type="email"
                                        placeholder="Email Address"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-bold outline-none focus:ring-2 ring-indigo-500/20"
                                        disabled={processing}
                                    />
                                </div>
                                <div className="relative">
                                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                    <input type="text" placeholder="Billing Zip / Postal" className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-bold outline-none focus:ring-2 ring-indigo-500/20" disabled={processing} />
                                </div>
                            </div>
                        </div>

                        {/* Card */}
                        <div className="p-6 bg-slate-50 dark:bg-slate-900/50 rounded-3xl border border-slate-200 dark:border-slate-800 relative overflow-hidden group">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4 relative z-10">Card Information</label>

                            <div className="space-y-4 relative z-10">
                                <div className="relative">
                                    <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                    <input type="text" placeholder="Card Number" className="w-full pl-10 pr-4 py-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-mono font-bold outline-none focus:ring-2 ring-indigo-500/20" disabled={processing} />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <input type="text" placeholder="MM / YY" className="w-full px-4 py-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-mono font-bold outline-none focus:ring-2 ring-indigo-500/20 text-center" disabled={processing} />
                                    <div className="relative">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                        <input type="text" placeholder="CVC" className="w-full pl-10 pr-4 py-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-mono font-bold outline-none focus:ring-2 ring-indigo-500/20" disabled={processing} />
                                    </div>
                                </div>
                            </div>

                            <div className="absolute -top-12 -right-12 text-slate-200 dark:text-slate-800 opacity-50 pointer-events-none group-hover:scale-110 transition-transform">
                                <CreditCard className="w-64 h-64" />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className={`w-full py-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-lg font-black shadow-xl shadow-indigo-500/30 transition-all flex items-center justify-center gap-2 ${processing ? 'opacity-75 cursor-not-allowed' : ''}`}
                        >
                            {processing ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" /> Processing...
                                </>
                            ) : (
                                <>
                                    <Lock className="w-5 h-5" /> Process Payment
                                </>
                            )}
                        </button>
                    </form>
                </div>
            </div>

            {/* Right: Recent Activity */}
            <div className="col-span-1">
                <div className="glass-card p-6 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-[2.5rem] h-full">
                    <div className="flex items-center gap-2 mb-6">
                        <History className="w-5 h-5 text-slate-400" />
                        <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">Recent MOTO</h3>
                    </div>

                    <div className="space-y-4">
                        {[
                            { id: "#TRX-9921", amount: "$120.00", user: "john.d@example.com", status: "success" },
                            { id: "#TRX-9920", amount: "$55.00", user: "sarah.m@example.com", status: "success" },
                            { id: "#TRX-9919", amount: "$1,204.50", user: "corp_acct@test.com", status: "failed" },
                        ].map((tx, i) => (
                            <div key={i} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="text-[10px] font-black text-slate-400">{tx.id}</span>
                                    {tx.status === 'success' ? (
                                        <div className="w-2 h-2 rounded-full bg-emerald-500" />
                                    ) : (
                                        <div className="w-2 h-2 rounded-full bg-rose-500" />
                                    )}
                                </div>
                                <div className="font-black text-slate-900 dark:text-white">{tx.amount}</div>
                                <div className="text-xs font-bold text-slate-500 mt-1 truncate">{tx.user}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </motion.div>
    );
}
