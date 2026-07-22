"use client";

import React, { useState, useEffect } from "react";

interface ContactRequest {
    id: string;
    name: string;
    email: string;
    company: string | null;
    message: string;
    volume: string | null;
    status: string;
    notes: string | null;
    createdAt: string;
}

const statusColors: Record<string, string> = {
    NEW: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    CONTACTED: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    CONVERTED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    CLOSED: "bg-slate-500/10 text-slate-400 border-slate-500/20",
};

export default function DemoRequestsPage() {
    const [requests, setRequests] = useState<ContactRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedRequest, setSelectedRequest] = useState<ContactRequest | null>(null);

    useEffect(() => {
        fetchRequests();
    }, []);

    const fetchRequests = async () => {
        try {
            const res = await fetch("/api/admin/demo-requests");
            if (res.ok) {
                const data = await res.json();
                setRequests(data.requests || []);
            }
        } catch (error) {
            console.error("Failed to fetch demo requests:", error);
        } finally {
            setLoading(false);
        }
    };

    const updateStatus = async (id: string, status: string) => {
        try {
            await fetch(`/api/admin/demo-requests/${id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status })
            });
            fetchRequests();
        } catch (error) {
            console.error("Failed to update status:", error);
        }
    };

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-black text-white tracking-tight">Demo Requests</h1>
                    <p className="text-slate-500 mt-1">Manage incoming demo and contact requests</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                        <span className="text-sm font-bold text-blue-400">
                            {requests.filter(r => r.status === "NEW").length} New
                        </span>
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="glass-panel rounded-3xl border border-white/5 overflow-hidden">
                {requests.length === 0 ? (
                    <div className="p-12 text-center">
                        <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg className="w-8 h-8 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                            </svg>
                        </div>
                        <h3 className="text-lg font-bold text-white mb-1">No demo requests yet</h3>
                        <p className="text-slate-500 text-sm">Requests will appear here when visitors fill out the contact form.</p>
                    </div>
                ) : (
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-white/5">
                                <th className="text-left py-4 px-6 text-xs font-black text-slate-500 uppercase tracking-widest">Contact</th>
                                <th className="text-left py-4 px-6 text-xs font-black text-slate-500 uppercase tracking-widest">Company</th>
                                <th className="text-left py-4 px-6 text-xs font-black text-slate-500 uppercase tracking-widest">Volume</th>
                                <th className="text-left py-4 px-6 text-xs font-black text-slate-500 uppercase tracking-widest">Status</th>
                                <th className="text-left py-4 px-6 text-xs font-black text-slate-500 uppercase tracking-widest">Date</th>
                                <th className="text-right py-4 px-6 text-xs font-black text-slate-500 uppercase tracking-widest">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {requests.map((request) => (
                                <tr
                                    key={request.id}
                                    className="border-b border-white/5 hover:bg-white/[0.02] transition-colors cursor-pointer"
                                    onClick={() => setSelectedRequest(request)}
                                >
                                    <td className="py-4 px-6">
                                        <div className="font-bold text-white">{request.name}</div>
                                        <div className="text-sm text-slate-500">{request.email}</div>
                                    </td>
                                    <td className="py-4 px-6 text-slate-300">{request.company || "—"}</td>
                                    <td className="py-4 px-6 text-slate-300">{request.volume || "—"}</td>
                                    <td className="py-4 px-6">
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${statusColors[request.status] || statusColors.NEW}`}>
                                            {request.status}
                                        </span>
                                    </td>
                                    <td className="py-4 px-6 text-slate-500 text-sm">{formatDate(request.createdAt)}</td>
                                    <td className="py-4 px-6 text-right">
                                        <select
                                            className="bg-slate-900 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-primary-500/50"
                                            value={request.status}
                                            onChange={(e) => {
                                                e.stopPropagation();
                                                updateStatus(request.id, e.target.value);
                                            }}
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <option value="NEW">New</option>
                                            <option value="CONTACTED">Contacted</option>
                                            <option value="CONVERTED">Converted</option>
                                            <option value="CLOSED">Closed</option>
                                        </select>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Detail Modal */}
            {selectedRequest && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setSelectedRequest(null)}>
                    <div className="bg-slate-900 border border-white/10 rounded-3xl p-8 max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-start justify-between mb-6">
                            <div>
                                <h3 className="text-2xl font-black text-white">{selectedRequest.name}</h3>
                                <p className="text-slate-500">{selectedRequest.email}</p>
                            </div>
                            <button onClick={() => setSelectedRequest(null)} className="text-slate-500 hover:text-white">
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-slate-950 rounded-xl p-4">
                                    <div className="text-xs font-bold text-slate-500 uppercase mb-1">Company</div>
                                    <div className="text-white font-medium">{selectedRequest.company || "Not specified"}</div>
                                </div>
                                <div className="bg-slate-950 rounded-xl p-4">
                                    <div className="text-xs font-bold text-slate-500 uppercase mb-1">Monthly Volume</div>
                                    <div className="text-white font-medium">{selectedRequest.volume || "Not specified"}</div>
                                </div>
                            </div>

                            <div className="bg-slate-950 rounded-xl p-4">
                                <div className="text-xs font-bold text-slate-500 uppercase mb-2">Message</div>
                                <div className="text-slate-300 leading-relaxed whitespace-pre-wrap">{selectedRequest.message}</div>
                            </div>

                            <div className="flex justify-between items-center pt-4 border-t border-white/5">
                                <div className="text-sm text-slate-500">
                                    Submitted {formatDate(selectedRequest.createdAt)}
                                </div>
                                <a
                                    href={`mailto:${selectedRequest.email}?subject=AetherPay Demo Request`}
                                    className="px-6 py-2 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-500 transition-colors"
                                >
                                    Send Email
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
