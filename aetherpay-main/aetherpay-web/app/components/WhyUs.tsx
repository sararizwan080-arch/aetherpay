import Link from "next/link";

export default function WhyUs() {
    return (
        <section className="py-32 relative overflow-hidden">
            <div className="max-w-7xl mx-auto px-6 relative z-10">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                    <div>
                        <h2 className="text-4xl md:text-6xl font-black text-white mb-8 tracking-tight">
                            Why Top Merchants <br /> Choose <span className="text-gradient">AetherPay.</span>
                        </h2>
                        <p className="text-slate-400 text-xl leading-relaxed mb-10">
                            Legacy payment gateways were built for low-risk, domestic commerce. AetherPay was engineered for the borderless, high-velocity economy.
                        </p>

                        <div className="space-y-8">
                            {[
                                {
                                    title: "Redundancy is Native",
                                    desc: "Never go offline. If one gateway fails, we instantly reroute to another backup provider without the customer knowing."
                                },
                                {
                                    title: "Higher Approval Rates",
                                    desc: "Our machine learning models analyze 50+ data points to select the bank most likely to approve the transaction."
                                },
                                {
                                    title: "Zero Vendor Lock-in",
                                    desc: "Your tokens belong to you. Switch providers, negotiate better rates, and move your data freely."
                                }
                            ].map((item, i) => (
                                <div key={i} className="flex gap-6">
                                    <div className="w-12 h-12 flex-shrink-0 bg-indigo-500/10 rounded-full flex items-center justify-center border border-indigo-500/20">
                                        <svg className="w-6 h-6 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold text-white mb-2">{item.title}</h3>
                                        <p className="text-slate-400 font-light">{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-12">
                            <Link href="/auth/signup" className="inline-flex items-center text-indigo-400 font-bold hover:text-indigo-300 transition-colors">
                                See all features
                                <svg className="w-5 h-5 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                                </svg>
                            </Link>
                        </div>
                    </div>

                    <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-purple-500 blur-[80px] opacity-20 user-select-none pointer-events-none"></div>
                        <div className="glass-panel rounded-3xl p-8 md:p-12 relative border border-white/10 shadow-2xl">
                            <div className="flex items-center justify-between mb-8 pb-8 border-b border-white/10">
                                <div>
                                    <div className="text-slate-400 text-sm font-medium mb-1">Total Processed</div>
                                    <div className="text-4xl font-black text-white">$4.2B+</div>
                                </div>
                                <div className="h-12 w-[1px] bg-white/10"></div>
                                <div>
                                    <div className="text-slate-400 text-sm font-medium mb-1">Uptime</div>
                                    <div className="text-4xl font-black text-emerald-400">99.99%</div>
                                </div>
                            </div>

                            <div className="space-y-6">
                                <div className="bg-slate-900/50 rounded-xl p-4 border border-white/5 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                                        <span className="text-slate-300 font-mono text-sm">Auth Success Rate</span>
                                    </div>
                                    <span className="text-white font-bold font-mono">94.8%</span>
                                </div>
                                <div className="bg-slate-900/50 rounded-xl p-4 border border-white/5 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                                        <span className="text-slate-300 font-mono text-sm">Avg. Latency</span>
                                    </div>
                                    <span className="text-white font-bold font-mono">124ms</span>
                                </div>
                                <div className="bg-slate-900/50 rounded-xl p-4 border border-white/5 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></div>
                                        <span className="text-slate-300 font-mono text-sm">Fraud Blocked</span>
                                    </div>
                                    <span className="text-white font-bold font-mono">$12.5M</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
