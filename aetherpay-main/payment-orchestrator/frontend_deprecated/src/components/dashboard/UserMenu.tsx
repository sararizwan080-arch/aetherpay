"use client";

import { Fragment, useState, useRef, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
    User,
    Settings,
    CreditCard,
    LogOut,
    ChevronDown,
    Terminal,
    Sparkles
} from "lucide-react";

export default function UserMenu() {
    const { data: session } = useSession();
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    // Close on click outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const userInitial = session?.user?.name?.[0]?.toUpperCase() || 'U';

    return (
        <div className="relative" ref={menuRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-3 p-1.5 pr-3 rounded-full hover:bg-slate-100 dark:hover:bg-white/5 transition-colors group outline-none"
            >
                <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-indigo-500 to-violet-500 p-[2px]">
                    <div className="h-full w-full rounded-full bg-white dark:bg-slate-900 flex items-center justify-center">
                        <span className="font-bold text-sm text-indigo-500">{userInitial}</span>
                    </div>
                </div>
                <div className="hidden md:block text-left">
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200 leading-none">
                        {session?.user?.name || "Merchant"}
                    </p>
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ duration: 0.1 }}
                        className="absolute right-0 top-full mt-2 w-64 origin-top-right rounded-2xl bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-white/10 shadow-xl shadow-slate-200/50 dark:shadow-black/50 overflow-hidden z-50 ring-1 ring-black/5"
                    >
                        {/* Header */}
                        <div className="p-4 border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/5">
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold">
                                    {userInitial}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                        {session?.user?.name || "Merchant Account"}
                                    </p>
                                    <p className="text-xs font-medium text-slate-400 truncate">
                                        {session?.user?.email || "admin@aetherpay.com"}
                                    </p>
                                    <div className="flex items-center gap-1.5 mt-1.5">
                                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-500">Live Mode</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Items */}
                        <div className="p-2 space-y-1">
                            <MenuItem href="/dashboard/settings" icon={User} label="My Profile" />
                            <MenuItem href="/dashboard/settings" icon={Settings} label="Global Settings" />
                            <MenuItem href="/dashboard/billing" icon={CreditCard} label="Billing & usage" />
                            <MenuItem href="/dashboard/developers" icon={Terminal} label="API Keys" />

                            <div className="my-2 border-t border-slate-100 dark:border-white/5 mx-2" />

                            <MenuItem
                                href="#"
                                icon={Sparkles}
                                label="Upgrade Plan"
                                className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 text-indigo-600 dark:text-indigo-400 hover:from-indigo-500/20 hover:to-purple-500/20"
                            />

                            <div className="my-2 border-t border-slate-100 dark:border-white/5 mx-2" />

                            <button
                                onClick={() => signOut()}
                                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                            >
                                <LogOut className="w-4 h-4" />
                                Sign Out
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

function MenuItem({ href, icon: Icon, label, className = "" }: { href: string, icon: any, label: string, className?: string }) {
    return (
        <Link
            href={href}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white transition-colors ${className}`}
        >
            <Icon className="w-4 h-4" />
            {label}
        </Link>
    );
}
