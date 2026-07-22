"use client";

import React, { useState, useEffect } from "react";
import { Activity, Globe, Shield, RefreshCw, CheckCircle2, XCircle, Clock, ExternalLink } from "lucide-react";

interface WebhookLog {
    id: string;
    event: string;
    responseCode: number;
    success: boolean;
    createdAt: string;
}

export default function WebhooksPage() {
    const [settings, setSettings] = useState({ webhookUrl: "", webhookSecret: "" });
    const [logs, setLogs] = useState<WebhookLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState({ text: "", type: "" });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/webhooks");
            const data = await res.json();
            setSettings(data.settings || { webhookUrl: "", webhookSecret: "" });
            setLogs(data.logs || []);
        } catch (err) {
            console.error("Fetch webhooks failed", err);
        } finally {
            setLoading(false);
        }
    };

    const handleUpdate = async (regenerate: boolean = false) => {
        setSaving(true);
        setMessage({ text: "", type: "" });
        try {
            const res = await fetch("/api/webhooks", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    webhookUrl: settings.webhookUrl,
                    regenerateSecret: regenerate
                })
            });
            const data = await res.json();
            if (res.ok) {
                setSettings(data);
                setMessage({ text: regenerate ? "Secret regenerated successfully!" : "Settings saved successfully!", type: "success" });
            }
        } catch (err) {
            setMessage({ text: "Failed to update settings", type: "error" });
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="flex justify-center p-10"><div className="animate-spin h-8 w-8 border-b-2 border-indigo-600 rounded-full"></div></div>;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Webhooks</h1>
                <p className="text-sm text-gray-500">Receive real-time notifications when events happen in your account.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Configuration Card */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                        <div className="p-6 border-b border-gray-100 flex items-center bg-gray-50/50">
                            <Globe className="h-5 w-5 text-indigo-600 mr-2" />
                            <h2 className="text-lg font-semibold">Endpoint Configuration</h2>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Webhook URL</label>
                                <div className="flex gap-2">
                                    <input
                                        type="url"
                                        value={settings.webhookUrl || ""}
                                        onChange={e => setSettings({ ...settings, webhookUrl: e.target.value })}
                                        placeholder="https://your-api.com/webhooks"
                                        className="flex-1 border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                                    />
                                    <button
                                        onClick={() => handleUpdate()}
                                        disabled={saving}
                                        className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
                                    >
                                        {saving ? "Saving..." : "Save URL"}
                                    </button>
                                </div>
                                <p className="mt-2 text-xs text-gray-400">We'll send POST requests to this URL for all transaction events.</p>
                            </div>

                            <div className="pt-4 border-t border-gray-100">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Signing Secret</label>
                                <div className="flex gap-2">
                                    <div className="flex-1 bg-gray-50 border border-dashed border-gray-300 rounded-lg p-2 font-mono text-sm text-gray-600 truncate flex items-center">
                                        <Shield className="h-3 w-3 mr-2 text-gray-400" />
                                        {settings.webhookSecret || "No secret generated yet"}
                                    </div>
                                    <button
                                        onClick={() => handleUpdate(true)}
                                        disabled={saving}
                                        className="border border-gray-300 bg-white text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 flex items-center"
                                    >
                                        <RefreshCw className={`h-4 w-4 mr-2 ${saving ? 'animate-spin' : ''}`} />
                                        {settings.webhookSecret ? "Regenerate" : "Generate"}
                                    </button>
                                </div>
                                <p className="mt-2 text-xs text-gray-400">Use this secret to verify that webhooks are actually from AetherPay.</p>
                            </div>

                            {message.text && (
                                <div className={`p-3 rounded-lg flex items-center text-sm ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                                    {message.type === 'success' ? <CheckCircle2 className="h-4 w-4 mr-2" /> : <XCircle className="h-4 w-4 mr-2" />}
                                    {message.text}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Event Types Table (Simulation) */}
                    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                        <div className="p-6 border-b border-gray-100 bg-gray-50/50">
                            <h2 className="text-lg font-semibold text-gray-900">Available Events</h2>
                        </div>
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Event</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Status</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                <tr>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-indigo-600">payment.success</td>
                                    <td className="px-6 py-4 text-sm text-gray-500">Sent when a transaction is completed successfully.</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right"><span className="px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 rounded-full">Active</span></td>
                                </tr>
                                <tr>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-indigo-600">payment.failed</td>
                                    <td className="px-6 py-4 text-sm text-gray-500">Sent when a transaction fails or is blocked.</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right"><span className="px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 rounded-full">Active</span></td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Recent Logs Sidebar */}
                <div className="bg-white border border-gray-200 rounded-xl shadow-sm h-fit overflow-hidden">
                    <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                        <div className="flex items-center">
                            <Activity className="h-4 w-4 text-gray-400 mr-2" />
                            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500">Recent Deliveries</h2>
                        </div>
                        <button onClick={fetchData} className="text-indigo-600 hover:text-indigo-700"><RefreshCw className="h-3 w-3" /></button>
                    </div>
                    <div className="divide-y divide-gray-100">
                        {logs.length > 0 ? (
                            logs.map((log) => (
                                <div key={log.id} className="p-4 hover:bg-gray-50 transition-colors group">
                                    <div className="flex justify-between items-start mb-1">
                                        <p className="text-sm font-medium text-gray-900 truncate pr-2">{log.event}</p>
                                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${log.success ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                            {log.responseCode}
                                        </span>
                                    </div>
                                    <div className="flex items-center text-[11px] text-gray-400">
                                        <Clock className="h-3 w-3 mr-1" />
                                        {new Date(log.createdAt).toLocaleTimeString()}
                                        <ExternalLink className="h-3 w-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer" />
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="p-10 text-center">
                                <p className="text-sm text-gray-400 italic">No events logged yet</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
