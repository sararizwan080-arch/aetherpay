"use client";

import { useState, useEffect } from "react";
import {
    Key,
    Shield,
    Trash2,
    Copy,
    Check,
    AlertCircle,
    Terminal,
    Lock,
    ExternalLink,
    Activity,
    Code
} from "lucide-react";
import { useEnvironment } from "@/components/providers/environment-provider";
import SDKDocs from "@/components/SDKDocs";

interface ApiKey {
    id: string;
    name: string;
    prefix: string;
    createdAt: string;
    lastUsedAt: string | null;
}

export default function DevelopersPage() {
    const [keys, setKeys] = useState<ApiKey[]>([]);
    const [loading, setLoading] = useState(true);
    const [newKeyData, setNewKeyData] = useState<{ name: string, type: 'PK' | 'SK' }>({ name: '', type: 'SK' });
    const [generatedKey, setGeneratedKey] = useState<string | null>(null);
    const [message, setMessage] = useState({ text: "", type: "" });
    const [creating, setCreating] = useState(false);
    const { environment, isSandbox } = useEnvironment();

    useEffect(() => {
        fetchKeys();
    }, []);

    const fetchKeys = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/keys");
            const data = await res.json();
            if (res.ok) setKeys(data);
        } catch (err) {
            console.error("Failed to fetch keys", err);
        } finally {
            setLoading(false);
        }
    };

    const createKey = async (e: React.FormEvent) => {
        e.preventDefault();
        setCreating(true);
        setGeneratedKey(null);
        try {
            const res = await fetch("/api/keys", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...newKeyData, environment })
            });
            const data = await res.json();
            if (res.ok) {
                setGeneratedKey(data.rawKey);
                setNewKeyData({ name: '', type: 'SK' });
                fetchKeys();
                setMessage({ text: "Access Key Mesh expanded!", type: "success" });
            } else {
                setMessage({ text: data.error || "Failed to expand Access Mesh", type: "error" });
            }
        } catch (err) {
            setMessage({ text: "Sovereign Link failure", type: "error" });
        } finally {
            setCreating(false);
        }
    };

    const revokeKey = async (id: string) => {
        if (!confirm("Are you sure? This will permanentely revoke access for any system using this key.")) return;
        try {
            const res = await fetch(`/api/keys?id=${id}`, { method: "DELETE" });
            if (res.ok) {
                fetchKeys();
                setMessage({ text: "Access Node severed.", type: "success" });
            }
        } catch (err) {
            setMessage({ text: "Revocation error", type: "error" });
        }
    };

    return (
        <div className="max-w-5xl mx-auto space-y-8">
            <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Developers</h1>
                    <p className="text-sm text-gray-500 mt-2 max-w-2xl">
                        Provision secure identity nodes and manage your **Access Mesh**.
                        AetherPay keys are hashed using SHA-256 for Zero-Knowledge security.
                    </p>
                </div>
                <div className={`flex items-center space-x-2 px-3 py-1.5 rounded-full border ${isSandbox ? 'bg-amber-50 border-amber-100 text-amber-700' : 'bg-indigo-50 border-indigo-100 text-indigo-700'}`}>
                    <div className={`h-2 w-2 rounded-full animate-pulse ${isSandbox ? 'bg-amber-500' : 'bg-green-500'}`} />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Environment: {environment} Mesh</span>
                </div>
            </header>

            {message.text && (
                <div className={`p-4 rounded-xl flex items-center text-sm animate-in fade-in slide-in-from-top-2 border ${message.type === 'success' ? 'bg-green-50 text-green-700 border-green-100' : 'bg-red-50 text-red-700 border-red-100'}`}>
                    {message.type === 'success' ? <Check className="h-4 w-4 mr-2" /> : <AlertCircle className="h-4 w-4 mr-2" />}
                    {message.text}
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                    {/* API Keys Section */}
                    <section className="bg-white rounded-3xl border border-gray-100 shadow-xl shadow-indigo-500/5 overflow-hidden">
                        <div className="p-8 border-b border-gray-50 bg-gray-50/30">
                            <h2 className="text-xl font-bold text-gray-900 flex items-center">
                                <Lock className="h-5 w-5 mr-3 text-indigo-600" />
                                Access Control Mesh
                            </h2>
                        </div>

                        <div className="p-8 space-y-8">
                            {/* Create New Key Form */}
                            <form onSubmit={createKey} className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6 bg-indigo-50/40 rounded-3xl border border-indigo-100/50">
                                <div className="md:col-span-1">
                                    <label className="block text-[10px] font-bold text-indigo-700 uppercase tracking-widest mb-2">Display Name</label>
                                    <input
                                        required
                                        value={newKeyData.name}
                                        onChange={e => setNewKeyData({ ...newKeyData, name: e.target.value })}
                                        placeholder="Mobile App Production"
                                        className="w-full px-4 py-2.5 rounded-xl border border-indigo-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm bg-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-indigo-700 uppercase tracking-widest mb-2">Key Permissions</label>
                                    <select
                                        value={newKeyData.type}
                                        onChange={e => setNewKeyData({ ...newKeyData, type: e.target.value as any })}
                                        className="w-full px-4 py-2.5 rounded-xl border border-indigo-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm bg-white"
                                    >
                                        <option value="SK">Secret Key (Full Access)</option>
                                        <option value="PK">Publishable Key (Read-only)</option>
                                    </select>
                                </div>
                                <div className="flex items-end">
                                    <button
                                        disabled={creating}
                                        className="w-full bg-indigo-600 text-white font-bold py-2.5 rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50 active:scale-95"
                                    >
                                        {creating ? "Provisioning..." : "Provision Link"}
                                    </button>
                                </div>
                            </form>

                            {/* Reveal Key Alert */}
                            {generatedKey && (
                                <div className="p-8 bg-amber-50 border border-amber-200 rounded-3xl space-y-6 animate-in zoom-in-95 duration-500">
                                    <div className="flex items-start space-x-4 text-amber-900">
                                        <div className="bg-amber-100 p-2 rounded-lg">
                                            <AlertCircle className="h-6 w-6" />
                                        </div>
                                        <div>
                                            <p className="font-bold">Zero-Knowledge Reveal</p>
                                            <p className="text-xs mt-1 text-amber-700/80">This key is only visible once. We have permanently hashed it in our database for your security. If you lose it, you must revoke it and provision a new link.</p>
                                        </div>
                                    </div>
                                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                                        <code className="flex-1 p-4 bg-white border border-amber-300 rounded-2xl text-[13px] font-mono break-all select-all shadow-inner">
                                            {generatedKey}
                                        </code>
                                        <button
                                            onClick={() => {
                                                navigator.clipboard.writeText(generatedKey);
                                                setMessage({ text: "Identity token copied!", type: "success" });
                                            }}
                                            className="px-6 py-4 bg-amber-200 text-amber-900 rounded-2xl hover:bg-amber-300 transition-colors font-bold text-sm flex items-center justify-center space-x-2"
                                        >
                                            <Copy className="h-4 w-4" />
                                            <span>Copy Token</span>
                                        </button>
                                    </div>
                                    <button
                                        onClick={() => setGeneratedKey(null)}
                                        className="w-full py-3 text-xs font-bold text-amber-700 bg-white/50 hover:bg-white rounded-xl transition-all border border-amber-200"
                                    >
                                        I have securely archived this key
                                    </button>
                                </div>
                            )}

                            {/* Keys Table */}
                            <div className="overflow-hidden border border-gray-100 rounded-2xl">
                                <table className="w-full text-left text-sm">
                                    <thead>
                                        <tr className="text-[10px] font-extrabold text-gray-400 uppercase tracking-widest bg-gray-50/50">
                                            <th className="px-6 py-4">Node Name</th>
                                            <th className="px-6 py-4">Prefix</th>
                                            <th className="px-6 py-4">Health Check</th>
                                            <th className="px-6 py-4 text-right">Ops</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-50">
                                        {loading ? (
                                            <tr>
                                                <td colSpan={4} className="px-6 py-12 text-center text-gray-400 font-medium">Scanning mesh...</td>
                                            </tr>
                                        ) : keys.filter(k => (k as any).environment === environment).length === 0 ? (
                                            <tr>
                                                <td colSpan={4} className="px-6 py-12 text-center text-gray-400 font-medium">No active identity links found in {environment} mesh.</td>
                                            </tr>
                                        ) : keys.filter(k => (k as any).environment === environment).map(key => (
                                            <tr key={key.id} className="hover:bg-indigo-50/20 transition-colors group">
                                                <td className="px-6 py-5 font-bold text-gray-900">{key.name}</td>
                                                <td className="px-6 py-5">
                                                    <code className="text-[11px] bg-gray-100 px-3 py-1.5 rounded-lg text-gray-600 font-mono border border-gray-200/50">
                                                        {key.prefix}...
                                                    </code>
                                                </td>
                                                <td className="px-6 py-5">
                                                    <div className="flex flex-col">
                                                        <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Last Sync</span>
                                                        <span className="text-xs text-gray-600">{key.lastUsedAt ? new Date(key.lastUsedAt).toLocaleString() : "First sync pending"}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5 text-right">
                                                    <button
                                                        onClick={() => revokeKey(key.id)}
                                                        className="p-2.5 text-gray-300 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                                                        title="Sever Connection"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </section>

                    <SDKDocs />

                    {/* Technical Specification Section (Session 17) */}
                    <section className="bg-slate-900 rounded-[32px] p-8 border border-slate-800 shadow-2xl relative overflow-hidden group">
                        <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-4">
                                <div className="h-12 w-12 rounded-2xl bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                                    <Code className="h-6 w-6" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-white uppercase tracking-tight">Technical Specification</h2>
                                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">OpenAPI 3.0.0 • Sovereign Mesh v1</p>
                                </div>
                            </div>
                            <button className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-bold border border-white/5 transition-all">
                                Download JSON
                            </button>
                        </div>

                        <div className="space-y-4">
                            <ApiEndpoint
                                method="POST"
                                path="/payments"
                                description="Authorize a payment through the routing mesh."
                                response="200 OK"
                            />
                            <ApiEndpoint
                                method="GET"
                                path="/disputes"
                                description="Retrieve unified chargeback evidence."
                                response="200 OK"
                            />
                            <ApiEndpoint
                                method="POST"
                                path="/kyc/documents"
                                description="Submit identity proof to the sovereign vault."
                                response="201 Created"
                            />
                        </div>

                        <div className="mt-8 p-6 bg-black/40 rounded-3xl border border-white/5 font-mono text-[11px] text-indigo-300">
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-slate-500 uppercase font-black text-[9px]">Request Example</span>
                                <span className="text-indigo-500 font-bold">curl</span>
                            </div>
                            <pre className="overflow-x-auto whitespace-pre-wrap">
                                {`curl -X POST https://api.aetherpay.com/v1/payments \\
  -H "Authorization: Bearer sk_test_..." \\
  -d '{ "amount": 99.00, "currency": "USD", "token": "jwe_..." }'`}
                            </pre>
                        </div>
                    </section>
                </div>

                <div className="space-y-8">
                    {/* Documentation Card */}
                    <section className="bg-gray-900 rounded-[32px] p-8 text-white shadow-2xl relative overflow-hidden group">
                        <div className="absolute -right-10 -bottom-10 opacity-10 transform rotate-12 transition-transform group-hover:scale-110 duration-700">
                            <Terminal size={240} />
                        </div>
                        <div className="relative z-10">
                            <div className="bg-indigo-600 w-12 h-12 rounded-2xl flex items-center justify-center mb-6 shadow-xl shadow-indigo-600/30">
                                <Terminal className="h-6 w-6 text-white" />
                            </div>
                            <h2 className="text-2xl font-black mb-4 tracking-tight">Access Mesh<br />Standard v1</h2>
                            <p className="text-gray-400 text-sm leading-relaxed mb-8">
                                Use your **Sovereign Link** to process transactions via the global switching layer.
                            </p>

                            <div className="space-y-4">
                                <div className="bg-black/40 p-5 rounded-[24px] border border-white/5 backdrop-blur-sm">
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Authentication</span>
                                        <Copy className="h-3 w-3 text-gray-600 cursor-pointer hover:text-white" />
                                    </div>
                                    <code className="text-[11px] text-gray-300 font-mono block break-all">
                                        Authorization: Bearer [sk_node]
                                    </code>
                                </div>

                                <button className="group w-full flex items-center justify-between bg-white/5 hover:bg-white/10 active:scale-[0.98] p-4 rounded-3xl transition-all border border-white/5 text-sm font-bold shadow-xl mt-4">
                                    <div className="flex items-center space-x-3">
                                        <div className="bg-indigo-500/20 p-2 rounded-xl">
                                            <ExternalLink className="h-4 w-4 text-indigo-400" />
                                        </div>
                                        <span>Read Full Specs</span>
                                    </div>
                                    <div className="opacity-0 group-hover:opacity-100 transform translate-x-2 group-hover:translate-x-0 transition-all duration-300">
                                        <Shield className="h-4 w-4 text-indigo-500" />
                                    </div>
                                </button>
                            </div>
                        </div>
                    </section>

                    {/* Webhook Card Preview */}
                    <section className="bg-indigo-600 rounded-[32px] p-8 text-white shadow-xl relative overflow-hidden group">
                        <div className="absolute -right-6 -top-6 opacity-10 transform -rotate-12 group-hover:scale-110 transition-transform duration-700">
                            <Activity size={160} />
                        </div>
                        <div className="relative z-10">
                            <Activity className="h-8 w-8 text-indigo-200 mb-6" />
                            <h3 className="text-xl font-bold mb-2">Event Hooks</h3>
                            <p className="text-sm text-indigo-100 mb-6 leading-relaxed">Listen for transaction results in real-time across your infrastructure.</p>

                            <button className="group w-full flex items-center justify-between bg-white hover:bg-indigo-50 active:scale-[0.98] p-4 rounded-3xl transition-all text-indigo-600 font-bold text-sm shadow-2xl shadow-black/10">
                                <div className="flex items-center space-x-3">
                                    <div className="bg-indigo-100 p-2 rounded-xl">
                                        <Activity className="h-4 w-4 text-indigo-600" />
                                    </div>
                                    <span>Configure Endpoints</span>
                                </div>
                                <div className="transform group-hover:rotate-12 transition-transform">
                                    <Key className="h-4 w-4 text-indigo-400" />
                                </div>
                            </button>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}

function ApiEndpoint({ method, path, description, response }: any) {
    const methodColors: any = {
        POST: "text-emerald-400 bg-emerald-400/10",
        GET: "text-sky-400 bg-sky-400/10",
        DELETE: "text-rose-400 bg-rose-400/10"
    };

    return (
        <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5 hover:border-white/10 transition-all group">
            <div className="flex items-center gap-4">
                <span className={`text-[10px] font-black px-2 py-1 rounded-lg ${methodColors[method] || "text-slate-400 bg-slate-400/10"}`}>
                    {method}
                </span>
                <div>
                    <p className="text-xs font-bold text-white font-mono">{path}</p>
                    <p className="text-[10px] text-slate-500 font-medium">{description}</p>
                </div>
            </div>
            <span className="text-[10px] font-bold text-slate-500 group-hover:text-indigo-400 transition-colors uppercase tracking-tighter">
                {response}
            </span>
        </div>
    );
}
