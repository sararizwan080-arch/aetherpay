"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Layout,
    Palette,
    CreditCard,
    Smartphone,
    Eye,
    Code,
    ChevronRight,
    Settings,
    CheckCircle2,
    Lock,
    Globe,
    Zap,
    Paintbrush,
    Layers,
    ShoppingCart,
    Shield,
    X,
    Copy,
    Check,
    Package,
    Download
} from "lucide-react";
import { useBranding } from "@/components/providers/branding-provider";

// Plugins data
const plugins = [
    { id: "woocommerce", name: "WooCommerce", icon: "🛒", version: "2.1.0", downloads: "50K+" },
    { id: "shopify", name: "Shopify", icon: "🛍️", version: "3.0.1", downloads: "125K+" },
    { id: "magento", name: "Magento 2", icon: "🧡", version: "1.8.0", downloads: "28K+" },
    { id: "prestashop", name: "PrestaShop", icon: "🔷", version: "2.0.0", downloads: "15K+" },
    { id: "bigcommerce", name: "BigCommerce", icon: "🛒", version: "1.5.0", downloads: "10K+" },
];

export default function CheckoutPage() {
    const { primaryColor } = useBranding();
    const [accentColor, setAccentColor] = useState(primaryColor || "#6366f1");
    const [cardTheme, setCardTheme] = useState<"light" | "dark" | "glass">("light");
    const [activeModules, setActiveModules] = useState<string[]>(["cards", "apple-pay", "google-pay"]);
    const [showSnippetModal, setShowSnippetModal] = useState(false);
    const [copied, setCopied] = useState(false);
    const [activeTab, setActiveTab] = useState<"design" | "plugins">("design");

    const toggleModule = (id: string) => {
        setActiveModules(prev =>
            prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
        );
    };

    const getSnippetCode = () => `<!-- AETHER Checkout -->
<script src="https://js.aether.io/v1/checkout.js"></script>
<div id="aether-checkout"></div>
<script>
  AetherCheckout.init({
    publicKey: 'pk_live_...',
    theme: '${cardTheme}',
    accentColor: '${accentColor}',
    modules: ${JSON.stringify(activeModules)},
    onSuccess: (result) => {
      console.log('Payment successful:', result.paymentId);
    },
    onError: (error) => {
      console.error('Payment failed:', error);
    }
  });
</script>`;

    const copySnippet = () => {
        navigator.clipboard.writeText(getSnippetCode());
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    // Predefined color palette
    const colorPalette = [
        "#6366f1", // Indigo
        "#8b5cf6", // Violet
        "#ec4899", // Pink
        "#ef4444", // Red
        "#f97316", // Orange
        "#eab308", // Yellow
        "#22c55e", // Green
        "#14b8a6", // Teal
        "#06b6d4", // Cyan
        "#3b82f6", // Blue
    ];

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 min-h-[calc(100vh-160px)] pb-12">
            {/* Left: Configuration Panel */}
            <div className="lg:col-span-4 space-y-6">
                <div className="mb-8">
                    <h1 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white">Checkout</h1>
                    <p className="mt-2 text-sm font-medium text-slate-500">Configure your global checkout experience.</p>
                </div>

                {/* Tab Switcher */}
                <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-900 rounded-2xl">
                    <button
                        onClick={() => setActiveTab("design")}
                        className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${activeTab === "design" ? "bg-white dark:bg-slate-800 text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-900 dark:hover:text-white"}`}
                    >
                        <Paintbrush className="w-4 h-4" /> Design
                    </button>
                    <button
                        onClick={() => setActiveTab("plugins")}
                        className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${activeTab === "plugins" ? "bg-white dark:bg-slate-800 text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-900 dark:hover:text-white"}`}
                    >
                        <Package className="w-4 h-4" /> Plugins
                    </button>
                </div>

                <AnimatePresence mode="wait">
                    {activeTab === "design" ? (
                        <motion.div
                            key="design"
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 10 }}
                            className="space-y-6"
                        >
                            {/* Section: Design */}
                            <div className="glass-card p-8 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-[2.5rem]">
                                <div className="flex items-center gap-3 mb-8">
                                    <div className="p-2 bg-indigo-500/10 text-indigo-500 rounded-xl">
                                        <Paintbrush className="w-5 h-5" />
                                    </div>
                                    <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 dark:text-white">Design & Branding</h3>
                                </div>

                                <div className="space-y-8">
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4">Accent Color</label>

                                        {/* Color Palette */}
                                        <div className="flex flex-wrap gap-2 mb-4">
                                            {colorPalette.map((color) => (
                                                <button
                                                    key={color}
                                                    onClick={() => setAccentColor(color)}
                                                    className={`w-8 h-8 rounded-xl transition-all hover:scale-110 ${accentColor === color ? 'ring-2 ring-offset-2 ring-indigo-500' : ''}`}
                                                    style={{ backgroundColor: color }}
                                                />
                                            ))}
                                        </div>

                                        {/* Color Slider */}
                                        <div className="space-y-3">
                                            <input
                                                type="range"
                                                min="0"
                                                max="360"
                                                value={parseInt(accentColor.replace('#', ''), 16) % 360}
                                                onChange={(e) => {
                                                    const hue = parseInt(e.target.value);
                                                    setAccentColor(`hsl(${hue}, 70%, 55%)`);
                                                }}
                                                className="w-full h-3 rounded-full appearance-none cursor-pointer"
                                                style={{
                                                    background: 'linear-gradient(to right, hsl(0, 70%, 55%), hsl(60, 70%, 55%), hsl(120, 70%, 55%), hsl(180, 70%, 55%), hsl(240, 70%, 55%), hsl(300, 70%, 55%), hsl(360, 70%, 55%))'
                                                }}
                                            />
                                            <div className="flex items-center gap-3">
                                                <div
                                                    className="w-12 h-12 rounded-2xl shadow-inner border-2 border-slate-100 dark:border-slate-800"
                                                    style={{ backgroundColor: accentColor }}
                                                />
                                                <input
                                                    type="text"
                                                    value={accentColor}
                                                    onChange={(e) => setAccentColor(e.target.value)}
                                                    placeholder="#6366f1 or hsl(239, 84%, 67%)"
                                                    className="flex-1 px-4 py-3 bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-xs font-bold font-mono outline-none focus:ring-2 focus:ring-indigo-500"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4">UI Theme</label>
                                        <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 dark:bg-slate-900 rounded-2xl">
                                            {["light", "dark", "glass"].map(t => (
                                                <button
                                                    key={t}
                                                    onClick={() => setCardTheme(t as "light" | "dark" | "glass")}
                                                    className={`py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${cardTheme === t ? "bg-white dark:bg-slate-800 text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                                                        }`}
                                                >
                                                    {t}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Section: Modules */}
                            <div className="glass-card p-8 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-[2.5rem]">
                                <div className="flex items-center gap-3 mb-8">
                                    <div className="p-2 bg-emerald-500/10 text-emerald-500 rounded-xl">
                                        <Layers className="w-5 h-5" />
                                    </div>
                                    <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 dark:text-white">Active Modules</h3>
                                </div>

                                <div className="space-y-3">
                                    {[
                                        { id: "cards", name: "Card Payments", icon: CreditCard },
                                        { id: "apple-pay", name: "Apple Pay", icon: Smartphone },
                                        { id: "google-pay", name: "Google Pay", icon: Smartphone },
                                        { id: "surcharge", name: "Dynamic Surcharge", icon: Zap },
                                        { id: "protection", name: "Fraud Protection", icon: Shield },
                                    ].map(module => (
                                        <button
                                            key={module.id}
                                            onClick={() => toggleModule(module.id)}
                                            className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${activeModules.includes(module.id)
                                                ? "bg-indigo-50/30 dark:bg-indigo-500/5 border-indigo-600/20 text-indigo-600"
                                                : "bg-transparent border-slate-100 dark:border-slate-900 text-slate-500 grayscale opacity-60"
                                                }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <module.icon className="w-4 h-4" />
                                                <span className="text-xs font-black">{module.name}</span>
                                            </div>
                                            {activeModules.includes(module.id) && <CheckCircle2 className="w-4 h-4" />}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="plugins"
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            className="space-y-6"
                        >
                            {/* Plugins Section */}
                            <div className="glass-card p-8 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-[2.5rem]">
                                <div className="flex items-center gap-3 mb-8">
                                    <div className="p-2 bg-violet-500/10 text-violet-500 rounded-xl">
                                        <Package className="w-5 h-5" />
                                    </div>
                                    <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 dark:text-white">E-commerce Plugins</h3>
                                </div>

                                <div className="space-y-3">
                                    {plugins.map(plugin => (
                                        <div
                                            key={plugin.id}
                                            className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-950 shadow-sm flex items-center justify-center text-xl">
                                                    {plugin.icon}
                                                </div>
                                                <div>
                                                    <div className="font-bold text-slate-900 dark:text-white text-sm">{plugin.name}</div>
                                                    <div className="text-[10px] text-slate-500 font-medium">v{plugin.version} • {plugin.downloads} downloads</div>
                                                </div>
                                            </div>
                                            <a
                                                href={`/downloads/aether-${plugin.id}-plugin.zip`}
                                                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-colors"
                                            >
                                                <Download className="w-3 h-3" /> Download
                                            </a>
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-6 p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20">
                                    <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                                        <strong>Need help?</strong> Check our <a href="/docs/plugins" className="underline">integration guides</a> for step-by-step installation instructions.
                                    </p>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Right: Live Preview Panel */}
            <div className="lg:col-span-8 flex flex-col bg-slate-100 dark:bg-slate-900/50 rounded-[3rem] p-4 lg:p-12 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
                    <Globe className="w-96 h-96 text-slate-900" />
                </div>

                <div className="flex items-center justify-between mb-12 relative z-10">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200/50 dark:border-slate-800/50">
                            <Eye className="w-5 h-5 text-indigo-600" />
                        </div>
                        <div>
                            <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">Live Preview</h3>
                            <p className="text-[10px] font-bold text-slate-500 mt-1 uppercase tracking-widest">Global Drop-in UI</p>
                        </div>
                    </div>

                    <button
                        onClick={() => setShowSnippetModal(true)}
                        className="flex items-center gap-2 px-6 py-2.5 bg-black dark:bg-white text-white dark:text-black rounded-xl text-xs font-black hover:scale-105 transition-all shadow-xl"
                    >
                        <Code className="w-4 h-4" /> Get Snippet
                    </button>
                </div>

                {/* The Mock Checkout Component */}
                <div className="flex-1 flex items-center justify-center relative z-10">
                    <motion.div
                        initial={false}
                        animate={{
                            backgroundColor: cardTheme === 'dark' ? '#0f172a' : cardTheme === 'glass' ? 'rgba(255,255,255,0.7)' : '#ffffff',
                            backdropFilter: cardTheme === 'glass' ? 'blur(16px)' : 'none',
                        }}
                        className={`w-full max-w-md p-10 shadow-2xl rounded-[3rem] border border-white/20 relative overflow-hidden`}
                    >
                        <div className="flex justify-between items-center mb-10">
                            <img src="/aether-logo.png" alt="AETHER" className="w-10 h-10 object-contain" />
                            <div className="text-right">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total</p>
                                <p className={`text-2xl font-black ${cardTheme === 'dark' ? 'text-white' : 'text-slate-950'}`}>$1,240.00</p>
                            </div>
                        </div>

                        <div className="space-y-6">
                            {activeModules.includes("cards") && (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between px-1">
                                        <p className={`text-xs font-black uppercase tracking-widest ${cardTheme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Pay by card</p>
                                        <div className="flex gap-2">
                                            <div className="w-8 h-5 bg-slate-100 dark:bg-slate-800 rounded opacity-50" />
                                            <div className="w-8 h-5 bg-slate-100 dark:bg-slate-800 rounded opacity-50" />
                                        </div>
                                    </div>
                                    <div className="space-y-3">
                                        <div className={`p-5 ${cardTheme === 'dark' ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-100'} border-2 rounded-2xl flex items-center gap-4`}>
                                            <CreditCard className="w-5 h-5 text-slate-400" />
                                            <span className="text-sm font-bold text-slate-400">Card number</span>
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className={`p-5 ${cardTheme === 'dark' ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-100'} border-2 rounded-2xl flex items-center gap-4`}>
                                                <span className="text-sm font-bold text-slate-400">MM/YY</span>
                                            </div>
                                            <div className={`p-5 ${cardTheme === 'dark' ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-100'} border-2 rounded-2xl flex items-center gap-4`}>
                                                <Lock className="w-4 h-4 text-slate-400" />
                                                <span className="text-sm font-bold text-slate-400">CVC</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-3">
                                {activeModules.includes("apple-pay") && (
                                    <button className="w-full py-4 bg-black dark:bg-white text-white dark:text-black rounded-2xl flex items-center justify-center gap-2 group hover:scale-[1.02] transition-all">
                                        <Smartphone className="w-4 h-4" />
                                        <span className="text-sm font-black italic">Pay</span>
                                    </button>
                                )}
                                {activeModules.includes("google-pay") && (
                                    <button className="w-full py-4 bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-2xl flex items-center justify-center gap-3 hover:scale-[1.02] transition-all">
                                        <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center text-[10px] font-black text-white">G</div>
                                        <span className="text-sm font-black text-slate-900 dark:text-white">Pay</span>
                                    </button>
                                )}
                            </div>

                            {activeModules.includes("surcharge") && (
                                <div className={`p-4 rounded-2xl bg-amber-500/5 border border-amber-500/10 flex items-center gap-3`}>
                                    <Zap className="w-4 h-4 text-amber-500" />
                                    <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest">
                                        +$12.40 processing fee applied
                                    </p>
                                </div>
                            )}

                            <button
                                className="w-full py-5 rounded-2xl text-sm font-black text-white shadow-2xl shadow-indigo-600/30 hover:opacity-90 transition-all font-mono"
                                style={{ backgroundColor: accentColor }}
                            >
                                PAY NOW
                            </button>
                        </div>

                        <div className="mt-8 flex items-center justify-center gap-4 opacity-30">
                            <Shield className="w-3 h-3 text-slate-400" />
                            <p className="text-[8px] font-black uppercase tracking-[0.4em] text-slate-400">Secure by AETHER</p>
                        </div>
                    </motion.div>
                </div>

                {/* Footer Info */}
                <div className="mt-auto pt-12 flex justify-between items-end border-t border-slate-200/50 dark:border-slate-800/50">
                    <div className="flex items-center gap-8">
                        <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Responsiveness</p>
                            <div className="flex gap-2">
                                <Layout className="w-4 h-4 text-indigo-600" />
                                <div className="w-4 h-4 text-slate-400 border border-slate-300 rounded" />
                                <div className="w-2.5 h-4 text-slate-400 border border-slate-300 rounded" />
                            </div>
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Latency</p>
                            <p className="text-xs font-bold text-emerald-500">124ms (Avg)</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-xs font-bold text-slate-500">Deployment Status</p>
                        <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mt-1 flex items-center gap-1.5 justify-end">
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Ready for Production
                        </p>
                    </div>
                </div>
            </div>

            {/* Snippet Modal */}
            <AnimatePresence>
                {showSnippetModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                        onClick={() => setShowSnippetModal(false)}
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white dark:bg-slate-950 rounded-3xl p-8 max-w-2xl w-full shadow-2xl border border-slate-100 dark:border-slate-800"
                        >
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-2xl font-black text-slate-900 dark:text-white">Embed Code</h2>
                                <button
                                    onClick={() => setShowSnippetModal(false)}
                                    className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <p className="text-sm text-slate-500 mb-6">
                                Copy this code and paste it into your website to embed the AETHER checkout.
                            </p>

                            <div className="relative">
                                <pre className="bg-slate-900 text-slate-100 p-6 rounded-2xl overflow-x-auto text-xs font-mono leading-relaxed">
                                    <code>{getSnippetCode()}</code>
                                </pre>
                                <button
                                    onClick={copySnippet}
                                    className={`absolute top-4 right-4 flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${copied ? 'bg-emerald-500 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                                >
                                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                                    {copied ? 'Copied!' : 'Copy'}
                                </button>
                            </div>

                            <div className="mt-6 p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20">
                                <p className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
                                    <strong>Pro Tip:</strong> Replace <code className="bg-indigo-100 dark:bg-indigo-500/20 px-1 rounded">pk_live_...</code> with your actual public key from Settings → API Keys.
                                </p>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
