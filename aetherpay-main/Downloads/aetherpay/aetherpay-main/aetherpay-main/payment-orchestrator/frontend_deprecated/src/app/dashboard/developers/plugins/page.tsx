"use client";

import React from "react";
import { Download, ExternalLink, Box } from "lucide-react";

const PLUGINS = [
    {
        id: "shopify",
        name: "Shopify",
        version: "v2.4.0",
        downloads: "12k+",
        description: "Seamlessly integrate our payment orchestration into your Shopify store. Supports native checkout and hosted fields.",
        logo: "🛍️" // Placeholder
    },
    {
        id: "woocommerce",
        name: "WooCommerce",
        version: "v3.1.2",
        downloads: "45k+",
        description: "Official WordPress plugin. Complete support for subscriptions, refunds, and multi-currency payouts.",
        logo: "🛒"
    },
    {
        id: "magento",
        name: "Magento 2",
        version: "v1.8.5",
        downloads: "8k+",
        description: "Enterprise-grade integration for Adobe Commerce. Optimized for high-volume transaction processing.",
        logo: "🟠"
    },
    {
        id: "salesforce",
        name: "Salesforce Commerce Cloud",
        version: "v1.0.4",
        downloads: "2k+",
        description: "Connect your SFCC instance directly to our orchestration layer. Native cartridges available.",
        logo: "☁️"
    },
    {
        id: "wix",
        name: "Wix",
        version: "v1.2.0",
        downloads: "15k+",
        description: "Drag-and-drop payment integration for Wix websites. No coding required.",
        logo: "🌐"
    },
    {
        id: "bigcommerce",
        name: "BigCommerce",
        version: "v2.1.1",
        downloads: "5k+",
        description: "High-performance checkout integration for BigCommerce stores.",
        logo: "🅱️"
    }
];

export default function PluginsPage() {
    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white sm:text-5xl">
                        Ecommerce Plugins
                    </h1>
                    <p className="mt-3 text-lg font-medium text-slate-500 dark:text-slate-400 max-w-2xl">
                        Pre-built integrations for the world's most popular ecommerce platforms. Install in minutes.
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {PLUGINS.map((plugin) => (
                    <div key={plugin.id} className="glass-card p-8 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl rounded-[2.5rem] hover:-translate-y-1 transition-transform duration-300 flex flex-col">
                        <div className="flex justify-between items-start mb-6">
                            <div className="w-16 h-16 rounded-2xl bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-3xl shadow-inner border border-slate-100 dark:border-slate-800">
                                {plugin.logo}
                            </div>
                            <span className="px-3 py-1 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[10px] font-black uppercase tracking-wider rounded-full">
                                {plugin.version}
                            </span>
                        </div>

                        <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2">{plugin.name}</h3>
                        <p className="text-sm font-medium text-slate-500 leading-relaxed mb-8 flex-1">
                            {plugin.description}
                        </p>

                        <div className="flex items-center gap-4 mt-auto">
                            <button
                                onClick={() => alert(`Downloading ${plugin.name} integration package...`)}
                                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-black dark:bg-white text-white dark:text-black rounded-xl text-sm font-black hover:scale-105 active:scale-95 transition-all shadow-lg shadow-black/10"
                            >
                                <Download className="w-4 h-4" /> Download
                            </button>
                            <button className="p-3 text-slate-400 hover:text-indigo-600 bg-slate-50 dark:bg-slate-900 rounded-xl transition-colors">
                                <ExternalLink className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-xs font-bold text-slate-400">
                            <Box className="w-3.5 h-3.5" /> {plugin.downloads} installations
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
