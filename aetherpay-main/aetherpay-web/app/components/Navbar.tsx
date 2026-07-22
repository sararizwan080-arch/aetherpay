"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { ThemeToggle } from "./ThemeToggle";

// Icons
// --- ICONS ---
const ChevronDownIcon = () => (
    <svg className="w-4 h-4 transition-transform duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
);

const RoutingIcon = () => (
    <svg className="w-6 h-6 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
    </svg>
);

const VaultIcon = () => (
    <svg className="w-6 h-6 text-accent-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
    </svg>
);

const CheckoutIcon = () => (
    <svg className="w-6 h-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
    </svg>
);

const AnalyticsIcon = () => (
    <svg className="w-6 h-6 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
);

const FraudIcon = () => (
    <svg className="w-6 h-6 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
);

const RecurringIcon = () => (
    <svg className="w-6 h-6 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
);

const EnterpriseIcon = () => (
    <svg className="w-6 h-6 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
    </svg>
);

const EcommerceIcon = () => (
    <svg className="w-6 h-6 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
    </svg>
);

const SaasIcon = () => (
    <svg className="w-6 h-6 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
    </svg>
);

const MarketplaceIcon = () => (
    <svg className="w-6 h-6 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
    </svg>
);

const GamingIcon = () => (
    <svg className="w-6 h-6 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
    </svg>
);

const TravelIcon = () => (
    <svg className="w-6 h-6 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
    </svg>
);

const DocIcon = () => (
    <svg className="w-6 h-6 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
);

const CodeIcon = () => (
    <svg className="w-6 h-6 text-accent-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
    </svg>
);

const BoxIcon = () => (
    <svg className="w-6 h-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
    </svg>
);

const BellIcon = () => (
    <svg className="w-6 h-6 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
    </svg>
);

const MenuIcon = () => (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
    </svg>
);

const CloseIcon = () => (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
);

const BlogIcon = () => (
    <svg className="w-6 h-6 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10l4 4v10a2 2 0 01-2 2z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14 3v5h5M7 8h3m-3 4h6m-6 4h6" />
    </svg>
);

const CaseStudyIcon = () => (
    <svg className="w-6 h-6 text-accent-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
);

const SecurityIcon = () => (
    <svg className="w-6 h-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
);

const StatusIcon = () => (
    <svg className="w-6 h-6 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
    </svg>
);

// Navigation Data
const productsMenu = [
    {
        title: "Payment Orchestration",
        desc: "Intelligent routing across multiple PSPs",
        href: "/#features",
        icon: <RoutingIcon />
    },
    {
        title: "Universal Vault",
        desc: "PCI-compliant tokenization & card storage",
        href: "/#features",
        icon: <VaultIcon />
    },
    {
        title: "Smart Checkout",
        desc: "Conversion-optimized payment forms",
        href: "/#features",
        icon: <CheckoutIcon />
    },
    {
        title: "Analytics & Intelligence",
        desc: "Real-time insights and ML optimization",
        href: "/#features",
        icon: <AnalyticsIcon />
    },
    {
        title: "Fraud Protection",
        desc: "AI-powered risk scoring engine",
        href: "/#features",
        icon: <FraudIcon />
    },
    {
        title: "Recurring Billing",
        desc: "Subscriptions & usage-based pricing",
        href: "/#features",
        icon: <RecurringIcon />
    },
];

const solutionsMenu = [
    {
        title: "Enterprise",
        desc: "For high-volume global operations",
        href: "/#sectors",
        icon: <EnterpriseIcon />
    },
    {
        title: "E-commerce",
        desc: "Maximize checkout conversion",
        href: "/#sectors",
        icon: <EcommerceIcon />
    },
    {
        title: "SaaS & Subscriptions",
        desc: "Flexible recurring revenue",
        href: "/#sectors",
        icon: <SaasIcon />
    },
    {
        title: "Marketplaces",
        desc: "Split payments & payouts",
        href: "/#sectors",
        icon: <MarketplaceIcon />
    },
    {
        title: "Gaming & Digital",
        desc: "Global payment methods",
        href: "/#sectors",
        icon: <GamingIcon />
    },
    {
        title: "Travel & Hospitality",
        desc: "Multi-currency processing",
        href: "/#sectors",
        icon: <TravelIcon />
    },
];

const developersMenu = [
    { title: "Documentation", desc: "Guides and API reference", href: "/developers", icon: <DocIcon /> },
    { title: "API Reference", desc: "Complete endpoint docs", href: "/developers#api", icon: <CodeIcon /> },
    { title: "SDKs", desc: "Web, iOS, Android, React Native", href: "/developers#sdks", icon: <BoxIcon /> },
    { title: "Webhooks", desc: "Real-time event notifications", href: "/developers#webhooks", icon: <BellIcon /> },
];

const resourcesMenu = [
    { title: "Blog", desc: "Industry insights & updates", href: "/resources", icon: <BlogIcon /> },
    { title: "Case Studies", desc: "Customer success stories", href: "/resources", icon: <CaseStudyIcon /> },
    { title: "Security", desc: "Compliance & certifications", href: "/resources", icon: <SecurityIcon /> },
    { title: "Status", desc: "System uptime & incidents", href: "/resources", icon: <StatusIcon /> },
];

type MenuType = "products" | "solutions" | "developers" | "resources" | null;

export default function Navbar() {
    const [openMenu, setOpenMenu] = useState<MenuType>(null);
    const [mobileOpen, setMobileOpen] = useState(false);

    const getMenuData = (menu: MenuType) => {
        switch (menu) {
            case "products": return productsMenu;
            case "solutions": return solutionsMenu;
            case "developers": return developersMenu;
            case "resources": return resourcesMenu;
            default: return [];
        }
    };

    return (
        <nav className="fixed top-0 w-full z-50 glass-navbar border-b border-white/5">
            <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
                {/* Logo */}
                <Link href="/" className="flex items-center gap-3 group">
                    <div
                        className="relative"
                        style={{
                            maskImage: 'radial-gradient(ellipse 85% 85% at center, black 60%, transparent 100%)',
                            WebkitMaskImage: 'radial-gradient(ellipse 85% 85% at center, black 60%, transparent 100%)'
                        }}
                    >
                        <Image
                            src="/aetherpay-logo.png"
                            alt="AetherPay"
                            width={72}
                            height={72}
                            className="w-[72px] h-[72px] drop-shadow-[0_0_15px_rgba(129,140,248,0.4)] group-hover:drop-shadow-[0_0_25px_rgba(129,140,248,0.6)] transition-all duration-300"
                        />
                    </div>
                    <span className="text-2xl font-black tracking-tight hidden sm:block">
                        <span className="bg-gradient-to-r from-white via-white to-slate-300 bg-clip-text text-transparent">Aether</span>
                        <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">Pay</span>
                    </span>
                </Link>

                {/* Desktop Navigation */}
                <div className="hidden lg:flex items-center gap-1">
                    {(["products", "solutions", "developers", "resources"] as MenuType[]).map((menu) => (
                        <div
                            key={menu}
                            className="relative"
                            onMouseEnter={() => setOpenMenu(menu)}
                            onMouseLeave={() => setOpenMenu(null)}
                        >
                            <button
                                className={`flex items-center gap-1.5 px-4 py-2 text-sm font-semibold transition-all duration-200 rounded-full
                                    ${openMenu === menu ? "text-white bg-white/10 shadow-glow-sm" : "text-slate-400 hover:text-white"}`}
                            >
                                <span className="capitalize">{menu}</span>
                                <div className={`transition-transform duration-200 ${openMenu === menu ? "rotate-180" : ""}`}>
                                    <ChevronDownIcon />
                                </div>
                            </button>

                            {/* Dropdown */}
                            <div
                                className={`absolute top-full left-0 pt-4 transition-all duration-300 transform
                                    ${openMenu === menu ? "opacity-100 translate-y-0 visible" : "opacity-0 -translate-y-4 invisible"}`}
                            >
                                <div className={`${(menu === 'products' || menu === 'solutions') ? 'w-[640px]' : 'w-80'} glass-panel rounded-3xl p-6 shadow-2xl border border-white/10`}>
                                    <div className={`grid gap-2 ${(menu === 'products' || menu === 'solutions') ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                        {getMenuData(menu).map((item, idx) => (
                                            <Link
                                                key={idx}
                                                href={item.href}
                                                className="flex items-start gap-4 p-4 rounded-2xl hover:bg-white/5 hover:shadow-inner transition-all group border border-transparent hover:border-white/5"
                                            >
                                                <div className="p-2.5 rounded-xl bg-slate-900 group-hover:bg-slate-800 transition-colors shadow-sm group-hover:shadow-glow-sm">
                                                    {item.icon}
                                                </div>
                                                <div>
                                                    <div className="text-white font-bold text-sm tracking-tight group-hover:text-primary-400 transition-colors">
                                                        {item.title}
                                                    </div>
                                                    <div className="text-slate-500 text-[11px] leading-relaxed mt-1 group-hover:text-slate-400 font-medium">{item.desc}</div>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>

                                    {(menu === 'products') && (
                                        <div className="mt-6 pt-6 border-t border-white/5 flex items-center justify-between">
                                            <div className="flex items-center gap-2 group cursor-pointer">
                                                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest group-hover:text-slate-300 transition-colors">Compare all products</span>
                                            </div>
                                            <Link href="/developers" className="text-[10px] font-bold text-primary-400 uppercase tracking-widest hover:text-primary-300 transition-colors">Documentation →</Link>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}

                    <Link href="#pricing" className="px-4 py-2 text-sm font-medium text-slate-400 hover:text-white transition-colors">
                        Pricing
                    </Link>
                </div>

                {/* CTAs */}
                <div className="hidden lg:flex items-center gap-4">
                    <Link
                        href="/auth/signin"
                        className="px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white transition-colors"
                    >
                        Sign In
                    </Link>
                    <Link
                        href="#contact-us"
                        className="px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white transition-colors border border-white/10 rounded-full hover:border-white/20"
                    >
                        Contact Sales
                    </Link>
                    <Link
                        href="/admin"
                        className="px-4 py-2 text-sm font-semibold text-accent-400 hover:text-accent-300 transition-colors bg-accent-500/5 rounded-full border border-accent-500/10"
                    >
                        Admin Hub
                    </Link>
                    <Link
                        href="/auth/signup"
                        className="btn-primary text-sm"
                    >
                        Get Started
                    </Link>
                </div>

                {/* Global Menu Button - PREMIUM STYLE */}
                <button
                    className="p-2.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-all duration-300 border border-transparent hover:border-white/10 active:scale-95 relative z-50 flex items-center justify-center bg-white/5"
                    onClick={() => setMobileOpen(!mobileOpen)}
                    aria-label="Toggle Menu"
                >
                    {mobileOpen ? <CloseIcon /> : <MenuIcon />}
                </button>
            </div>

            {/* Mobile Menu Overlay */}
            <div
                className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300 ${mobileOpen ? "opacity-100" : "opacity-0 pointer-events-none"}`}
                onClick={() => setMobileOpen(false)}
            />

            {/* Mobile Side Drawer */}
            <div className={`fixed inset-y-0 right-0 w-[320px] bg-slate-950/90 backdrop-blur-2xl border-l border-white/10 z-40 lg:hidden transform transition-transform duration-300 ease-out shadow-2xl ${mobileOpen ? "translate-x-0" : "translate-x-full"}`}>
                <div className="flex flex-col h-full pt-24 px-6 pb-8 overflow-y-auto custom-scrollbar">

                    {/* Navigation Groups */}
                    <div className="space-y-6 flex-1">
                        {(["products", "solutions", "developers", "resources"] as MenuType[]).map((menu) => (
                            <div key={menu} className="border-b border-white/5 pb-4 last:border-0">
                                <button
                                    onClick={() => setOpenMenu(openMenu === menu ? null : menu)}
                                    className="flex items-center justify-between w-full text-left group"
                                >
                                    <span className="text-sm font-bold text-slate-200 uppercase tracking-widest group-hover:text-white transition-colors">
                                        {menu}
                                    </span>
                                    <div className={`transition-transform duration-300 text-slate-500 ${openMenu === menu ? "rotate-180 text-primary-400" : ""}`}>
                                        <ChevronDownIcon />
                                    </div>
                                </button>

                                <div className={`grid gap-2 transition-all duration-300 overflow-hidden ${openMenu === menu ? "mt-4 max-h-[800px] opacity-100" : "max-h-0 opacity-0"}`}>
                                    {getMenuData(menu).map((item, idx) => (
                                        <Link
                                            key={idx}
                                            href={item.href}
                                            className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/5 group/item transition-colors"
                                            onClick={() => setMobileOpen(false)}
                                        >
                                            <div className="text-slate-500 group-hover/item:text-primary-400 transition-colors scale-75">
                                                {item.icon}
                                            </div>
                                            <div>
                                                <div className="text-sm font-semibold text-slate-300 group-hover/item:text-white transition-colors">
                                                    {item.title}
                                                </div>
                                                <div className="text-[10px] text-slate-500 leading-tight mt-0.5">
                                                    {item.desc}
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        ))}

                        <div className="pt-2">
                            <Link
                                href="#pricing"
                                className="block text-sm font-bold text-slate-200 uppercase tracking-widest hover:text-white transition-colors"
                                onClick={() => setMobileOpen(false)}
                            >
                                Pricing
                            </Link>
                        </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="mt-8 pt-6 border-t border-white/10 space-y-4">
                        <Link
                            href="/auth/signin"
                            className="flex items-center justify-center w-full py-3.5 text-sm font-bold text-white bg-white/5 hover:bg-white/10 rounded-xl transition-all border border-white/5"
                            onClick={() => setMobileOpen(false)}
                        >
                            Log In
                        </Link>
                        <Link
                            href="/auth/signup"
                            className="flex items-center justify-center w-full py-3.5 text-sm font-bold text-white bg-primary-600 hover:bg-primary-500 rounded-xl shadow-lg shadow-primary-900/20 transition-all"
                            onClick={() => setMobileOpen(false)}
                        >
                            Get Started
                        </Link>
                        <Link
                            href="/admin"
                            className="block text-center text-xs font-semibold text-slate-500 hover:text-accent-400 transition-colors mt-4"
                            onClick={() => setMobileOpen(false)}
                        >
                            Admin Hub
                        </Link>
                    </div>
                </div>
            </div>
        </nav>
    );
}
