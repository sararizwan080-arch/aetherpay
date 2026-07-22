"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, CreditCard, DollarSign, Mail, Globe, Lock, ShieldCheck } from "lucide-react";

interface NewPaymentModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function NewPaymentModal({ isOpen, onClose }: NewPaymentModalProps) {
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState("");
    const [step, setStep] = useState(1); // 1: Details, 2: Card

    const [formData, setFormData] = useState({
        amount: "100.00",
        currency: "USD",
        email: "customer@example.com",
        country: "US",
        // Sensitive Data (In production, this is hosted in an iFrame)
        cardNumber: "",
        expiry: "",
        cvc: ""
    });

    const handleCardInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        let val = e.target.value.replace(/\D/g, '');
        if (val.length > 16) val = val.slice(0, 16);
        setFormData({ ...formData, cardNumber: val });
    };

    const handleExpiryInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        let val = e.target.value.replace(/\D/g, '');
        if (val.length > 4) val = val.slice(0, 4);
        if (val.length >= 2) val = val.slice(0, 2) + '/' + val.slice(2);
        setFormData({ ...formData, expiry: val });
    };

    const luhnCheck = (val: string) => {
        let checksum = 0;
        let j = 1;
        for (let i = val.length - 1; i >= 0; i--) {
            let calc = 0;
            calc = Number(val.charAt(i)) * j;
            if (calc > 9) {
                checksum = checksum + 1;
                calc = calc - 10;
            }
            checksum = checksum + calc;
            j = (j == 1) ? 2 : 1;
        }
        return (checksum % 10) == 0;
    };

    const validateExpiry = (val: string) => {
        if (!val || val.length !== 5) return false;
        const [month, year] = val.split('/');
        if (!month || !year) return false;

        const m = parseInt(month, 10);
        const y = parseInt(year, 10);
        if (m < 1 || m > 12) return false;

        const now = new Date();
        const currentYear = parseInt(now.getFullYear().toString().slice(-2));
        const currentMonth = now.getMonth() + 1;

        if (y < currentYear) return false;
        if (y === currentYear && m < currentMonth) return false;
        return true;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (step === 1) {
            setStep(2);
            return;
        }

        setLoading(true);
        setError("");

        try {
            // 1. Client-Side Validation
            if (!luhnCheck(formData.cardNumber)) throw new Error("Invalid card number");
            if (!validateExpiry(formData.expiry)) throw new Error("Invalid or expired card");
            if (formData.cvc.length < 3 || formData.cvc.length > 4) throw new Error("Invalid CVC");

            // 2. REAL VAULT TOKENIZATION
            // Call our secure internal vault endpoint
            const [expMonth, expYear] = formData.expiry.split('/');
            const vaultRes = await fetch("/api/vault/tokenize", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-AetherPay-Key": "pk_live_demo" // In a real app, this comes from config
                },
                body: JSON.stringify({
                    number: formData.cardNumber,
                    expiry_month: parseInt(expMonth),
                    expiry_year: parseInt(expYear),
                    cvc: formData.cvc
                })
            });

            const vaultData = await vaultRes.json();
            if (!vaultData.token) throw new Error(vaultData.error || "Tokenization failed");

            // 3. Send Orchestration Request
            // Use the correct /process endpoint
            const res = await fetch("/api/payments/process", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    merchantId: "23f9b5a2-78ed-4f6b-93d6-ed5c56382157", // TODO: Dynamic
                    amount: parseFloat(formData.amount),
                    currency: formData.currency,
                    customerEmail: formData.email,
                    paymentMethod: "CARD",
                    // Send the SAFE token and masked data
                    token: vaultData.token,
                    cardData: {
                        last4: vaultData.last4,
                        brand: vaultData.brand,
                        bin: vaultData.bin
                    },
                    metadata: { country: formData.country },
                    orderId: `VT_${Date.now()}`
                })
            });

            // Handle HTML errors (404/500) that fetch doesn't throw on automatically
            if (!res.ok) {
                const text = await res.text();
                try {
                    const json = JSON.parse(text);
                    throw new Error(json.error || `Server Error: ${res.status}`);
                } catch (e) {
                    throw new Error(`Payment failed: ${res.status} ${res.statusText}`);
                }
            }

            const data = await res.json();
            if (!data.success && !data.transactionId) throw new Error(data.error || "Payment failed");

            setSuccess(true);
            setTimeout(() => {
                setSuccess(false);
                setStep(1);
                setFormData({ ...formData, cardNumber: "", expiry: "", cvc: "" });
                onClose();
            }, 2500);

        } catch (err: any) {
            console.error(err);
            setError(err.message || "Payment failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[100]"
                        onClick={onClose}
                    />
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.95, opacity: 0, y: 20 }}
                        className="fixed inset-0 flex items-center justify-center z-[110] pointer-events-none"
                    >
                        <div className="w-full max-w-[420px] bg-slate-900 border border-slate-700 shadow-2xl rounded-3xl overflow-hidden pointer-events-auto relative">

                            {/* Security Badge */}
                            <div className="absolute top-4 right-4 flex items-center gap-1.5 px-2 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                                <Lock className="w-3 h-3 text-emerald-400" />
                                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">256-Bit TLS</span>
                            </div>

                            {/* Header */}
                            <div className="p-8 pb-0">
                                <div className="h-12 w-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-600/20 mb-4">
                                    <CreditCard className="w-6 h-6" />
                                </div>
                                <h2 className="text-2xl font-black text-white">Virtual Terminal</h2>
                                <p className="text-slate-400 font-medium text-sm mt-1">
                                    {step === 1 ? "Enter transaction details" : "Process secure payment"}
                                </p>
                            </div>

                            {success ? (
                                <div className="p-10 flex flex-col items-center justify-center text-center">
                                    <motion.div
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        className="w-20 h-20 rounded-full bg-emerald-500 flex items-center justify-center text-white mb-6 shadow-xl shadow-emerald-500/30"
                                    >
                                        <ShieldCheck className="w-10 h-10" />
                                    </motion.div>
                                    <h3 className="text-2xl font-black text-white">Authorized</h3>
                                    <p className="text-slate-400 mt-2 text-sm font-medium">Transaction ID: <span className="text-white font-mono">TX_{Math.floor(Math.random() * 10000)}</span></p>
                                </div>
                            ) : (
                                <form onSubmit={handleSubmit} className="p-8 space-y-6">
                                    {step === 1 ? (
                                        <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="space-y-5">
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="space-y-2">
                                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Amount</label>
                                                    <div className="relative group">
                                                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-indigo-500 transition-colors" />
                                                        <input
                                                            type="number"
                                                            value={formData.amount}
                                                            onChange={e => setFormData({ ...formData, amount: e.target.value })}
                                                            className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-white font-mono font-bold focus:border-indigo-500 focus:bg-slate-800 outline-none transition-all"
                                                            placeholder="0.00"
                                                        />
                                                    </div>
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Currency</label>
                                                    <select
                                                        value={formData.currency}
                                                        onChange={e => setFormData({ ...formData, currency: e.target.value })}
                                                        className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-3 px-4 text-white font-bold focus:border-indigo-500 focus:bg-slate-800 outline-none appearance-none"
                                                    >
                                                        <option value="USD">USD ($)</option>
                                                        <option value="EUR">EUR (€)</option>
                                                        <option value="GBP">GBP (£)</option>
                                                    </select>
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Customer Email</label>
                                                <div className="relative group">
                                                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-indigo-500 transition-colors" />
                                                    <input
                                                        type="email"
                                                        value={formData.email}
                                                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                                                        className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-white font-medium focus:border-indigo-500 focus:bg-slate-800 outline-none transition-all"
                                                        placeholder="customer@email.com"
                                                    />
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Region (Routing)</label>
                                                <div className="relative group">
                                                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-indigo-500 transition-colors" />
                                                    <select
                                                        value={formData.country}
                                                        onChange={e => setFormData({ ...formData, country: e.target.value })}
                                                        className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-white font-medium focus:border-indigo-500 focus:bg-slate-800 outline-none appearance-none"
                                                    >
                                                        <option value="US">🇺🇸 United States (High-Speed)</option>
                                                        <option value="DE">🇩🇪 Germany (SEPA/Mollie)</option>
                                                        <option value="BR">🇧🇷 Brazil (dLocal/Pix)</option>
                                                    </select>
                                                </div>
                                            </div>
                                        </motion.div>
                                    ) : (
                                        <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="space-y-5">
                                            <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-xl flex items-center justify-between mb-2">
                                                <div>
                                                    <p className="text-xs text-indigo-300 font-bold uppercase tracking-wider">Total Charge</p>
                                                    <p className="text-2xl font-black text-white">{formData.currency === 'USD' ? '$' : '€'}{formData.amount}</p>
                                                </div>
                                                <button onClick={() => setStep(1)} className="text-xs font-bold text-slate-500 hover:text-white underline decoration-dashed">Change</button>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Card Details</label>
                                                <div className="relative group">
                                                    <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-indigo-500 transition-colors" />
                                                    <input
                                                        type="text"
                                                        value={formData.cardNumber}
                                                        onChange={handleCardInput}
                                                        className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-white font-mono font-bold focus:border-indigo-500 focus:bg-slate-800 outline-none transition-all placeholder:text-slate-600"
                                                        placeholder="0000 0000 0000 0000"
                                                        maxLength={16}
                                                    />
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="space-y-2">
                                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Expiry</label>
                                                    <input
                                                        type="text"
                                                        value={formData.expiry}
                                                        onChange={handleExpiryInput}
                                                        className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-3 px-4 text-center text-white font-mono font-bold focus:border-indigo-500 focus:bg-slate-800 outline-none transition-all placeholder:text-slate-600"
                                                        placeholder="MM/YY"
                                                        maxLength={5}
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">CVC</label>
                                                    <div className="relative">
                                                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-500" />
                                                        <input
                                                            type="password"
                                                            value={formData.cvc}
                                                            onChange={e => {
                                                                const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                                                                setFormData({ ...formData, cvc: val })
                                                            }}
                                                            className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-3 pl-8 pr-4 text-center text-white font-mono font-bold focus:border-indigo-500 focus:bg-slate-800 outline-none transition-all placeholder:text-slate-600"
                                                            placeholder="123"
                                                        />
                                                    </div>
                                                </div>
                                            </div>

                                            <p className="text-[10px] text-slate-500 text-center pt-2">
                                                Data is securely tokenized via AetherPay Vault v2 before transmission.
                                            </p>
                                        </motion.div>
                                    )}

                                    {error && (
                                        <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-400 font-bold shake">
                                            {error}
                                        </div>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full py-4 mt-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-black text-sm uppercase tracking-widest transition-all shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2"
                                    >
                                        {loading ? (
                                            <div className="flex items-center gap-2">
                                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                <span className="animate-pulse">Processing...</span>
                                            </div>
                                        ) : step === 1 ? (
                                            "Next: Secure Checkout"
                                        ) : (
                                            "Charge Card"
                                        )}
                                    </button>

                                    {step === 1 && (
                                        <button onClick={onClose} type="button" className="w-full py-2 text-xs font-bold text-slate-500 hover:text-white transition-colors">
                                            Cancel Transaction
                                        </button>
                                    )}
                                </form>
                            )}
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
