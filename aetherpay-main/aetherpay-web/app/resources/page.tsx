"use client";

import Link from "next/link";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const resources = [
    {
        category: "Blog",
        title: "Latest Insights",
        description: "Trends, analysis, and news from the world of payments.",
        items: [
            { title: "The State of Global Payment Orchestration 2024", date: "Jan 15, 2024", readTime: "5 min read" },
            { title: "Optimizing Auth Rates with Network Tokens", date: "Jan 10, 2024", readTime: "4 min read" },
            { title: "How AI is changing Fraud Prevention", date: "Jan 5, 2024", readTime: "6 min read" },
        ]
    },
    {
        category: "Case Studies",
        title: "Customer Success",
        description: "See how enterprise merchants scale with AetherPay.",
        items: [
            { title: "TechFlow Inc: 15% Revenue Uplift with Smart Routing", industry: "SaaS", result: "+15% Revenue" },
            { title: "GlobalMart: Reducing Cross-border Fees by 30%", industry: "E-commerce", result: "-30% Fees" },
            { title: "StreamService: Zero Downtime Migration", industry: "Digital Media", result: "100% Uptime" },
        ]
    },
    {
        category: "Whitepapers",
        title: "Deep Dives",
        description: "Technical guides and industry research.",
        items: [
            { title: "Enterprise Payment Architecture Guide", type: "PDF Guide" },
            { title: "PCI DSS v4.0 Compliance Checklist", type: "Checklist" },
            { title: "The ROI of Payment Orchestration", type: "Research Paper" },
        ]
    }
];

export default function ResourcesPage() {
    return (
        <main className="min-h-screen bg-slate-950 font-outfit selection:bg-primary-500/30 selection:text-primary-200">
            <Navbar />

            {/* Hero Section */}
            <section className="pt-40 pb-24 px-6 relative overflow-hidden mesh-gradient-hero">
                <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent shadow-glow" />

                <div className="max-w-7xl mx-auto relative z-10 text-center animate-fade-in-up">
                    <div className="inline-flex items-center gap-2 badge badge-primary mb-6 animate-pulse-glow">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary-400" />
                        AetherPay Insights
                    </div>
                    <h1 className="text-5xl md:text-7xl font-black text-white mb-8 tracking-tighter text-glow">
                        Payment <span className="text-gradient-primary">Knowledge Hub</span>
                    </h1>
                    <p className="text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed font-outfit">
                        Deep dives, technical guides, and industry research to help you
                        <span className="text-white"> optimize your global payment stack</span> and scale with confidence.
                    </p>
                </div>
            </section>

            {/* Resources Grid */}
            <section className="pb-24 px-6">
                <div className="max-w-7xl mx-auto space-y-20">
                    {resources.map((section, idx) => (
                        <div key={idx}>
                            <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
                                <div>
                                    <h2 className="text-2xl font-bold text-white mb-2">{section.title}</h2>
                                    <p className="text-slate-400">{section.description}</p>
                                </div>
                                <button className="text-primary-400 font-semibold hover:text-primary-300 transition-colors">
                                    View All {section.category} →
                                </button>
                            </div>

                            <div className="grid md:grid-cols-3 gap-8">
                                {section.items.map((item, itemIdx) => (
                                    <div key={itemIdx} className="group relative glass-card rounded-[2.5rem] p-8 hover:bg-white/[0.06] transition-all duration-500 cursor-pointer flex flex-col h-full border-white/5 hover:border-white/10 hover:-translate-y-2">
                                        <div className="absolute inset-0 bg-gradient-to-br from-primary-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-[2.5rem]" />

                                        <div className="relative z-10">
                                            <div className="mb-6 flex items-center justify-between">
                                                <span className="text-[10px] font-black tracking-[0.2em] text-slate-500 uppercase">
                                                    {section.category === 'Blog' ? (item as any).date :
                                                        section.category === 'Case Studies' ? (item as any).industry :
                                                            (item as any).type}
                                                </span>
                                                <div className="w-8 h-8 rounded-full bg-slate-900 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity group-hover:shadow-glow-sm">
                                                    <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7-7 7" />
                                                    </svg>
                                                </div>
                                            </div>

                                            <h3 className="text-2xl font-black text-white mb-4 leading-tight group-hover:text-primary-400 transition-colors tracking-tight">
                                                {item.title}
                                            </h3>

                                            <div className="mt-auto">
                                                {section.category === 'Blog' && (
                                                    <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest">
                                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                        </svg>
                                                        {(item as any).readTime}
                                                    </div>
                                                )}
                                                {section.category === 'Case Studies' && (
                                                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-black uppercase tracking-widest border border-emerald-500/20">
                                                        <div className="w-1 h-1 rounded-full bg-emerald-400" />
                                                        {(item as any).result}
                                                    </div>
                                                )}
                                                {section.category === 'Whitepapers' && (
                                                    <div className="flex items-center gap-2 text-[10px] font-black text-primary-400 uppercase tracking-widest group-hover:text-primary-300">
                                                        <span>Get Copy</span>
                                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                                        </svg>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Newsletter */}
            <section className="py-20 border-t border-white/5">
                <div className="max-w-4xl mx-auto px-6 text-center">
                    <h2 className="text-3xl font-bold text-white mb-4">Subscribe to our newsletter</h2>
                    <p className="text-slate-400 mb-8">Get the latest payment insights delivered to your inbox.</p>
                    <form className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
                        <input
                            type="email"
                            placeholder="Enter your email"
                            className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-primary-500/50"
                        />
                        <button className="btn-primary whitespace-nowrap">
                            Subscribe
                        </button>
                    </form>
                </div>
            </section>

            <Footer />
        </main>
    );
}
