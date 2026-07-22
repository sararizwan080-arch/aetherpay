import Link from "next/link";

const sectors = [
    {
        title: "High Risk",
        icon: (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
        ),
        description: "Specialized processing for high-chargeback and regulated industries.",
        gradient: "from-red-500 to-orange-500"
    },
    {
        title: "iGaming & Casinos",
        icon: (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
        ),
        description: "Seamless deposits and payouts for global betting platforms.",
        gradient: "from-purple-500 to-indigo-500"
    },
    {
        title: "Travel & Booking",
        icon: (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
        ),
        description: "Multi-currency support for airlines, hotels, and agencies.",
        gradient: "from-blue-500 to-cyan-500"
    },
    {
        title: "Adult Entertainment",
        icon: (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
        ),
        description: "Discreet and secure billing for streaming and subscription services.",
        gradient: "from-pink-500 to-rose-500"
    },
    {
        title: "CBD & Hemp",
        icon: (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
            </svg>
        ),
        description: "Compliant processing for CBD, supplements, and nutraceuticals.",
        gradient: "from-green-500 to-emerald-500"
    },
    {
        title: "Forex & Crypto",
        icon: (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
        ),
        description: "Instant settlement and high limits for trading platforms.",
        gradient: "from-yellow-500 to-amber-500"
    },
    {
        title: "Nutraceuticals",
        icon: (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
            </svg>
        ),
        description: "Reliable merchant accounts for health and wellness products.",
        gradient: "from-teal-500 to-cyan-500"
    },
    {
        title: "Software & SaaS",
        icon: (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>
        ),
        description: "Recurring billing optimization for digital products and services.",
        gradient: "from-indigo-400 to-blue-600"
    }

];

export default function Sectors() {
    return (
        <section className="py-32 relative overflow-hidden mesh-gradient-surface">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/5 to-transparent shadow-glow-sm" />

            <div className="max-w-7xl mx-auto px-6 relative z-10">
                <div className="text-center mb-24 animate-fade-in-up">
                    <div className="badge badge-accent mb-6">Vertical Solutions</div>
                    <h2 className="text-5xl md:text-7xl font-black text-white mb-8 tracking-tighter text-glow leading-[1.1]">
                        Powering Every <br /><span className="text-gradient-primary">High-Risk Sector.</span>
                    </h2>
                    <p className="text-slate-400 text-xl md:text-2xl max-w-3xl mx-auto font-outfit leading-relaxed">
                        From <span className="text-white">iGaming to Forex</span>, AetherPay provides the rock-solid
                        infrastructure to scale without fear of latency or provider downtime.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    {sectors.map((sector, index) => (
                        <div key={index} className="group relative">
                            {/* Animated Glow Border */}
                            <div className={`absolute -inset-[1px] bg-gradient-to-br ${sector.gradient} rounded-[2.5rem] opacity-0 group-hover:opacity-40 blur-sm transition-opacity duration-700`}></div>

                            <div className="relative h-full p-12 glass-card rounded-[2.5rem] hover:bg-white/[0.04] transition-all duration-500 flex flex-col border-white/5 group-hover:border-white/10 group-hover:-translate-y-2">
                                <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${sector.gradient} p-[1.5px] mb-10 shadow-lg group-hover:shadow-[0_0_40px_rgba(255,255,255,0.15)] transition-all`}>
                                    <div className="w-full h-full bg-slate-950/90 backdrop-blur-xl rounded-[14.5px] flex items-center justify-center text-white">
                                        <div className="group-hover:scale-110 transition-transform duration-500 ease-smooth">
                                            {sector.icon}
                                        </div>
                                    </div>
                                </div>

                                <h3 className="text-3xl font-black text-white mb-6 group-hover:text-primary-400 transition-colors tracking-tight italic-none">
                                    {sector.title}
                                </h3>

                                <p className="text-slate-400 text-lg leading-relaxed mb-10 flex-grow group-hover:text-slate-200 transition-colors font-medium">
                                    {sector.description}
                                </p>

                                <div className="flex items-center gap-3 text-sm font-black text-white group-hover:gap-5 transition-all duration-300">
                                    <span className="uppercase tracking-[0.2em] text-slate-400 group-hover:text-white transition-colors">Vertical deep dive</span>
                                    <svg className="w-5 h-5 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                                    </svg>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
