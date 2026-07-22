"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import React from 'react';

// Separate component that uses useSearchParams
function VerifyContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const email = searchParams.get("email");

    const [otp, setOtp] = useState(["", "", "", "", "", ""]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (index: number, value: string) => {
        if (value.length > 1) value = value[0];
        if (!/^\d*$/.test(value)) return;

        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);

        // Auto-advance
        if (value && index < 5) {
            const nextInput = document.getElementById(`otp-${index + 1}`);
            nextInput?.focus();
        }
    };

    const handlePaste = (e: React.ClipboardEvent) => {
        e.preventDefault();
        const data = e.clipboardData.getData("text").slice(0, 6).split("");
        if (data.length === 6 && data.every(char => /^\d$/.test(char))) {
            setOtp(data);
            // Focus last input
            document.getElementById(`otp-5`)?.focus();
        }
    };

    const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
        if (e.key === "Backspace" && !otp[index] && index > 0) {
            const prevInput = document.getElementById(`otp-${index - 1}`);
            prevInput?.focus();
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const code = otp.join("");
        if (code.length !== 6) {
            setError("Please enter the full 6-digit code");
            return;
        }

        setLoading(true);
        setError("");

        try {
            const res = await fetch("/api/auth/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, code }),
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.error || "Verification failed");
                return;
            }

            // Success -> Redirect to Login
            router.push("/auth/signin?verified=true");
        } catch (err) {
            setError("Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    if (!email) {
        return (
            <div className="text-center text-slate-400">
                Invalid request. <Link href="/auth/signup" className="text-indigo-400 hover:text-white">Return to Signup</Link>
            </div>
        );
    }

    return (
        <div className="w-full max-w-md space-y-8">
            <div className="space-y-2 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-indigo-500/10 text-indigo-400 mb-4 ring-1 ring-indigo-500/30">
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                </div>
                <h1 className="text-3xl font-black text-white">Check your email</h1>
                <p className="text-slate-400">
                    We've sent a 6-digit code to <span className="font-bold text-white">{email}</span>
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
                {error && (
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center">
                        {error}
                    </div>
                )}

                <div className="flex justify-center gap-2">
                    {otp.map((digit, index) => (
                        <input
                            key={index}
                            id={`otp-${index}`}
                            type="text"
                            maxLength={1}
                            value={digit}
                            onChange={(e) => handleChange(index, e.target.value)}
                            onKeyDown={(e) => handleKeyDown(index, e)}
                            onPaste={handlePaste}
                            className="w-12 h-14 bg-white/5 border border-white/10 rounded-xl text-center text-2xl font-bold text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
                        />
                    ))}
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-indigo-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? "Verifying..." : "Verify Email"}
                </button>
            </form>

            <p className="text-center text-sm text-slate-500">
                Didn't receive the code? <button className="text-indigo-400 hover:text-white transition-colors" onClick={() => alert('Resend feature coming soon')}>Resend</button>
            </p>
        </div>
    );
}

// Loading state for Suspense
function LoadingState() {
    return (
        <div className="text-center text-white">Loading verification...</div>
    );
}

export default function VerifyPage() {
    return (
        <main className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-slate-950 text-white font-sans">
            <div className="relative hidden lg:flex flex-col justify-center items-center p-12 bg-indigo-950/20 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/20 via-slate-950 to-slate-950" />
                <div className="absolute top-0 left-0 w-full h-full bg-[url('/grid.svg')] opacity-20" />
                <img src="/aetherpay-logo.png" alt="AetherPay" className="w-32 h-32 mb-8 relative z-10 drop-shadow-[0_0_30px_rgba(129,140,248,0.6)]" />
                <h2 className="text-2xl font-bold relative z-10">Secure Your Account</h2>
            </div>
            <div className="flex items-center justify-center p-8">
                <Suspense fallback={<LoadingState />}>
                    <VerifyContent />
                </Suspense>
            </div>
        </main>
    );
}
