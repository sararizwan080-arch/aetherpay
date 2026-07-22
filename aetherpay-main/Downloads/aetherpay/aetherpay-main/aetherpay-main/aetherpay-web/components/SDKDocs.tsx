"use client";

import React, { useState } from "react";
import {
    Code,
    Copy,
    Check,
    Terminal,
    Layers,
    Package,
    ChevronRight,
    ExternalLink
} from "lucide-react";

interface Snippet {
    name: string;
    lang: string;
    code: string;
}

const SNIPPETS: Record<string, Snippet[]> = {
    "Web SDK": [
        {
            name: "Vanilla JS",
            lang: "html",
            code: `<script src="https://cdn.aetherpay.com/sdk/v1.js"></script>
<div id="aetherpay-checkout"></div>

<script>
  const checkout = AetherPay.init({
    publicKey: "pk_live_...",
    amount: 50.00,
    currency: "EUR"
  });
  checkout.mount("#aetherpay-checkout");
</script>`
        },
        {
            name: "React",
            lang: "tsx",
            code: `import { PaymentSheet } from "@aetherpay/react";

export function Checkout() {
  return (
    <PaymentSheet
      config={{
        publicKey: "pk_live_...",
        amount: 50.00,
        currency: "EUR"
      }}
      onSuccess={(tx) => console.log("Paid!", tx)}
    />
  );
}`
        }
    ],
    "Server-Side": [
        {
            name: "Node.js / cURL",
            lang: "bash",
            code: `curl -X POST https://api.aetherpay.com/v1/payments \\
  -H "Authorization: Bearer sk_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "amount": 50.00,
    "currency": "EUR",
    "customerEmail": "customer@example.com"
  }'`
        },
        {
            name: "Python",
            lang: "python",
            code: `import aetherpay

aetherpay.api_key = "sk_live_..."

payment = aetherpay.Payment.create(
    amount=50.00,
    currency="EUR",
    customer_email="customer@example.com"
)`
        }
    ]
};

export default function SDKDocs() {
    const [activeTab, setActiveTab] = useState("Web SDK");
    const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

    const handleCopy = (code: string, index: number) => {
        navigator.clipboard.writeText(code);
        setCopiedIndex(index);
        setTimeout(() => setCopiedIndex(null), 2000);
    };

    return (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-xl overflow-hidden mt-8">
            <div className="p-8 border-b border-gray-50 flex items-center justify-between bg-gray-50/30 text-black">
                <div className="flex items-center gap-3">
                    <div className="bg-indigo-600 p-2 rounded-xl">
                        <Terminal className="h-5 w-5 text-white" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">Interactive SDK Docs</h2>
                        <p className="text-xs text-gray-500">Drop AetherPay into any tech stack in seconds.</p>
                    </div>
                </div>
                <div className="flex bg-gray-100 p-1 rounded-xl">
                    {Object.keys(SNIPPETS).map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === tab
                                ? "bg-white text-indigo-600 shadow-sm"
                                : "text-gray-500 hover:text-gray-700"
                                }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>
            </div>

            <div className="p-8 text-black">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {SNIPPETS[activeTab].map((snippet, idx) => (
                        <div key={snippet.name} className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Code className="h-4 w-4 text-indigo-500" />
                                    <span className="text-sm font-bold text-gray-700">{snippet.name}</span>
                                </div>
                                <button
                                    onClick={() => handleCopy(snippet.code, idx)}
                                    className="text-gray-400 hover:text-indigo-600 transition-colors"
                                >
                                    {copiedIndex === idx ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                                </button>
                            </div>
                            <div className="relative group">
                                <pre className="bg-gray-900 text-gray-300 p-5 rounded-2xl text-[11px] font-mono overflow-x-auto shadow-inner leading-relaxed">
                                    {snippet.code}
                                </pre>
                                <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <span className="bg-white/10 text-white/50 text-[10px] px-2 py-1 rounded-lg backdrop-blur-md">
                                        {snippet.lang}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="mt-8 pt-8 border-t border-gray-50 flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2 text-xs font-medium text-gray-400">
                            <Package className="h-4 w-4" />
                            <span>v1.4.2-stable</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs font-medium text-gray-400">
                            <Layers className="h-4 w-4" />
                            <span>Sovereign Switching Active</span>
                        </div>
                    </div>
                    <button className="flex items-center gap-2 bg-indigo-50 text-indigo-600 px-5 py-2.5 rounded-2xl text-xs font-black hover:bg-indigo-100 transition-colors group">
                        Full API Documentation
                        <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </button>
                </div>
            </div>
        </div>
    );
}
