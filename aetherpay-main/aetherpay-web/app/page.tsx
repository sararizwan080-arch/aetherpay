import Link from "next/link";
import Navbar from "./components/Navbar";
import Sectors from "./components/Sectors";
import WhyUs from "./components/WhyUs";
import ContactForm from "./components/ContactForm";
import Pricing from "./components/Pricing";
import Footer from "./components/Footer";

// Icons
// --- Icons ---
const RoutingIcon = () => (
    <svg className="w-8 h-8 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
    </svg>
);

const VaultIcon = () => (
    <svg className="w-8 h-8 text-accent-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
    </svg>
);

const CheckoutIcon = () => (
    <svg className="w-8 h-8 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
    </svg>
);

const AnalyticsIcon = () => (
    <svg className="w-8 h-8 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
);

const FraudIcon = () => (
    <svg className="w-8 h-8 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
);

const RecurringIcon = () => (
    <svg className="w-8 h-8 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
);

const ArrowRightIcon = () => (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
    </svg>
);

const CheckIcon = () => (
    <svg className="w-5 h-5 text-accent-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
    </svg>
);

// Feature data for the platform section
const platformFeatures = [
    {
        title: "Intelligent Routing Engine",
        description: "AI-powered transaction routing that optimizes for cost, approval rates, and latency across 50+ providers.",
        icon: <RoutingIcon />,
        metrics: "Up to 15% higher approval rates",
        gradient: "from-primary-500/10 to-primary-600/5",
    },
    {
        title: "Universal Vault",
        description: "PCI-DSS Level 1 compliant card tokenization. Store once, charge anywhere. Full network token support.",
        icon: <VaultIcon />,
        metrics: "99.99% vault uptime",
        gradient: "from-accent-500/10 to-accent-600/5",
    },
    {
        title: "Smart Checkout",
        description: "Conversion-optimized payment forms with 100+ local payment methods. One integration, global reach.",
        icon: <CheckoutIcon />,
        metrics: "35% faster checkout",
        gradient: "from-emerald-500/10 to-emerald-600/5",
    },
    {
        title: "Real-time Analytics",
        description: "Unified transaction data across all providers. ML-powered insights to identify optimization opportunities.",
        icon: <AnalyticsIcon />,
        metrics: "Instant reconciliation",
        gradient: "from-orange-500/10 to-orange-600/5",
    },
    {
        title: "AI Fraud Shield",
        description: "Adaptive risk scoring with machine learning. Block fraud without sacrificing legitimate transactions.",
        icon: <FraudIcon />,
        metrics: "0.1% false positive rate",
        gradient: "from-rose-500/10 to-rose-600/5",
    },
    {
        title: "Subscription Engine",
        description: "Flexible recurring billing with dunning management, proration, and usage-based pricing.",
        icon: <RecurringIcon />,
        metrics: "98% payment recovery",
        gradient: "from-violet-500/10 to-violet-600/5",
    },
];

// Trust metrics
const metrics = [
    { value: "$10B+", label: "Transaction Volume", description: "Processed annually" },
    { value: "99.99%", label: "Platform Uptime", description: "Enterprise SLA" },
    { value: "150+", label: "Payment Methods", description: "Global coverage" },
    { value: "50+", label: "PSP Integrations", description: "Major providers" },
];

// Differentiators
const differentiators = [
    "No vendor lock-in - own your payment data",
    "Deploy on our cloud or your infrastructure",
    "True real-time failover & cascade routing",
    "Dedicated solutions architect support",
    "Custom contract with enterprise pricing",
];

export default function Home() {
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": "AetherPay",
        "url": "https://aetherpay.co",
        "logo": "https://aetherpay.co/aetherpay-logo.png",
        "sameAs": [
            "https://twitter.com/aetherpay",
            "https://linkedin.com/company/aetherpay",
            "https://github.com/aetherpaymentsco"
        ],
        "contactPoint": {
            "@type": "ContactPoint",
            "telephone": "+1-888-555-0123",
            "contactType": "sales",
            "areaServed": "Global",
            "availableLanguage": "English"
        }
    };

    return (
        <main className="min-h-screen bg-slate-950 overflow-x-hidden font-outfit selection:bg-primary-500/30 selection:text-primary-200">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            {/* Navbar */}
            <Navbar />

            {/* Hero Section */}
            <section className="relative pt-32 pb-24 lg:pt-48 lg:pb-40 overflow-hidden mesh-gradient-hero">
                <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent shadow-glow" />

                <div className="max-w-7xl mx-auto px-6 relative z-10 text-center animate-fade-in-up">
                    <div className="max-w-4xl mx-auto">
                        {/* High-End Badge */}
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-panel border border-white/10 text-xs font-black uppercase tracking-[0.2em] text-primary-400 mb-10 animate-pulse-glow">
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-accent-500"></span>
                            </span>
                            Enterprise Orchestration v2.0
                        </div>

                        {/* Massive Headline */}
                        <h1 className="text-5xl sm:text-7xl lg:text-8xl font-black tracking-tighter text-white mb-10 leading-[0.9] text-glow">
                            Global Payments. <br />
                            <span className="text-gradient-primary">AI Orchestrated.</span>
                        </h1>

                        {/* Sharp Subheadline */}
                        <p className="text-xl md:text-2xl text-slate-400 max-w-2xl mx-auto mb-12 leading-relaxed font-outfit">
                            Unify <span className="text-white">50+ providers</span> with our AI-native engine.
                            Maximize auth rates and scale flawlessly without vendor lock-in.
                        </p>

                        {/* CTAs */}
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
                            <Link
                                href="/auth/signup"
                                className="btn-white flex items-center gap-3 text-lg py-4 px-8"
                            >
                                Get Started Free
                                <ArrowRightIcon />
                            </Link>
                            <Link
                                href="#contact-us"
                                className="btn-secondary text-lg py-4 px-8 border-white/20 hover:bg-white/5"
                            >
                                Schedule Demo
                            </Link>
                        </div>

                        {/* Trust indicators */}
                        <div className="mt-16 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                            <div className="flex items-center gap-2">
                                <CheckIcon />
                                <span>PCI DSS Level 1</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <CheckIcon />
                                <span>SOC 2 Type II</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <CheckIcon />
                                <span>GDPR Compliant</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ========================
                LOGOS / TRUST SECTION
            ======================== */}
            <section className="py-12 border-y border-white/5">
                <div className="max-w-7xl mx-auto px-6">
                    <p className="text-center text-sm text-slate-500 mb-8 font-medium">
                        TRUSTED BY LEADING ENTERPRISES WORLDWIDE
                    </p>
                    <div className="relative overflow-hidden">
                        <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-slate-950 to-transparent z-10" />
                        <div className="absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-slate-950 to-transparent z-10" />
                        <div className="flex animate-scroll">
                            <div className="flex gap-16 mx-8 opacity-40 grayscale hover:grayscale-0 transition-all duration-500">
                                {["STRIPE", "ADYEN", "CHECKOUT", "BRAINTREE", "WORLDPAY", "PAYPAL", "KLARNA", "SQUARE"].map((name) => (
                                    <span key={name} className="text-xl font-bold text-white tracking-widest whitespace-nowrap">{name}</span>
                                ))}
                            </div>
                            <div className="flex gap-16 mx-8 opacity-40 grayscale hover:grayscale-0 transition-all duration-500">
                                {["STRIPE", "ADYEN", "CHECKOUT", "BRAINTREE", "WORLDPAY", "PAYPAL", "KLARNA", "SQUARE"].map((name) => (
                                    <span key={`${name}-2`} className="text-xl font-bold text-white tracking-widest whitespace-nowrap">{name}</span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ========================
                METRICS SECTION
            ======================== */}
            <section className="py-20 relative">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                        {metrics.map((metric, idx) => (
                            <div key={idx} className="text-center group">
                                <div className="text-4xl md:text-5xl font-black text-white mb-2 group-hover:text-gradient-accent transition-all">
                                    {metric.value}
                                </div>
                                <div className="text-base font-semibold text-slate-300 mb-1">{metric.label}</div>
                                <div className="text-sm text-slate-500">{metric.description}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ========================
                PLATFORM FEATURES
            ======================== */}
            <section id="features" className="py-24 relative">
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-900/50 to-transparent pointer-events-none" />

                <div className="max-w-7xl mx-auto px-6 relative z-10">
                    {/* Section Header */}
                    <div className="max-w-3xl mx-auto text-center mb-16">
                        <div className="badge badge-primary mb-4">Platform</div>
                        <h2 className="text-3xl md:text-5xl font-black text-white mb-6 tracking-tight">
                            Complete Payment Infrastructure
                        </h2>
                        <p className="text-lg text-slate-400 leading-relaxed">
                            Everything you need to accept, optimize, and scale payments globally.
                            Built for enterprise performance and reliability.
                        </p>
                    </div>

                    {/* Feature Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {platformFeatures.map((feature, idx) => (
                            <div
                                key={idx}
                                className="enterprise-card group"
                            >
                                <div className="text-4xl mb-6">{feature.icon}</div>
                                <h3 className="text-xl font-bold text-white mb-3 group-hover:text-primary-400 transition-colors">
                                    {feature.title}
                                </h3>
                                <p className="text-slate-400 leading-relaxed mb-4">
                                    {feature.description}
                                </p>
                                <div className="text-sm font-semibold text-accent-400">
                                    {feature.metrics}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ========================
                WHY AETHERPAY
            ======================== */}
            <section className="py-24 relative overflow-hidden">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="grid lg:grid-cols-2 gap-16 items-center">
                        {/* Left Content */}
                        <div>
                            <div className="badge badge-accent mb-4">Why AetherPay</div>
                            <h2 className="text-3xl md:text-5xl font-black text-white mb-6 tracking-tight">
                                Built for the Enterprise
                            </h2>
                            <p className="text-lg text-slate-400 leading-relaxed mb-8">
                                Unlike legacy payment processors, AetherPay gives you complete control over your payment stack.
                                No vendor lock-in, no black-box routing, no hidden fees.
                            </p>

                            <ul className="space-y-4 mb-8">
                                {differentiators.map((item, idx) => (
                                    <li key={idx} className="flex items-start gap-3">
                                        <CheckIcon />
                                        <span className="text-slate-300">{item}</span>
                                    </li>
                                ))}
                            </ul>

                            <Link
                                href="/developers"
                                className="inline-flex items-center gap-2 text-primary-400 font-semibold hover:text-primary-300 transition-colors"
                            >
                                Explore the Documentation
                                <ArrowRightIcon />
                            </Link>
                        </div>

                        {/* Right - Visual */}
                        <div className="relative">
                            <div className="absolute inset-0 bg-gradient-to-br from-primary-600/20 to-accent-600/20 rounded-3xl blur-3xl" />
                            <div className="relative glass-card rounded-3xl p-8">
                                <div className="space-y-6">
                                    {/* Visual representation of orchestration */}
                                    <div className="flex items-center gap-4 p-5 rounded-3xl bg-slate-900 border border-white/10 shadow-glow-sm">
                                        <div className="w-12 h-12 rounded-2xl bg-primary-500/10 flex items-center justify-center border border-primary-500/20">
                                            <CheckoutIcon />
                                        </div>
                                        <div className="flex-1">
                                            <div className="text-sm font-black text-white uppercase tracking-wider">Payment Request</div>
                                            <div className="text-xs text-slate-500 mt-1 font-mono">$1,250.00 USD • Card **** 4242</div>
                                        </div>
                                        <div className="badge badge-success !text-[9px] !px-2 !py-0.5">Live</div>
                                    </div>

                                    <div className="flex justify-center -my-2">
                                        <div className="w-px h-10 bg-gradient-to-b from-primary-500 to-accent-500 animate-pulse" />
                                    </div>

                                    <div className="grid grid-cols-3 gap-4">
                                        {["Stripe", "Adyen", "Checkout"].map((psp) => (
                                            <div key={psp} className="p-4 rounded-2xl bg-slate-950 border border-white/5 text-center group-hover:border-primary-500/20 transition-colors">
                                                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{psp}</div>
                                                <div className="mt-2 flex justify-center">
                                                    <div className="flex gap-1">
                                                        <div className="w-1 h-3 bg-primary-500/20 rounded-full animate-pulse" />
                                                        <div className="w-1 h-3 bg-primary-500/40 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                                                        <div className="w-1 h-3 bg-primary-500/20 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }} />
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="flex justify-center -my-2">
                                        <div className="w-px h-10 bg-gradient-to-b from-accent-500 to-emerald-500 animate-pulse" />
                                    </div>

                                    <div className="flex items-center gap-4 p-5 rounded-3xl bg-emerald-500/5 border border-emerald-500/20 shadow-[0_0_30px_rgba(16,185,129,0.1)]">
                                        <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                                            <svg className="w-6 h-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                            </svg>
                                        </div>
                                        <div className="flex-1">
                                            <div className="text-sm font-black text-emerald-400 uppercase tracking-wider">Optimal Route: Stripe</div>
                                            <div className="text-xs text-slate-500 mt-1 font-medium">97.3% Success Probability Identified</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ========================
                SECTORS / INDUSTRIES
            ======================== */}
            <div id="sectors">
                <Sectors />
            </div>

            {/* ========================
                PRICING
            ======================== */}
            <div id="pricing">
                <Pricing />
            </div>

            {/* ========================
                CTA SECTION
            ======================== */}
            <section className="py-24 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-primary-900/30 via-slate-950 to-accent-900/20" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(99,102,241,0.15)_0%,_transparent_70%)]" />

                <div className="max-w-4xl mx-auto px-6 relative z-10 text-center">
                    <h2 className="text-3xl md:text-5xl font-black text-white mb-6 tracking-tight">
                        Ready to Optimize Your Payments?
                    </h2>
                    <p className="text-xl text-slate-400 mb-10 max-w-2xl mx-auto">
                        Join hundreds of enterprise merchants using AetherPay to increase approval rates, reduce costs, and scale globally.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <Link href="/auth/signup" className="btn-white text-lg flex items-center gap-2">
                            Start Free Trial
                            <ArrowRightIcon />
                        </Link>
                        <Link href="#contact-us" className="btn-secondary text-lg">
                            Schedule Demo
                        </Link>
                    </div>
                </div>
            </section>

            {/* ========================
                CONTACT FORM / EXPERT HUB
            ======================== */}
            <section id="contact-us" className="py-32 relative overflow-hidden bg-slate-950">
                <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-primary-900/10 blur-[130px] rounded-full opacity-30 pointer-events-none" />

                <div className="max-w-7xl mx-auto px-6 relative z-10 flex flex-col lg:flex-row gap-24">
                    {/* Left: Text Content & Trust */}
                    <div className="lg:w-1/2">
                        <div className="badge badge-primary mb-8">Expert Consultation</div>
                        <h2 className="text-5xl md:text-7xl font-black text-white mb-8 tracking-tighter leading-[0.9] italic">
                            Talk to an <br />
                            <span className="text-gradient-primary">Expert.</span>
                        </h2>
                        <p className="text-slate-400 text-xl leading-relaxed mb-12 font-medium max-w-xl">
                            Ready to optimize your global payments? Our team of solutions architects and risk experts are standing by to help you design a <span className="text-white">resilient, high-performance architecture.</span>
                        </p>

                        <div className="space-y-10">
                            <div className="flex items-start gap-6 group">
                                <div className="w-14 h-14 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-center transition-all group-hover:shadow-glow-sm group-hover:border-primary-500/30">
                                    <svg className="w-6 h-6 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                                </div>
                                <div className="space-y-1">
                                    <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Global Inquiries</div>
                                    <div className="text-lg font-bold text-white group-hover:text-primary-400 transition-colors italic">support@aetherpay.co</div>
                                </div>
                            </div>

                            <div className="flex items-start gap-6 group">
                                <div className="w-14 h-14 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-center transition-all group-hover:shadow-glow-sm group-hover:border-accent-500/30">
                                    <svg className="w-6 h-6 text-accent-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                                </div>
                                <div className="space-y-1">
                                    <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Headquarters</div>
                                    <div className="text-lg font-bold text-white italic">101 California St, San Francisco</div>
                                </div>
                            </div>
                        </div>

                        {/* Social Proof Mini */}
                        <div className="mt-16 pt-12 border-t border-white/5 flex items-center gap-8 opacity-50 grayscale hover:grayscale-0 transition-all duration-500">
                            <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest mr-4">Trusted Partner</div>
                            <span className="text-xl font-bold text-white tracking-widest italic animate-pulse">VISA</span>
                            <span className="text-xl font-bold text-white tracking-widest italic animate-pulse" style={{ animationDelay: '0.2s' }}>AMEX</span>
                            <span className="text-xl font-bold text-white tracking-widest italic animate-pulse" style={{ animationDelay: '0.4s' }}>MASTERCARD</span>
                        </div>
                    </div>

                    {/* Right: The Form Container */}
                    <div className="lg:w-1/2">
                        <ContactForm />
                    </div>
                </div>
            </section>

            {/* ========================
                FOOTER
            ======================== */}
            <Footer />
        </main>
    );
}
