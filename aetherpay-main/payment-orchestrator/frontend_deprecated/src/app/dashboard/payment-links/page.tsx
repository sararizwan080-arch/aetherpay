"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useSession } from "next-auth/react";
import {
    Link as LinkIcon,
    Plus,
    Copy,
    MoreHorizontal,
    ExternalLink,
    Clock,
    DollarSign,
    CheckCircle2,
    Eye,
    QrCode,
    Loader2
} from "lucide-react";

interface PaymentLink {
    id: string;
    slug: string;
    description: string;
    amount: number;
    currency: string;
    active: boolean;
    createdAt: string;
}

export default function PaymentLinksPage() {
    const { data: session } = useSession();
    const [links, setLinks] = useState<PaymentLink[]>([]);
    const [loading, setLoading] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newLink, setNewLink] = useState({ description: "", amount: 0, currency: "EUR" });
    const [creating, setCreating] = useState(false);

    // Fetch payment links for this merchant
    useEffect(() => {
        const fetchLinks = async () => {
            try {
                const res = await fetch("/api/payment-links");
                if (res.ok) {
                    const data = await res.json();
                    setLinks(data.links || []);
                }
            } catch (error) {
                console.error("Failed to fetch payment links:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchLinks();
    }, []);

    const createLink = async () => {
        if (!newLink.description || newLink.amount <= 0) return;

        setCreating(true);
        try {
            const res = await fetch("/api/payment-links", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: newLink.description,  // API uses 'title' field
                    amount: newLink.amount,
                    currency: newLink.currency,
                }),
            });

            if (res.ok) {
                const data = await res.json();
                setLinks([data, ...links]);
                setShowCreateModal(false);
                setNewLink({ description: "", amount: 0, currency: "EUR" });
            }
        } catch (error) {
            console.error("Failed to create payment link:", error);
        } finally {
            setCreating(false);
        }
    };

    const copyToClipboard = (slug: string) => {
        const url = `${window.location.origin}/pay/${slug}`;
        navigator.clipboard.writeText(url);
    };

    const getBaseUrl = () => {
        if (typeof window !== "undefined") {
            return window.location.origin;
        }
        return process.env.NEXT_PUBLIC_APP_URL || "https://pay.aether.io";
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
        >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white sm:text-5xl">
                        Payment Links
                    </h1>
                    <p className="mt-3 text-lg font-medium text-slate-500 dark:text-slate-400 max-w-2xl">
                        Accept payments without a website. Create, share, and get paid with secure, hosted checkout pages.
                    </p>
                </div>

                <button
                    onClick={() => setShowCreateModal(true)}
                    className="flex items-center gap-2 px-6 py-3 bg-black dark:bg-white text-white dark:text-black rounded-xl text-sm font-black shadow-lg shadow-black/10 hover:scale-105 transition-all"
                >
                    <Plus className="w-4 h-4" /> Create Link
                </button>
            </div>

            {/* Create Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-white dark:bg-slate-950 rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 dark:border-slate-800"
                    >
                        <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-6">Create Payment Link</h2>

                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">Description</label>
                                <input
                                    type="text"
                                    value={newLink.description}
                                    onChange={(e) => setNewLink({ ...newLink, description: e.target.value })}
                                    placeholder="e.g., Premium Subscription"
                                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">Amount</label>
                                    <input
                                        type="number"
                                        value={newLink.amount || ""}
                                        onChange={(e) => setNewLink({ ...newLink, amount: parseFloat(e.target.value) || 0 })}
                                        placeholder="0.00"
                                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">Currency</label>
                                    <select
                                        value={newLink.currency}
                                        onChange={(e) => setNewLink({ ...newLink, currency: e.target.value })}
                                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500"
                                    >
                                        <option value="EUR">EUR</option>
                                        <option value="USD">USD</option>
                                        <option value="GBP">GBP</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-3 mt-8">
                            <button
                                onClick={() => setShowCreateModal(false)}
                                className="flex-1 py-3 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={createLink}
                                disabled={creating || !newLink.description || newLink.amount <= 0}
                                className="flex-1 py-3 rounded-xl text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                                Create
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}

            <div className="glass-card bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-[2.5rem] overflow-hidden">
                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                    </div>
                ) : links.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center mb-4">
                            <LinkIcon className="w-8 h-8 text-indigo-500" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">No payment links yet</h3>
                        <p className="text-sm text-slate-500 max-w-sm">Create your first payment link to start accepting payments without a website.</p>
                        <button
                            onClick={() => setShowCreateModal(true)}
                            className="mt-6 flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-colors"
                        >
                            <Plus className="w-4 h-4" /> Create Your First Link
                        </button>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                                    <th className="py-6 pl-8 text-[10px] font-black text-slate-400 uppercase tracking-widest">Title</th>
                                    <th className="py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Amount</th>
                                    <th className="py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                                    <th className="py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Created</th>
                                    <th className="py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Copy / View</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {links.map((row, i) => (
                                    <tr key={row.id || i} className="group hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                                        <td className="py-5 pl-8">
                                            <div className="font-bold text-slate-900 dark:text-white">{row.description}</div>
                                            <div className="text-xs text-slate-400 font-mono mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                                {`${getBaseUrl()}/pay/${row.slug}`}
                                            </div>
                                        </td>
                                        <td className="py-5">
                                            <div className="font-mono font-bold text-slate-700 dark:text-slate-300">
                                                {Number(row.amount).toLocaleString(undefined, { style: 'currency', currency: row.currency || 'USD' })}
                                            </div>
                                        </td>
                                        <td className="py-5">
                                            <StatusBadge status={row.active ? 'active' : 'expired'} />
                                        </td>
                                        <td className="py-5">
                                            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                                <Clock className="w-3 h-3" /> {new Date(row.createdAt).toLocaleDateString()}
                                            </div>
                                        </td>
                                        <td className="py-5">
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => copyToClipboard(row.slug)}
                                                    className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-lg transition-all"
                                                    title="Copy Link"
                                                >
                                                    <Copy className="w-4 h-4" />
                                                </button>
                                                <a
                                                    href={`/pay/${row.slug}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-lg transition-all"
                                                    title="Preview"
                                                >
                                                    <ExternalLink className="w-4 h-4" />
                                                </a>
                                                <button className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-lg transition-all" title="QR Code">
                                                    <QrCode className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </motion.div>
    );
}

function StatusBadge({ status }: { status: string }) {
    if (status === 'active') return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-black uppercase tracking-wider border border-emerald-500/20">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Active
        </span>
    );
    if (status === 'paid') return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[10px] font-black uppercase tracking-wider border border-indigo-500/20">
            <CheckCircle2 className="w-3 h-3" /> Paid
        </span>
    );
    return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-black uppercase tracking-wider border border-slate-200 dark:border-slate-700">
            Expired
        </span>
    );
}
