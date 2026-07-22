"use client";

import { useState, useEffect } from "react";
import {
    User,
    Globe,
    Briefcase,
    Mail,
    Building2,
    Save,
    Check,
    Palette,
    Paintbrush
} from "lucide-react";
import { useBranding } from "@/components/providers/branding-provider";

export default function SettingsPage() {
    const { primaryColor, setPrimaryColor } = useBranding();
    const [merchant, setMerchant] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [accentColor, setAccentColor] = useState(primaryColor || "#6366f1");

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

    useEffect(() => {
        const fetchMerchant = async () => {
            try {
                const res = await fetch("/api/merchant/profile");
                if (res.ok) {
                    const data = await res.json();
                    setMerchant(data);
                } else {
                    const errData = await res.json().catch(() => ({}));
                    const msg = errData.details ? `${errData.error}: ${errData.details}` : (errData.error || "Failed to load profile");
                    setMessage(msg);
                }
            } catch (err) {
                console.error(err);
                setMessage("Error connecting to server");
            } finally {
                setLoading(false);
            }
        };
        fetchMerchant();
    }, []);

    const handleSave = async () => {
        setSaving(true);
        setMessage("");
        try {
            const res = await fetch("/api/merchant/profile", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    industry: merchant.industry,
                    country: merchant.country,
                    accentColor: accentColor
                })
            });
            if (res.ok) {
                setMessage("Profile updated successfully!");
                setPrimaryColor?.(accentColor);
                setTimeout(() => setMessage(""), 3000);
            } else {
                setMessage("Failed to update profile.");
            }
        } catch (err) {
            setMessage("Error saving settings.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-gray-500">Loading profile...</div>;
    if (!merchant) return (
        <div className="p-8 text-center">
            <div className="text-red-500 mb-2">Failed to load profile</div>
            <p className="text-gray-500 text-sm">{message}</p>
        </div>
    );

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <header className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Merchant Settings</h1>
                    <p className="text-sm text-gray-500 mt-1">Configure your business profile and global preferences.</p>
                </div>
                <a
                    href="/dashboard/integrations"
                    className="bg-black text-white px-4 py-2 rounded-lg text-sm font-bold shadow-lg hover:bg-gray-800 transition-all flex items-center gap-2"
                >
                    <Globe className="w-4 h-4" />
                    Connect Integrations
                </a>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Profile Form */}
                <div className="md:col-span-2 space-y-6">
                    <section className="bg-white dark:bg-slate-950 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden p-6 space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Merchant Name</label>
                                <div className="relative">
                                    <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                    <input
                                        readOnly
                                        disabled
                                        value={merchant.name}
                                        className="w-full pl-10 pr-3 py-2 rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900 text-gray-400 text-sm focus:outline-none"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Support Email</label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                    <input
                                        readOnly
                                        disabled
                                        value={merchant.email}
                                        className="w-full pl-10 pr-3 py-2 rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900 text-gray-400 text-sm focus:outline-none"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Industry</label>
                                <div className="relative">
                                    <Briefcase className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                    <input
                                        value={merchant.industry || ""}
                                        onChange={(e) => setMerchant({ ...merchant, industry: e.target.value })}
                                        className="w-full pl-10 pr-3 py-2 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Registered Country</label>
                                <div className="relative">
                                    <Globe className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                    <input
                                        value={merchant.country || ""}
                                        onChange={(e) => setMerchant({ ...merchant, country: e.target.value })}
                                        className="w-full pl-10 pr-3 py-2 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-gray-50 dark:border-slate-800 flex items-center justify-between">
                            <p className={`text-sm ${message.includes('❌') ? 'text-red-500' : 'text-green-600'}`}>{message}</p>
                            <button
                                onClick={handleSave}
                                disabled={saving}
                                className="flex items-center space-x-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors text-sm font-bold shadow-sm disabled:opacity-50"
                            >
                                <Save className="h-4 w-4" />
                                <span>{saving ? "Saving..." : "Save Profile"}</span>
                            </button>
                        </div>
                    </section>

                    {/* Accent Color Section */}
                    <section className="bg-white dark:bg-slate-950 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden p-6 space-y-6">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-violet-500/10 text-violet-500 rounded-xl">
                                <Palette className="w-5 h-5" />
                            </div>
                            <div>
                                <h3 className="text-sm font-black uppercase tracking-widest text-gray-900 dark:text-white">Dashboard Theme</h3>
                                <p className="text-xs text-gray-500 mt-1">Customize your dashboard accent color</p>
                            </div>
                        </div>

                        {/* Color Palette */}
                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Choose Accent Color</label>
                            <div className="flex flex-wrap gap-3 mb-4">
                                {colorPalette.map((color) => (
                                    <button
                                        key={color}
                                        onClick={() => setAccentColor(color)}
                                        className={`w-10 h-10 rounded-xl transition-all hover:scale-110 shadow-sm ${accentColor === color ? 'ring-2 ring-offset-2 ring-indigo-500 scale-110' : ''}`}
                                        style={{ backgroundColor: color }}
                                        title={color}
                                    />
                                ))}
                            </div>

                            {/* Color Slider */}
                            <div className="space-y-3">
                                <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest">Or use slider</label>
                                <input
                                    type="range"
                                    min="0"
                                    max="360"
                                    value={0}
                                    onChange={(e) => {
                                        const hue = parseInt(e.target.value);
                                        setAccentColor(`hsl(${hue}, 70%, 55%)`);
                                    }}
                                    className="w-full h-3 rounded-full appearance-none cursor-pointer"
                                    style={{
                                        background: 'linear-gradient(to right, hsl(0, 70%, 55%), hsl(60, 70%, 55%), hsl(120, 70%, 55%), hsl(180, 70%, 55%), hsl(240, 70%, 55%), hsl(300, 70%, 55%), hsl(360, 70%, 55%))'
                                    }}
                                />
                            </div>

                            {/* Manual Input */}
                            <div className="flex items-center gap-3 mt-4">
                                <div
                                    className="w-12 h-12 rounded-2xl shadow-inner border-2 border-gray-100 dark:border-slate-700"
                                    style={{ backgroundColor: accentColor }}
                                />
                                <div className="flex-1">
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Color Code</label>
                                    <input
                                        type="text"
                                        value={accentColor}
                                        onChange={(e) => setAccentColor(e.target.value)}
                                        placeholder="#6366f1 or hsl(239, 84%, 67%)"
                                        className="w-full px-4 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl text-sm font-mono outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                            </div>
                        </div>
                    </section>
                </div>

                {/* Sidebar Info */}
                <div className="space-y-6">
                    <div className="bg-indigo-900 rounded-2xl p-6 text-white shadow-xl">
                        <Shield className="h-8 w-8 text-indigo-400 mb-4" />
                        <h3 className="font-bold text-lg mb-2">KYC Status</h3>
                        <p className="text-sm text-indigo-200 mb-4">Your merchant account is fully verified and compliant.</p>
                        <div className="flex items-center space-x-2 bg-indigo-800/50 p-3 rounded-xl border border-white/10">
                            <Check className="h-4 w-4 text-green-400" />
                            <span className="text-xs font-bold uppercase tracking-widest">Verified Level 2</span>
                        </div>
                    </div>

                    {/* Live Preview */}
                    <div className="bg-white dark:bg-slate-950 rounded-2xl p-6 border border-gray-100 dark:border-slate-800 shadow-sm">
                        <div className="flex items-center gap-2 mb-4">
                            <Paintbrush className="w-4 h-4 text-gray-400" />
                            <h3 className="font-bold text-sm text-gray-900 dark:text-white">Live Preview</h3>
                        </div>
                        <div className="space-y-3">
                            <button
                                className="w-full py-3 rounded-xl text-sm font-bold text-white"
                                style={{ backgroundColor: accentColor }}
                            >
                                Primary Button
                            </button>
                            <div
                                className="w-full py-3 rounded-xl text-sm font-bold text-center border-2"
                                style={{ borderColor: accentColor, color: accentColor }}
                            >
                                Secondary Button
                            </div>
                            <div className="flex items-center gap-2">
                                <div
                                    className="w-3 h-3 rounded-full"
                                    style={{ backgroundColor: accentColor }}
                                />
                                <span className="text-xs text-gray-500">Status indicator</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function Shield({ className, size = 24 }: { className?: string, size?: number }) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
        >
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
        </svg>
    )
}
