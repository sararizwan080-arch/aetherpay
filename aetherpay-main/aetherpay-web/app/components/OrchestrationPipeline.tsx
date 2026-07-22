export default function OrchestrationPipeline() {
    return (
        <section className="py-24 relative overflow-hidden bg-slate-950/50 backdrop-blur-sm border-y border-white/5">
            <div className="max-w-7xl mx-auto px-6 relative z-10">
                <div className="text-center mb-16">
                    <h2 className="text-3xl md:text-5xl font-bold text-white mb-6">The Central Nervous System of Payments</h2>
                    <p className="text-slate-400 text-lg max-w-2xl mx-auto">
                        One API connection routes your transactions to any provider, instantly optimizing for cost and acceptance.
                    </p>
                </div>

                <div className="relative h-[400px] w-full flex items-center justify-center">
                    {/* Central Hub (AetherPay) */}
                    <div className="absolute z-20 flex flex-col items-center justify-center w-40 h-40 rounded-full bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 border-2 border-indigo-400/60 shadow-[0_0_100px_rgba(129,140,248,0.5)] animate-pulse-slow">
                        <img src="/aetherpay-logo.png" alt="AetherPay" className="w-24 h-24 drop-shadow-[0_0_25px_rgba(129,140,248,0.6)]" />
                        <div className="absolute -inset-4 border border-indigo-500/40 rounded-full animate-spin-slow"></div>
                        <div className="absolute -inset-8 border border-purple-500/25 rounded-full animate-reverse-spin"></div>
                    </div>

                    {/* Pipelines */}
                    <div className="absolute inset-0 flex items-center justify-center">
                        {/* Left Side (Merchants) */}
                        <div className="absolute left-0 md:left-20 top-1/2 -translate-y-1/2 flex flex-col gap-8">
                            {['E-Com', 'High Risk', 'SaaS'].map((item, i) => (
                                <div key={i} className="flex items-center gap-4 animate-float" style={{ animationDelay: `${i * 0.5}s` }}>
                                    <div className="px-6 py-3 bg-white/5 border border-white/10 rounded-xl text-white font-semibold backdrop-blur-sm">
                                        {item}
                                    </div>
                                    <div className="w-20 h-[2px] bg-gradient-to-r from-transparent to-indigo-500 relative overflow-hidden">
                                        <div className="absolute inset-0 w-1/2 h-full bg-white blur-[2px] animate-shimmer-right"></div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Right Side (Providers) */}
                        <div className="absolute right-0 md:right-20 top-1/2 -translate-y-1/2 flex flex-col gap-8">
                            {['Stripe', 'PayPal', 'Adyen'].map((item, i) => (
                                <div key={i} className="flex items-center gap-4 flex-row-reverse animate-float" style={{ animationDelay: `${i * 0.5 + 0.2}s` }}>
                                    <div className="px-6 py-3 bg-white/5 border border-white/10 rounded-xl text-white font-semibold backdrop-blur-sm">
                                        {item}
                                    </div>
                                    <div className="w-20 h-[2px] bg-gradient-to-l from-transparent to-cyan-500 relative overflow-hidden">
                                        <div className="absolute inset-0 w-1/2 h-full bg-white blur-[2px] animate-shimmer-left"></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Connecting Lines (SVG) */}
                    <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-30">
                        <path d="M200 200 C 400 200, 400 200, 600 200" stroke="url(#lineGradient)" strokeWidth="2" fill="none" />
                        <defs>
                            <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="transparent" />
                                <stop offset="50%" stopColor="#6366f1" />
                                <stop offset="100%" stopColor="transparent" />
                            </linearGradient>
                        </defs>
                    </svg>
                </div>
            </div>

        </section>
    );
}
