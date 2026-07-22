"use client";

import { useState, useEffect } from "react";
import {
    CreditCard,
    TrendingUp,
    Shield,
    Zap,
    Check,
    AlertCircle,
    ArrowUpRight,
    Euro,
    Clock
} from "lucide-react";

interface BillingData {
    plan: string;
    memberSince: string;
    totalProcessed: number;
    totalFees: number;
    transactionCount: number;
    pricing: Record<string, string>;
}

export default function BillingPage() {
    const [data, setData] = useState<BillingData | null>(null);
    const [loading, setLoading] = useState(true);
    const [upgrading, setUpgrading] = useState<string | null>(null);
    const [message, setMessage] = useState({ text: "", type: "" });

    useEffect(() => {
        fetchBilling();
    }, []);

    const fetchBilling = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/billing");
            const json = await res.json();

            if (!res.ok) {
                setMessage({ text: json.error || "Failed to load billing data", type: "error" });
                return;
            }

            setData(json);
        } catch (err) {
            console.error("Fetch billing failed", err);
            setMessage({ text: "Connection error: Unable to reach billing service", type: "error" });
        } finally {
            setLoading(false);
        }
    };

    const handleUpgrade = async (plan: string) => {
        setUpgrading(plan);
        setMessage({ text: "", type: "" });
        try {
            const res = await fetch("/api/billing", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ plan })
            });
            if (res.ok) {
                setMessage({ text: `Successfully switched to ${plan} plan!`, type: "success" });
                fetchBilling();
            } else {
                const json = await res.json();
                setMessage({ text: json.error || "Upgrade failed", type: "error" });
            }
        } catch (err) {
            console.error("Upgrade failed", err);
            setMessage({ text: "Connection error during upgrade", type: "error" });
        } finally {
            setUpgrading(null);
        }
    };

    if (loading) return (
        <div className="flex flex-col items-center justify-center p-20 space-y-4">
            <div className="animate-spin h-10 w-10 border-4 border-indigo-600 border-t-transparent rounded-full"></div>
            <p className="text-gray-500 font-medium">Loading your billing info...</p>
        </div>
    );

    if (!data) return (
        <div className="p-10 text-center max-w-2xl mx-auto mt-10">
            <div className="bg-red-50 border border-red-100 rounded-2xl p-8 shadow-sm">
                <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                <h2 className="text-xl font-bold text-gray-900 mb-2">Billing Data Unavailable</h2>
                <p className="text-gray-600 mb-6">{message.text || "We couldn't load your billing information. This may be due to a server error or an outdated session."}</p>
                <button
                    onClick={() => window.location.reload()}
                    className="px-6 py-2 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-all shadow-md active:scale-95"
                >
                    Reload Page
                </button>
            </div>
        </div>
    );

    const plans = [
        {
            name: "STARTER",
            price: "Free",
            fee: "1% + €0.20",
            features: ["All PSP Integrations", "Standard Routing", "Basic Analytics", "5 Webhook Endpoints"],
            current: data.plan === "STARTER"
        },
        {
            name: "PRO",
            price: "€49/mo",
            fee: "0.5% + €0.15",
            features: ["Priority Support", "Advanced Smart Routing", "Full CSV Export", "Unlimited Webhooks", "Fraud Scoring"],
            current: data.plan === "PRO"
        },
        {
            name: "ENTERPRISE",
            price: "Custom",
            fee: "0.2% + €0.10",
            features: ["Dedicated Account Manager", "White-label Options", "SLA Guarantees", "Custom Routing Logic", "Direct API Access"],
            current: data.plan === "ENTERPRISE"
        }
    ];

    const totalProcessed = Number(data.totalProcessed || 0);
    const totalFees = Number(data.totalFees || 0);

    return (
        <div className="space-y-8">
            {message.text && (
                <div className={`p-4 rounded-xl flex items-center text-sm mb-4 animate-in fade-in slide-in-from-top-2 shadow-sm ${message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'}`}>
                    {message.type === 'success' ? <Check className="h-4 w-4 mr-2" /> : <AlertCircle className="h-4 w-4 mr-2" />}
                    {message.text}
                </div>
            )}

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Billing & Subscriptions</h1>
                    <p className="text-sm text-gray-500">Manage your AetherPay plan and monitor your processing costs.</p>
                </div>
                <div className="bg-white px-4 py-2 rounded-lg border border-indigo-100 flex items-center shadow-sm">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-widest mr-3">Current Plan</span>
                    <span className={`px-3 py-1 rounded-full text-sm font-bold ${data.plan === 'ENTERPRISE' ? 'bg-purple-100 text-purple-700' :
                        data.plan === 'PRO' ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-700'
                        }`}>
                        {data.plan}
                    </span>
                </div>
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                    <div className="bg-blue-50 w-10 h-10 rounded-xl flex items-center justify-center mb-4">
                        <TrendingUp className="h-5 w-5 text-blue-600" />
                    </div>
                    <p className="text-sm font-medium text-gray-500">Total Processed (Volume)</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">€{totalProcessed.toLocaleString()}</p>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                    <div className="bg-indigo-50 w-10 h-10 rounded-xl flex items-center justify-center mb-4">
                        <CreditCard className="h-5 w-5 text-indigo-600" />
                    </div>
                    <p className="text-sm font-medium text-gray-500">Platform Fees Paid</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">€{totalFees.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                    <div className="bg-gray-50 w-10 h-10 rounded-xl flex items-center justify-center mb-4">
                        <Clock className="h-5 w-5 text-gray-600" />
                    </div>
                    <p className="text-sm font-medium text-gray-500">Member Since</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">
                        {data.memberSince ? new Date(data.memberSince).toLocaleDateString() : "N/A"}
                    </p>
                </div>
            </div>

            {/* Plan Multiplier (Value Prop) */}
            <div className="bg-gradient-to-r from-indigo-600 to-blue-700 p-8 rounded-3xl text-white shadow-xl relative overflow-hidden">
                <div className="absolute right-0 top-0 opacity-10 transform translate-x-10 -translate-y-10">
                    <Zap size={200} />
                </div>
                <div className="relative z-10 max-w-xl">
                    <h2 className="text-2xl font-bold mb-2">Save up to 80% on Fees</h2>
                    <p className="text-indigo-100 mb-6">Upgrade to PRO or ENTERPRISE to unlock lower transaction fees and advanced routing capabilities.</p>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white/10 backdrop-blur-md p-3 rounded-xl border border-white/20">
                            <p className="text-xs uppercase tracking-wider text-indigo-200 font-bold mb-1">Starter Tier</p>
                            <p className="text-xl font-bold">1.0% + €0.20</p>
                        </div>
                        <div className="bg-white/20 backdrop-blur-md p-3 rounded-xl border border-white/30">
                            <p className="text-xs uppercase tracking-wider text-green-300 font-bold mb-1">Enterprise Tier</p>
                            <p className="text-xl font-bold">0.2% + €0.10</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Plan Comparison */}
            <h2 className="text-xl font-bold text-gray-900">Available Plans</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {plans.map((plan) => (
                    <div key={plan.name} className={`bg-white rounded-3xl border ${plan.current ? 'border-indigo-600 ring-4 ring-indigo-50' : 'border-gray-100'} p-8 shadow-sm flex flex-col`}>
                        <div className="flex justify-between items-start mb-6">
                            <div>
                                <h3 className="text-lg font-bold text-gray-900">{plan.name}</h3>
                                <p className="text-3xl font-black text-gray-900 mt-2">{plan.price}</p>
                            </div>
                            {plan.current && (
                                <span className="bg-indigo-600 text-white text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider">Current</span>
                            )}
                        </div>

                        <div className="mb-6 pb-6 border-b border-gray-50">
                            <p className="text-sm font-medium text-gray-500">Transaction Fee</p>
                            <p className="text-lg font-bold text-indigo-600">{plan.fee}</p>
                        </div>

                        <ul className="space-y-4 mb-8 flex-grow">
                            {plan.features.map((feature, i) => (
                                <li key={i} className="flex items-start text-sm text-gray-600">
                                    <Check className="h-4 w-4 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                                    {feature}
                                </li>
                            ))}
                        </ul>

                        <button
                            onClick={() => handleUpgrade(plan.name)}
                            disabled={plan.current || upgrading !== null}
                            className={`w-full py-3 px-6 rounded-2xl font-bold transition-all ${plan.current
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                : 'bg-gray-900 text-white hover:bg-gray-800 active:scale-95 shadow-lg'
                                }`}
                        >
                            {upgrading === plan.name ? (
                                <div className="flex items-center justify-center">
                                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                                    Updating...
                                </div>
                            ) : plan.current ? (
                                "Active Plan"
                            ) : (
                                "Select Plan"
                            )}
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}
