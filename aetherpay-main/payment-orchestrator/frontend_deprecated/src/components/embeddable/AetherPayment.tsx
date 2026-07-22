"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CreditCard, Smartphone, Lock, Check } from "lucide-react";

interface AetherPaymentProps {
    merchantId: string;
    amount: number;
    currency: string;
    onSuccess: (result: PaymentResult) => void;
    onError: (error: PaymentError) => void;
    theme?: "light" | "dark";
    locale?: string;
    showWallets?: boolean;
}

interface PaymentResult {
    transactionId: string;
    status: "succeeded" | "pending" | "requires_action";
    pspReference?: string;
}

interface PaymentError {
    code: string;
    message: string;
}

/**
 * AETHER Embeddable Payment Component
 * 
 * A drop-in React component for collecting card payments.
 * Similar to Stripe Elements but for multi-PSP orchestration.
 */
export function AetherPayment({
    merchantId,
    amount,
    currency,
    onSuccess,
    onError,
    theme = "dark",
    showWallets = true,
}: AetherPaymentProps) {
    const [cardNumber, setCardNumber] = useState("");
    const [expiry, setExpiry] = useState("");
    const [cvc, setCvc] = useState("");
    const [name, setName] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [cardType, setCardType] = useState<string | null>(null);

    // Format card number with spaces
    const formatCardNumber = (value: string) => {
        const cleaned = value.replace(/\D/g, "").slice(0, 16);
        const formatted = cleaned.replace(/(\d{4})/g, "$1 ").trim();
        setCardNumber(formatted);

        // Detect card type
        if (cleaned.startsWith("4")) setCardType("visa");
        else if (/^5[1-5]/.test(cleaned)) setCardType("mastercard");
        else if (/^3[47]/.test(cleaned)) setCardType("amex");
        else setCardType(null);
    };

    // Format expiry as MM/YY
    const formatExpiry = (value: string) => {
        const cleaned = value.replace(/\D/g, "").slice(0, 4);
        if (cleaned.length >= 2) {
            setExpiry(`${cleaned.slice(0, 2)}/${cleaned.slice(2)}`);
        } else {
            setExpiry(cleaned);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsProcessing(true);
        setError(null);

        try {
            const response = await fetch("/api/payments/process", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    merchantId,
                    amount,
                    currency,
                    paymentMethod: "CARD",
                    cardData: {
                        number: cardNumber.replace(/\s/g, ""),
                        expiryMonth: expiry.split("/")[0],
                        expiryYear: "20" + expiry.split("/")[1],
                        cvc,
                        cardholderName: name,
                    },
                }),
            });

            const result = await response.json();

            if (response.ok && result.success) {
                onSuccess({
                    transactionId: result.transactionId,
                    status: "succeeded",
                    pspReference: result.pspReference,
                });
            } else {
                throw new Error(result.error || "Payment failed");
            }
        } catch (err) {
            const message = (err as Error).message;
            setError(message);
            onError({ code: "payment_failed", message });
        } finally {
            setIsProcessing(false);
        }
    };

    const handleWalletPayment = async (wallet: "apple_pay" | "google_pay") => {
        // Trigger wallet payment flow
        // This would integrate with ApplePayService/GooglePayService
        console.log(`Processing ${wallet} payment`);
    };

    const isDark = theme === "dark";

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`w-full max-w-md mx-auto rounded-2xl p-6 shadow-2xl border ${isDark
                    ? "bg-slate-900 border-slate-800 text-white"
                    : "bg-white border-slate-200 text-slate-900"
                }`}
        >
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center">
                        <Lock className="w-4 h-4 text-white" />
                    </div>
                    <span className="font-bold text-sm uppercase tracking-wide">
                        Secure Payment
                    </span>
                </div>
                <div className="text-right">
                    <p className="text-2xl font-black">
                        {new Intl.NumberFormat("en-US", {
                            style: "currency",
                            currency,
                        }).format(amount)}
                    </p>
                </div>
            </div>

            {/* Wallet Buttons */}
            {showWallets && (
                <div className="grid grid-cols-2 gap-3 mb-6">
                    <button
                        onClick={() => handleWalletPayment("apple_pay")}
                        className={`flex items-center justify-center gap-2 py-3 rounded-xl border transition-all ${isDark
                                ? "border-slate-700 hover:bg-slate-800"
                                : "border-slate-200 hover:bg-slate-50"
                            }`}
                    >
                        <Smartphone className="w-5 h-5" />
                        <span className="font-semibold text-sm">Apple Pay</span>
                    </button>
                    <button
                        onClick={() => handleWalletPayment("google_pay")}
                        className={`flex items-center justify-center gap-2 py-3 rounded-xl border transition-all ${isDark
                                ? "border-slate-700 hover:bg-slate-800"
                                : "border-slate-200 hover:bg-slate-50"
                            }`}
                    >
                        <CreditCard className="w-5 h-5" />
                        <span className="font-semibold text-sm">Google Pay</span>
                    </button>
                </div>
            )}

            {/* Divider */}
            <div className="flex items-center gap-4 mb-6">
                <div className={`flex-1 h-px ${isDark ? "bg-slate-700" : "bg-slate-200"}`} />
                <span className={`text-xs font-medium ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                    or pay with card
                </span>
                <div className={`flex-1 h-px ${isDark ? "bg-slate-700" : "bg-slate-200"}`} />
            </div>

            {/* Card Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
                {/* Card Number */}
                <div className="relative">
                    <input
                        type="text"
                        placeholder="Card number"
                        value={cardNumber}
                        onChange={(e) => formatCardNumber(e.target.value)}
                        className={`w-full px-4 py-3 rounded-xl border text-base font-mono transition-all ${isDark
                                ? "bg-slate-800 border-slate-700 focus:border-indigo-500"
                                : "bg-slate-50 border-slate-200 focus:border-indigo-500"
                            } focus:outline-none focus:ring-2 focus:ring-indigo-500/20`}
                    />
                    {cardType && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                            <CardBrandIcon brand={cardType} />
                        </div>
                    )}
                </div>

                {/* Cardholder Name */}
                <input
                    type="text"
                    placeholder="Cardholder name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={`w-full px-4 py-3 rounded-xl border text-base transition-all ${isDark
                            ? "bg-slate-800 border-slate-700 focus:border-indigo-500"
                            : "bg-slate-50 border-slate-200 focus:border-indigo-500"
                        } focus:outline-none focus:ring-2 focus:ring-indigo-500/20`}
                />

                {/* Expiry & CVC */}
                <div className="grid grid-cols-2 gap-3">
                    <input
                        type="text"
                        placeholder="MM/YY"
                        value={expiry}
                        onChange={(e) => formatExpiry(e.target.value)}
                        className={`w-full px-4 py-3 rounded-xl border text-base font-mono transition-all ${isDark
                                ? "bg-slate-800 border-slate-700 focus:border-indigo-500"
                                : "bg-slate-50 border-slate-200 focus:border-indigo-500"
                            } focus:outline-none focus:ring-2 focus:ring-indigo-500/20`}
                    />
                    <input
                        type="text"
                        placeholder="CVC"
                        value={cvc}
                        onChange={(e) => setCvc(e.target.value.replace(/\D/g, "").slice(0, 4))}
                        className={`w-full px-4 py-3 rounded-xl border text-base font-mono transition-all ${isDark
                                ? "bg-slate-800 border-slate-700 focus:border-indigo-500"
                                : "bg-slate-50 border-slate-200 focus:border-indigo-500"
                            } focus:outline-none focus:ring-2 focus:ring-indigo-500/20`}
                    />
                </div>

                {/* Error Message */}
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-sm"
                    >
                        {error}
                    </motion.div>
                )}

                {/* Submit Button */}
                <button
                    type="submit"
                    disabled={isProcessing || !cardNumber || !expiry || !cvc}
                    className={`w-full py-4 rounded-xl font-bold text-base transition-all flex items-center justify-center gap-2 ${isProcessing || !cardNumber
                            ? "bg-slate-600 cursor-not-allowed"
                            : "bg-gradient-to-r from-indigo-600 to-violet-600 hover:scale-[1.02] active:scale-95"
                        } text-white shadow-lg shadow-indigo-500/25`}
                >
                    {isProcessing ? (
                        <>
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            Processing...
                        </>
                    ) : (
                        <>
                            <Lock className="w-4 h-4" />
                            Pay{" "}
                            {new Intl.NumberFormat("en-US", {
                                style: "currency",
                                currency,
                            }).format(amount)}
                        </>
                    )}
                </button>
            </form>

            {/* Security Badge */}
            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Lock className="w-3 h-3" />
                <span>Secured by AETHER • PCI-DSS Compliant</span>
            </div>
        </motion.div>
    );
}

function CardBrandIcon({ brand }: { brand: string }) {
    const getColor = () => {
        switch (brand) {
            case "visa":
                return "text-blue-500";
            case "mastercard":
                return "text-orange-500";
            case "amex":
                return "text-blue-600";
            default:
                return "text-slate-400";
        }
    };

    return (
        <div className={`text-xs font-bold uppercase ${getColor()}`}>
            {brand}
        </div>
    );
}

export default AetherPayment;
