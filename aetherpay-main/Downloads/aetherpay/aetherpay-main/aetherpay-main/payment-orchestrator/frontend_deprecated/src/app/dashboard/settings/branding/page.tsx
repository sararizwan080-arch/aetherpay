"use client";

import React, { useState, useEffect } from "react";
import { useBranding } from "@/components/providers/branding-provider";
import { Save, Palette, Image as ImageIcon, Globe } from "lucide-react";

export default function BrandingSettingsPage() {
    const { brandName: currentName, primaryColor: currentPrimary, accentColor: currentAccent, logoUrl: currentLogo } = useBranding();

    const [brandName, setBrandName] = useState("");
    const [primaryColor, setPrimaryColor] = useState("#6366f1");
    const [accentColor, setAccentColor] = useState("#f59e0b");
    const [logoUrl, setLogoUrl] = useState("");
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");

    useEffect(() => {
        setBrandName(currentName);
        setPrimaryColor(currentPrimary);
        setAccentColor(currentAccent);
        setLogoUrl(currentLogo || "");
    }, [currentName, currentPrimary, currentAccent, currentLogo]);

    const handleSave = async () => {
        setSaving(true);
        setMessage("");
        try {
            const res = await fetch("/api/merchant/branding", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ brandName, primaryColor, accentColor, logoUrl })
            });

            if (res.ok) {
                setMessage("✅ Branding updated! Refresh to see full effect.");
                // Reload window to re-inject variables and refresh layout
                setTimeout(() => window.location.reload(), 1500);
            } else {
                setMessage("❌ Failed to update branding.");
            }
        } catch (err) {
            setMessage("❌ System error.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto py-8 px-4">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Identity Hub</h1>
            <p className="text-gray-500 mb-8">Customize your white-label environment and dashboard branding.</p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Configuration Panel */}
                <div className="md:col-span-2 space-y-6">
                    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                        <div className="flex items-center gap-2 mb-6">
                            <Palette className="h-5 w-5 text-indigo-500" />
                            <h2 className="text-lg font-semibold">Visual Identity</h2>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Brand Name</label>
                                <input
                                    type="text"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                                    value={brandName}
                                    onChange={(e) => setBrandName(e.target.value)}
                                    placeholder="e.g. Acme Payments"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Primary Color</label>
                                    <div className="flex gap-2">
                                        <input
                                            type="color"
                                            className="h-10 w-12 rounded border border-gray-300"
                                            value={primaryColor}
                                            onChange={(e) => setPrimaryColor(e.target.value)}
                                        />
                                        <input
                                            type="text"
                                            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                            value={primaryColor}
                                            onChange={(e) => setPrimaryColor(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Accent Color</label>
                                    <div className="flex gap-2">
                                        <input
                                            type="color"
                                            className="h-10 w-12 rounded border border-gray-300"
                                            value={accentColor}
                                            onChange={(e) => setAccentColor(e.target.value)}
                                        />
                                        <input
                                            type="text"
                                            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                            value={accentColor}
                                            onChange={(e) => setAccentColor(e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Logo URL (External)</label>
                                <div className="flex gap-2">
                                    <div className="flex-1 relative">
                                        <ImageIcon className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                        <input
                                            type="text"
                                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm"
                                            value={logoUrl}
                                            onChange={(e) => setLogoUrl(e.target.value)}
                                            placeholder="https://company.com/logo.png"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                        <div className="flex items-center gap-2 mb-6">
                            <Globe className="h-5 w-5 text-indigo-500" />
                            <h2 className="text-lg font-semibold">Custom Domain (Moonshot)</h2>
                        </div>
                        <p className="text-sm text-gray-500 mb-4">
                            Point your CNAME records to <code>ingress.aetherpay.io</code> to enable white-labeled dashboard access.
                        </p>
                        <input
                            type="text"
                            disabled
                            className="w-full px-4 py-2 border border-gray-200 bg-gray-50 rounded-lg text-gray-400 italic"
                            value="payments.yourcompany.com"
                        />
                        <p className="text-[11px] text-amber-600 mt-2">Enterprise Plan Required</p>
                    </div>

                    <div className="flex justify-end pt-4">
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className={`flex items-center gap-2 px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold shadow-lg hover:bg-indigo-700 transition-all ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            <Save className="h-5 w-5" />
                            {saving ? "Deploying..." : "Update Branding"}
                        </button>
                    </div>
                    {message && <p className="text-center text-sm font-medium mt-2">{message}</p>}
                </div>

                {/* Live Preview Card */}
                <div className="space-y-6">
                    <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest px-2">Live Preview</h3>
                    <div className="bg-gray-100 p-4 rounded-2xl border-4 border-white shadow-2xl relative overflow-hidden">
                        {/* Mock Dashboard Sidebar */}
                        <div className="bg-white rounded-lg shadow-sm p-4 space-y-4">
                            <div className="flex items-center gap-3 border-b pb-3">
                                {logoUrl ? (
                                    <img src={logoUrl} alt="Logo" className="h-6 w-6 object-contain" />
                                ) : (
                                    <div className="h-6 w-6 rounded bg-indigo-600 flex items-center justify-center text-[10px] text-white font-black">GP</div>
                                )}
                                <span className="font-bold text-gray-800 text-sm">{brandName || "AetherPay"}</span>
                            </div>
                            <div className="space-y-2">
                                <div className="h-2 w-full bg-indigo-50 rounded" style={{ backgroundColor: `${primaryColor}20` }}></div>
                                <div className="h-2 w-3/4 bg-gray-50 rounded"></div>
                            </div>
                            <div className="pt-4">
                                <button
                                    className="w-full py-2 rounded-lg text-[10px] text-white font-bold"
                                    style={{ backgroundColor: primaryColor }}
                                >
                                    New Payment
                                </button>
                            </div>
                        </div>

                        {/* Mock Chart Area */}
                        <div className="mt-4 bg-white rounded-lg shadow-sm p-4 h-32 flex items-end gap-1">
                            {[40, 70, 45, 90, 65, 80].map((h, i) => (
                                <div
                                    key={i}
                                    className="flex-1 rounded-t-sm"
                                    style={{ height: `${h}%`, backgroundColor: i === 3 ? accentColor : `${primaryColor}40` }}
                                ></div>
                            ))}
                        </div>

                        <div className="absolute top-2 right-2">
                            <div className="px-2 py-0.5 rounded-full text-[8px] font-black text-white uppercase animate-pulse" style={{ backgroundColor: accentColor }}>
                                Live
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
