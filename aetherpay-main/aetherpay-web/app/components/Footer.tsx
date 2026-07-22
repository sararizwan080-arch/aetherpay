import Link from "next/link";
import Image from "next/image";

const footerLinks = {
    products: [
        { name: "Payment Orchestration", href: "/#features" },
        { name: "Smart Routing", href: "/#features" },
        { name: "Universal Vault", href: "/#features" },
        { name: "Checkout", href: "/#features" },
        { name: "Analytics", href: "/#features" },
        { name: "Fraud Protection", href: "/#features" },
    ],
    solutions: [
        { name: "Enterprise", href: "/#sectors" },
        { name: "E-commerce", href: "/#sectors" },
        { name: "SaaS & Subscriptions", href: "/#sectors" },
        { name: "Marketplaces", href: "/#sectors" },
        { name: "Gaming", href: "/#sectors" },
        { name: "Travel", href: "/#sectors" },
    ],
    developers: [
        { name: "Documentation", href: "/developers" },
        { name: "API Reference", href: "/developers" },
        { name: "SDKs", href: "/developers" },
        { name: "Webhooks", href: "/developers" },
        { name: "Changelog", href: "#" },
        { name: "Status", href: "#" },
    ],
    company: [
        { name: "About Us", href: "#" },
        { name: "Careers", href: "#" },
        { name: "Blog", href: "/resources" },
        { name: "Press", href: "/resources" },
        { name: "Partners", href: "#" },
        { name: "Contact", href: "#contact-us" },
    ],
    legal: [
        { name: "Privacy Policy", href: "/legal/privacy" },
        { name: "Terms of Service", href: "/legal/terms" },
        { name: "KYC/KYB Policy", href: "/legal/kyc-policy" },
        { name: "AML Policy", href: "/legal/aml-policy" },
        { name: "Cookie Policy", href: "/legal/cookies" },
        { name: "Security", href: "/legal/security" },
        { name: "Merchant Agreement", href: "/legal/merchant-agreement" },
    ],
};

const certifications = [
    {
        name: "PCI DSS Level 1",
        icon: (
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
        )
    },
    {
        name: "SOC 2 Type II",
        icon: (
            <svg className="w-3.5 h-3.5 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
        )
    },
    {
        name: "GDPR",
        icon: (
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
        )
    },
];

export default function Footer() {
    return (
        <footer className="bg-slate-950 border-t border-white/5 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-primary-900/5 to-transparent pointer-events-none" />

            {/* Main Footer */}
            <div className="max-w-7xl mx-auto px-6 py-20 relative z-10">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-12">
                    {/* Brand Column */}
                    <div className="col-span-2 lg:col-span-2">
                        <Link href="/" className="flex items-center gap-3 mb-8 group focus:outline-none">
                            <div className="relative">
                                <div className="absolute -inset-2 bg-gradient-to-r from-indigo-500/30 to-purple-500/30 rounded-xl blur-lg opacity-60 group-hover:opacity-100 transition-all duration-500" />
                                <Image
                                    src="/aetherpay-logo.png"
                                    alt="AetherPay"
                                    width={48}
                                    height={48}
                                    className="relative w-12 h-12 drop-shadow-[0_0_12px_rgba(129,140,248,0.5)]"
                                />
                            </div>
                            <span className="text-2xl font-black tracking-tighter">
                                <span className="text-white">Aether</span>
                                <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">Pay</span>
                            </span>
                        </Link>
                        <p className="text-base text-slate-500 mb-8 leading-relaxed font-medium max-w-xs">
                            The enterprise-grade infrastructure for global payment orchestration. Unify your stack, maximize revenue.
                        </p>

                        {/* Certifications */}
                        <div className="flex flex-wrap gap-3">
                            {certifications.map((cert) => (
                                <div
                                    key={cert.name}
                                    className="inline-flex items-center gap-2 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 bg-white/[0.03] rounded-full border border-white/5 hover:border-white/10 transition-colors"
                                >
                                    {cert.icon}
                                    <span>{cert.name}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Links Columns */}
                    <div>
                        <h4 className="text-[11px] font-black text-white mb-6 uppercase tracking-[0.2em]">Products</h4>
                        <ul className="space-y-4">
                            {footerLinks.products.map((link) => (
                                <li key={link.name}>
                                    <Link href={link.href} className="text-sm font-medium text-slate-500 hover:text-white transition-colors">
                                        {link.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div>
                        <h4 className="text-[11px] font-black text-white mb-6 uppercase tracking-[0.2em]">Solutions</h4>
                        <ul className="space-y-4">
                            {footerLinks.solutions.map((link) => (
                                <li key={link.name}>
                                    <Link href={link.href} className="text-sm font-medium text-slate-500 hover:text-white transition-colors">
                                        {link.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div>
                        <h4 className="text-[11px] font-black text-white mb-6 uppercase tracking-[0.2em]">Developers</h4>
                        <ul className="space-y-4">
                            {footerLinks.developers.map((link) => (
                                <li key={link.name}>
                                    <Link href={link.href} className="text-sm font-medium text-slate-500 hover:text-white transition-colors">
                                        {link.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div>
                        <h4 className="text-[11px] font-black text-white mb-6 uppercase tracking-[0.2em]">Company</h4>
                        <ul className="space-y-4">
                            {footerLinks.company.map((link) => (
                                <li key={link.name}>
                                    <Link href={link.href} className="text-sm font-medium text-slate-500 hover:text-white transition-colors">
                                        {link.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>

            {/* Bottom Bar */}
            <div className="border-t border-white/5 bg-slate-950/50 backdrop-blur-xl">
                <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex flex-col gap-2">
                        <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest font-mono">
                            © {new Date().getFullYear()} AETHERPAY INC. ALL RIGHTS RESERVED.
                        </div>
                        <div className="text-[9px] font-bold text-slate-600 uppercase tracking-widest max-w-md">
                            AetherPay is a registered Payment Service Provider (PSP) and Money Services Business (MSB).
                            Registered Office: London, UK. Financial conduct is subject to local regulatory frameworks (FCA/MiCA).
                        </div>
                    </div>

                    <div className="flex items-center gap-8">
                        {footerLinks.legal.slice(0, 3).map((link) => (
                            <Link key={link.name} href={link.href} className="text-[10px] font-black text-slate-600 hover:text-white transition-colors uppercase tracking-widest">
                                {link.name}
                            </Link>
                        ))}
                    </div>

                    {/* Social Links */}
                    <div className="flex items-center gap-6">
                        <a href="#" className="text-slate-600 hover:text-white transition-all transform hover:scale-110" aria-label="Twitter">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
                        </a>
                        <a href="#" className="text-slate-600 hover:text-white transition-all transform hover:scale-110" aria-label="LinkedIn">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>
                        </a>
                        <a href="#" className="text-slate-600 hover:text-white transition-all transform hover:scale-110" aria-label="GitHub">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" /></svg>
                        </a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
