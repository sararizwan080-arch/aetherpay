"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, ArrowRight } from "lucide-react";

export default function SignUpPage() {
    const router = useRouter();
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
    });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (formData.password !== formData.confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        if (formData.password.length < 8) {
            setError("Password must be at least 8 characters");
            return;
        }

        setLoading(true);

        try {
            const response = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: formData.name,
                    email: formData.email,
                    password: formData.password,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                const errorMessage = data.details ? `${data.error}: ${data.details}` : (data.error || "Registration failed");
                setError(errorMessage);
                return;
            }

            // Redirect to Verify Page
            router.push(`/auth/verify?email=${encodeURIComponent(formData.email)}`);

        } catch (error) {
            setError("An error occurred. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-slate-950 text-white font-sans">
            {/* Left Side (Visuals) */}
            <div className="relative hidden lg:flex flex-col justify-between p-12 bg-indigo-950/20 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/20 via-slate-950 to-slate-950" />
                <div className="absolute top-0 left-0 w-full h-full bg-[url('/grid.svg')] opacity-20" />

                {/* Logo Area */}
                <div className="relative z-10 flex items-center gap-3">
                    <img src="/aetherpay-logo.png" alt="AetherPay" className="w-14 h-14 drop-shadow-[0_0_15px_rgba(129,140,248,0.5)]" />
                    <span className="text-xl font-black tracking-tight text-white">AetherPay</span>
                </div>

                {/* Testimonial / Social Proof */}
                <div className="relative z-10 space-y-8">
                    <div className="space-y-4">
                        <h2 className="text-4xl font-black leading-tight">
                            "AetherPay increased our acceptance rates by 18% in the first month."
                        </h2>
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-slate-700 overflow-hidden flex items-center justify-center font-bold text-lg bg-indigo-500">
                                JD
                            </div>
                            <div>
                                <p className="font-bold text-white">John Doe</p>
                                <p className="text-sm text-slate-400">CTO, FinTech Global</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer Links */}
                <div className="relative z-10 flex gap-6 text-sm text-slate-500 font-medium">
                    <Link href="#" className="hover:text-white transition-colors">Terms of Service</Link>
                    <Link href="#" className="hover:text-white transition-colors">Privacy Policy</Link>
                </div>
            </div>

            {/* Right Side (Form) */}
            <div className="flex items-center justify-center p-8 lg:p-12">
                <div className="w-full max-w-md space-y-10">
                    <div className="space-y-2">
                        <Link href="/" className="lg:hidden flex items-center gap-2 mb-8">
                            <img src="/aetherpay-logo.png" alt="AetherPay" className="w-10 h-10 drop-shadow-lg" />
                            <span className="text-lg font-black">AetherPay</span>
                        </Link>
                        <h1 className="text-3xl font-black text-white">Get Started</h1>
                        <p className="text-slate-400">Join the world's most advanced payment mesh.</p>
                    </div>

                    <form className="space-y-6" onSubmit={handleSubmit}>
                        {error && (
                            <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                                {error}
                            </div>
                        )}

                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-sm font-bold text-slate-400">Full Name</label>
                                <input
                                    type="text"
                                    required
                                    className="block w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
                                    placeholder="John Doe"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-bold text-slate-400">Work Email</label>
                                <input
                                    type="email"
                                    required
                                    className="block w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
                                    placeholder="name@company.com"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-bold text-slate-400">Password</label>
                                    <input
                                        type="password"
                                        required
                                        className="block w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
                                        placeholder="••••••••"
                                        value={formData.password}
                                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-bold text-slate-400">Confirm</label>
                                    <input
                                        type="password"
                                        required
                                        className="block w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
                                        placeholder="••••••••"
                                        value={formData.confirmPassword}
                                        onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                    />
                                </div>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full flex justify-center py-4 px-4 border border-transparent text-sm font-bold rounded-xl text-white bg-indigo-600 hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40"
                        >
                            {loading ? "Creating Account..." : "Create Account"}
                        </button>

                        <p className="text-center text-sm text-slate-500">
                            Already have an account? <Link href="/auth/signin" className="text-indigo-400 hover:text-white transition-colors">Sign in</Link>
                        </p>
                    </form>

                    <div className="space-y-4 pt-6 border-t border-white/5">
                        <div className="flex items-center gap-3 text-sm text-slate-400">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            <span>14-day free trial on Pro plans</span>
                        </div>
                        <div className="flex items-center gap-3 text-sm text-slate-400">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            <span>No credit card required for Sandbox</span>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}
