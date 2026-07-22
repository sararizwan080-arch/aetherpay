"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import CodeBlock from "../components/CodeBlock";

// ===========================
// ICONS
// ===========================

const SearchIcon = ({ className }: { className?: string }) => (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
);

const ChevronRightIcon = ({ className }: { className?: string }) => (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" />
    </svg>
);

const TerminalIcon = ({ className }: { className?: string }) => (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
);

// ===========================
// METHOD BADGE
// ===========================

const MethodBadge = ({ method }: { method: string }) => {
    const colors: Record<string, string> = {
        GET: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
        POST: "bg-blue-500/10 text-blue-400 border-blue-500/20",
        PUT: "bg-amber-500/10 text-amber-400 border-amber-500/20",
        DELETE: "bg-rose-500/10 text-rose-400 border-rose-500/20",
        PATCH: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    };
    return (
        <span className={`px-2 py-0.5 text-[10px] font-black rounded uppercase tracking-widest border ${colors[method] || colors.GET}`}>
            {method}
        </span>
    );
};

// ===========================
// API ENDPOINT COMPONENT
// ===========================

const APIEndpoint = ({
    method,
    path,
    description,
    request,
    response,
}: {
    method: string;
    path: string;
    description: string;
    request?: string;
    response: string;
}) => {
    const [expanded, setExpanded] = useState(false);

    return (
        <div className={`group rounded-2xl border transition-all duration-300 ${expanded ? "border-primary-500/30 bg-slate-900/40" : "border-white/5 bg-white/[0.02] hover:border-white/10"}`}>
            <button
                onClick={() => setExpanded(!expanded)}
                className="w-full flex items-center gap-6 p-6 text-left focus:outline-none"
            >
                <MethodBadge method={method} />
                <code className="text-sm font-mono text-white flex-1 font-bold tracking-tight">{path}</code>
                <div className={`transition-transform duration-300 ${expanded ? "rotate-90" : ""}`}>
                    <ChevronRightIcon className="w-5 h-5 text-slate-600 group-hover:text-slate-400" />
                </div>
            </button>
            {expanded && (
                <div className="px-6 pb-6 space-y-6 animate-fade-in">
                    <p className="text-sm text-slate-400 leading-relaxed font-medium">{description}</p>
                    <div className="grid lg:grid-cols-2 gap-6">
                        {request && (
                            <div>
                                <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-3 px-2">Request Parameters</div>
                                <CodeBlock code={request} language="json" />
                            </div>
                        )}
                        <div className={request ? "" : "lg:col-span-2"}>
                            <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-3 px-2">Response Sample</div>
                            <CodeBlock code={response} language="json" />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// ===========================
// NAVIGATION DATA
// ===========================

type NavigatorTab = "guides" | "api" | "sdks";

const guidesNav = [
    {
        category: "Getting Started",
        items: [
            { id: "welcome", title: "Introduction" },
            { id: "quickstart", title: "Quick Start" },
            { id: "authentication", title: "Authentication" },
            { id: "environments", title: "Environments" },
        ],
    },
    {
        category: "Core Concepts",
        items: [
            { id: "payments", title: "Payments" },
            { id: "orchestration", title: "Orchestration" },
            { id: "vault", title: "Vault & Tokenization" },
            { id: "webhooks", title: "Webhooks" },
        ],
    },
];

const apiNav = [
    {
        category: "Core API",
        items: [
            { id: "api-payments", title: "Payments Object" },
            { id: "api-refunds", title: "Refund Management" },
            { id: "api-vault", title: "Universal Vault" },
        ],
    },
];

const sdksNav = [
    {
        category: "Official Libraries",
        items: [
            { id: "sdk-web", title: "Web (React/Vue)" },
            { id: "sdk-node", title: "Node.js Server" },
            { id: "sdk-python", title: "Python Data" },
        ],
    },
];

// ===========================
// CONTENT COMPONENTS
// ===========================

const WelcomeContent = () => (
    <div className="section-fade-in">
        <div className="mb-16 p-12 rounded-[3rem] bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-transparent border border-white/10 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-96 h-96 bg-primary-500/20 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2 group-hover:bg-primary-500/30 transition-all duration-700" />
            <div className="badge badge-primary mb-8 px-4 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] bg-primary-500/20 text-primary-400 border-primary-500/30 shadow-glow-sm">Sovereign SDK v2.4</div>
            <h1 className="text-6xl md:text-8xl font-black text-white mb-8 tracking-tighter leading-[0.9] italic">
                Architecting <br />
                <span className="text-gradient-primary">Global Flow.</span>
            </h1>
            <p className="text-xl text-slate-400 leading-relaxed max-w-2xl font-medium">
                Integrate the world's most advanced payment orchestration engine.
                Deploy <span className="text-white font-bold">50+ PSPs</span> with a single, atomic integration.
                Built for the next era of high-velocity commerce.
            </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-16">
            {[
                { icon: <SearchIcon className="w-6 h-6" />, title: "Quick Start", id: "quickstart", desc: "Integrate in minutes" },
                { icon: <TerminalIcon className="w-6 h-6" />, title: "API Reference", id: "api-payments", desc: "Full schema spec" },
                { icon: <ChevronRightIcon className="w-6 h-6" />, title: "SDKs", id: "sdk-web", desc: "Client-side libraries" },
            ].map((item) => (
                <button
                    key={item.id}
                    className="p-8 rounded-[2rem] glass-card hover:bg-white/[0.05] border-white/5 hover:border-primary-500/30 transition-all text-left group"
                >
                    <div className="w-12 h-12 rounded-xl bg-slate-900 flex items-center justify-center text-primary-400 mb-6 group-hover:shadow-glow-sm transition-all">
                        {item.icon}
                    </div>
                    <div className="text-xl font-black text-white mb-2">{item.title}</div>
                    <div className="text-sm text-slate-500 font-medium">{item.desc}</div>
                </button>
            ))}
        </div>

        <div className="space-y-8">
            <div className="flex items-center justify-between px-4">
                <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <h2 className="text-2xl font-black text-white italic tracking-tight">Supreme Integration</h2>
                </div>
                <div className="flex gap-4">
                    <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest bg-white/5 px-2 py-1 rounded">Typescript</div>
                    <div className="text-[10px] font-black text-primary-500 uppercase tracking-widest bg-primary-500/10 px-2 py-1 rounded border border-primary-500/20">Production Ready</div>
                </div>
            </div>
            <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-primary-500/20 to-purple-500/20 rounded-[2rem] blur-xl opacity-0 group-hover:opacity-100 transition-all duration-700" />
                <CodeBlock
                    code={`// Initialize AetherPay Supreme SDK
import { AetherPay } from '@aetherpay/sdk';

const aether = new AetherPay({
  apiKey: process.env.AETHER_API_KEY,
  environment: 'production',
  region: 'EU-WEST-1'
});

// Execute AI-Optimized Payment Flow
const payment = await aether.route({
  amount: 2500, // In minor units (e.g. cents)
  currency: 'EUR',
  strategy: 'MAX_ACCEPTANCE', // AI selects best-performing PSP
  metadata: {
    cart_id: 'cart_9901',
    customer_tier: 'platinum'
  }
});`}
                    language="typescript"
                    filename="aether-flow.ts"
                />
            </div>
        </div>
    </div>
);

const QuickStartContent = () => (
    <div className="section-fade-in">
        <div className="mb-12 border-b border-white/5 pb-12">
            <h1 className="text-5xl font-black text-white mb-4 tracking-tighter">Quick Start.</h1>
            <p className="text-lg text-slate-400 font-medium">From zero to live transaction in four steps.</p>
        </div>

        <div className="space-y-16">
            <div className="flex gap-8 group/step">
                <div className="w-12 h-12 rounded-2xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center text-primary-400 font-black shrink-0 text-xl group-hover:scale-110 transition-transform">1</div>
                <div className="flex-1">
                    <h3 className="text-2xl font-black text-white mb-4">Keys & Environment</h3>
                    <p className="text-slate-400 mb-6 leading-relaxed font-medium">Retrieve your Sandbox keys from the <Link href="/auth/signup" className="text-primary-400 hover:text-primary-300">Aether Console</Link> and export them to your environment.</p>
                    <CodeBlock code="export AETHER_SECRET_KEY=sk_test_51...
export AETHER_PUBLIC_KEY=pk_test_a0..." language="bash" filename=".env" />
                </div>
            </div>

            <div className="flex gap-8 group/step">
                <div className="w-12 h-12 rounded-2xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center text-primary-400 font-black shrink-0 text-xl group-hover:scale-110 transition-transform">2</div>
                <div className="flex-1">
                    <h3 className="text-2xl font-black text-white mb-4">Core Installation</h3>
                    <p className="text-slate-400 mb-6 leading-relaxed font-medium">Install the unified orchestration library. This single package handles all 50+ provider integrations.</p>
                    <CodeBlock code="npm install @aetherpay/sdk" language="bash" />
                </div>
            </div>

            <div className="flex gap-8 group/step">
                <div className="w-12 h-12 rounded-2xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center text-primary-400 font-black shrink-0 text-xl group-hover:scale-110 transition-transform">3</div>
                <div className="flex-1">
                    <h3 className="text-2xl font-black text-white mb-4">The First Request</h3>
                    <p className="text-slate-400 mb-6 leading-relaxed font-medium">Initiate a payment. Aether will automatically select the best PSP based on your defaults.</p>
                    <CodeBlock
                        code={`const { id, status } = await aether.execute({
  amount: 4900,
  currency: 'USD',
  payment_method: 'pm_card_visa'
});

console.log('Flow Initialized:', id);`}
                        language="typescript"
                        filename="initiate.ts"
                    />
                </div>
            </div>
        </div>
    </div>
);

const PaymentsAPIContent = () => (
    <div className="section-fade-in">
        <div className="mb-12 border-b border-white/5 pb-12">
            <h1 className="text-5xl font-black text-white mb-4 tracking-tighter italic">Payments API.</h1>
            <p className="text-lg text-slate-400 font-medium">Atomic control over the orchestration lifecycle.</p>
        </div>

        <div className="bg-slate-900/50 border border-primary-500/20 rounded-2xl p-6 mb-12 flex items-center gap-6">
            <div className="p-3 bg-primary-500/10 rounded-xl">
                <TerminalIcon className="w-6 h-6 text-primary-400" />
            </div>
            <div>
                <div className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-1">Production Endpoint</div>
                <code className="text-white font-bold">https://api.aetherpay.co/v1</code>
            </div>
        </div>

        <div className="space-y-6">
            <APIEndpoint
                method="POST"
                path="/payments"
                description="Atomic orchestration of a payment flow. Includes AI-driven routing and 3DS challenge management."
                request={`{
  "amount": 2500,
  "currency": "USD",
  "routing": "lowest_cost",
  "risk_check": "aggressive",
  "metadata": { "merchant_ref": "TX_9901" }
}`}
                response={`{
  "id": "pay_v2_f8d2...",
  "status": "authorized",
  "psp_optimized": "checkout_com",
  "routing_latency_ms": 14,
  "created_at": "2024-05-15T12:00:00Z"
}`}
            />

            <APIEndpoint
                method="GET"
                path="/payments/:id"
                description="Retrieve real-time status of any transaction, regardless of which PSP executed it."
                response={`{
  "id": "pay_v2_f8d2...",
  "status": "captured",
  "lifecycle": [
    { "state": "risk_passed", "at": "12:00:01" },
    { "state": "routed", "at": "12:00:01" },
    { "state": "captured", "at": "12:00:04" }
  ]
}`}
            />
        </div>
    </div>
);

// ===========================
// MAIN COMPONENT
// ===========================

export default function DevelopersPage() {
    const [activeTab, setActiveTab] = useState<NavigatorTab>("guides");
    const [activePage, setActivePage] = useState("welcome");
    const [searchQuery, setSearchQuery] = useState("");

    const getCurrentNav = () => {
        if (activeTab === "guides") return guidesNav;
        if (activeTab === "api") return apiNav;
        return sdksNav;
    };

    const renderContent = () => {
        switch (activePage) {
            case "welcome": return <WelcomeContent />;
            case "quickstart": return <QuickStartContent />;
            case "api-payments": return <PaymentsAPIContent />;
            default: return <WelcomeContent />;
        }
    };

    return (
        <main className="min-h-screen bg-slate-950 font-outfit selection:bg-primary-500/30">
            {/* Header / Navbar */}
            <nav className="fixed top-0 w-full z-50 glass-navbar border-b border-white/5 h-20">
                <div className="max-w-[1920px] mx-auto px-8 h-full flex items-center justify-between">
                    <div className="flex items-center gap-12">
                        <Link href="/" className="flex items-center gap-3 group">
                            <img src="/aetherpay-logo.png" alt="AetherPay" className="w-12 h-12 drop-shadow-[0_0_12px_rgba(129,140,248,0.5)] group-hover:drop-shadow-[0_0_20px_rgba(129,140,248,0.7)] transition-all duration-300" />
                            <span className="text-xl font-black text-white tracking-tighter">
                                Aether<span className="text-slate-500">Docs</span>
                            </span>
                        </Link>

                        <div className="hidden lg:flex items-center gap-1 bg-white/5 p-1 rounded-2xl border border-white/5">
                            {(["guides", "api", "sdks"] as NavigatorTab[]).map((tab) => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all
                                        ${activeTab === tab ? "bg-primary-600 text-white shadow-glow-sm" : "text-slate-500 hover:text-white"}`}
                                >
                                    {tab === "api" ? "Reference" : tab}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex items-center gap-6">
                        <div className="hidden md:flex relative group">
                            <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-primary-400 transition-colors" />
                            <input
                                type="text"
                                placeholder="Search the platform..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-80 bg-slate-900/50 border border-white/5 rounded-2xl pl-12 pr-4 py-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-primary-500/30 transition-all font-medium"
                            />
                            <kbd className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-700 bg-slate-950 px-1.5 py-0.5 rounded border border-white/5">⌘K</kbd>
                        </div>
                        <Link href="/auth/signup" className="btn-secondary py-2.5 px-6 text-xs font-black uppercase tracking-widest border-white/10 hover:bg-white/5">Console</Link>
                    </div>
                </div>
            </nav>

            <div className="pt-20 flex min-h-screen">
                {/* Modern Sidebar */}
                <aside className="hidden lg:block w-80 border-r border-white/5 p-8 sticky top-20 h-[calc(100vh-5rem)] overflow-y-auto bg-slate-950/20 backdrop-blur-md">
                    <div className="space-y-10">
                        {getCurrentNav().map((group) => (
                            <div key={group.category}>
                                <div className="text-[10px] font-black text-slate-600 uppercase tracking-[0.25em] mb-6 px-4">
                                    {group.category}
                                </div>
                                <div className="space-y-1">
                                    {group.items.map((item) => (
                                        <button
                                            key={item.id}
                                            onClick={() => setActivePage(item.id)}
                                            className={`w-full text-left px-4 py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-between group
                                                ${activePage === item.id
                                                    ? "bg-primary-500/10 text-primary-400 shadow-inner border border-primary-500/20"
                                                    : "text-slate-500 hover:text-white hover:bg-white/[0.03]"}`}
                                        >
                                            {item.title}
                                            <ChevronRightIcon className={`w-3.5 h-3.5 transition-all ${activePage === item.id ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0"}`} />
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </aside>

                {/* Content Core */}
                <div className="flex-1 px-8 lg:px-20 py-16 overflow-hidden">
                    <div className="max-w-4xl">
                        {renderContent()}
                    </div>
                </div>
            </div>

            {/* Global Gradient Blobs */}
            <div className="fixed top-0 right-0 w-[500px] h-[500px] bg-primary-600/5 blur-[120px] rounded-full -z-10" />
            <div className="fixed bottom-0 left-0 w-[600px] h-[600px] bg-accent-500/5 blur-[100px] rounded-full -z-10" />
        </main>
    );
}
