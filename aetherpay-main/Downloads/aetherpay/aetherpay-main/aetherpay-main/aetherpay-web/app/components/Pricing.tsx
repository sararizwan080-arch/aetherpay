"use client";

import Link from "next/link";

export default function Pricing() {
    return (
        <section id="pricing" className="py-32 relative overflow-hidden mesh-gradient-surface">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/5 to-transparent shadow-glow-sm" />

            <div className="max-w-7xl mx-auto px-6 relative z-10">
                <div className="text-center mb-24 animate-fade-in-up">
                    <div className="badge badge-primary mb-6">Transparent Pricing</div>
                    <h2 className="text-5xl md:text-7xl font-black text-white mb-8 tracking-tighter text-glow">
                        Built for <span className="text-gradient-primary">Profitable Growth.</span>
                    </h2>
                    <p className="text-xl md:text-2xl text-slate-400 max-w-2xl mx-auto font-outfit leading-relaxed">
                        No hidden fees. No taxing your success.
                        Get <span className="text-white">enterprise-grade infrastructure</span> at interchange-plus rates.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 max-w-5xl mx-auto">
                    {/* Standard Plan */}
                    <div className="relative group">
                        <div className="absolute -inset-[1px] bg-gradient-to-br from-primary-500/20 to-transparent rounded-[2rem] opacity-0 group-hover:opacity-100 blur-sm transition-opacity duration-500" />
                        <div className="relative p-12 rounded-[2rem] bg-slate-900/50 border border-white/5 hover:border-white/10 transition-all duration-500 flex flex-col h-full backdrop-blur-xl">
                            <div className="mb-10">
                                <h3 className="text-2xl font-black text-white mb-2 tracking-tight uppercase">Growth</h3>
                                <p className="text-slate-500 font-medium">For scaling startups and platforms.</p>
                            </div>

                            <div className="flex items-baseline gap-3 mb-10">
                                <span className="text-6xl font-black text-white tracking-tighter italic">IC++</span>
                                <span className="text-2xl font-black text-primary-400">0.2%</span>
                            </div>

                            <div className="space-y-5 mb-12 flex-grow">
                                {[
                                    "Access to 50+ Global PSPs",
                                    "Level 1 Universal Vault",
                                    "Smart Routing Engine Access",
                                    "Unified Analytics Dashboard",
                                    "24/7 Priority Support",
                                    "No Setup or Monthly Fees"
                                ].map((item, i) => (
                                    <div key={i} className="flex items-center gap-4 text-slate-400 font-medium group/item">
                                        <div className="w-1.5 h-1.5 rounded-full bg-primary-500/50 group-hover/item:bg-primary-500 transition-colors" />
                                        {item}
                                    </div>
                                ))}
                            </div>

                            <Link href="/auth/signup" className="btn-secondary w-full py-4 text-center border-white/10 hover:bg-white/5 font-black uppercase tracking-widest text-xs">
                                Start Scaling Now
                            </Link>
                        </div>
                    </div>

                    {/* Enterprise Plan */}
                    <div className="relative group">
                        <div className="absolute -inset-[1px] bg-gradient-to-br from-primary-400 to-primary-600 rounded-[2rem] opacity-20 group-hover:opacity-100 blur-md transition-opacity duration-700" />
                        <div className="relative p-12 rounded-[2rem] bg-slate-950 border border-primary-500/30 group-hover:border-primary-400/50 transition-all duration-500 flex flex-col h-full shadow-2xl">
                            <div className="absolute top-8 right-8 px-4 py-1.5 rounded-full bg-primary-500/10 border border-primary-500/20 text-primary-400 text-[10px] font-black uppercase tracking-[0.2em]">
                                Enterprise Standard
                            </div>

                            <div className="mb-10">
                                <h3 className="text-2xl font-black text-white mb-2 tracking-tight uppercase">Unlimited</h3>
                                <p className="text-primary-400/60 font-medium">For $1M+ monthly volume.</p>
                            </div>

                            <div className="flex items-baseline gap-3 mb-10">
                                <span className="text-6xl font-black text-white tracking-tighter italic">Custom</span>
                            </div>

                            <div className="space-y-5 mb-12 flex-grow">
                                {[
                                    "Interchange++ Optimization",
                                    "Dedicated Solutions Architect",
                                    "Custom ML Routing Models",
                                    "99.999% Service Level Agreement",
                                    "Private Cloud Deployment",
                                    "White-glove Implementation"
                                ].map((item, i) => (
                                    <div key={i} className="flex items-center gap-4 text-slate-200 font-bold group/item">
                                        <svg className="w-4 h-4 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                        </svg>
                                        {item}
                                    </div>
                                ))}
                            </div>

                            <a href="#contact-us" className="btn-white w-full py-4 text-center font-black uppercase tracking-widest text-xs shadow-glow-sm">
                                Talk to Partnerships
                            </a>
                        </div>
                    </div>
                </div>

                <div className="mt-24 text-center max-w-2xl mx-auto">
                    <p className="text-slate-500 text-xs font-medium leading-relaxed uppercase tracking-wider">
                        *Interchange++ ensures true-cost processing. We are architecturally
                        cheaper than Stripe and Adyen by eliminating middleman markups.
                    </p>
                </div>
            </div>
        </section>
    );
}
