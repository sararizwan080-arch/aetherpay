"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import {
    Search,
    CreditCard,
    Settings,
    FileText,
    Users,
    TrendingUp,
    Shield,
    Terminal,
    Zap,
    ArrowRight
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface CommandItem {
    id: string;
    label: string;
    description?: string;
    icon: any;
    action: () => void;
    category: string;
}

export function CommandPalette() {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const router = useRouter();

    // Keyboard shortcut: Cmd+K or Ctrl+K
    useEffect(() => {
        const down = (e: KeyboardEvent) => {
            if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                setOpen((open) => !open);
            }
        };

        document.addEventListener("keydown", down);
        return () => document.removeEventListener("keydown", down);
    }, []);

    const commands: CommandItem[] = [
        // Quick Actions
        {
            id: "new-payment",
            label: "New Payment",
            description: "Create a new payment transaction",
            icon: CreditCard,
            action: () => router.push("/dashboard/payments/new"),
            category: "Actions",
        },
        {
            id: "export-transactions",
            label: "Export Transactions",
            description: "Download transaction data as CSV",
            icon: FileText,
            action: () => router.push("/dashboard/transactions?export=true"),
            category: "Actions",
        },
        {
            id: "add-psp",
            label: "Add PSP Connection",
            description: "Connect a new payment service provider",
            icon: Zap,
            action: () => router.push("/dashboard/connections/new"),
            category: "Actions",
        },

        // Navigation
        {
            id: "nav-dashboard",
            label: "Dashboard",
            description: "Go to main dashboard",
            icon: TrendingUp,
            action: () => router.push("/dashboard"),
            category: "Navigation",
        },
        {
            id: "nav-transactions",
            label: "Transactions",
            description: "View all transactions",
            icon: CreditCard,
            action: () => router.push("/dashboard/transactions"),
            category: "Navigation",
        },
        {
            id: "nav-fraud",
            label: "Risk & Fraud",
            description: "Fraud detection and monitoring",
            icon: Shield,
            action: () => router.push("/dashboard/fraud"),
            category: "Navigation",
        },
        {
            id: "nav-developers",
            label: "Developers",
            description: "API keys and documentation",
            icon: Terminal,
            action: () => router.push("/dashboard/developers"),
            category: "Navigation",
        },
        {
            id: "nav-settings",
            label: "Settings",
            description: "Account and system settings",
            icon: Settings,
            action: () => router.push("/dashboard/settings"),
            category: "Navigation",
        },
    ];

    const filteredCommands = commands.filter((cmd) =>
        cmd.label.toLowerCase().includes(search.toLowerCase()) ||
        cmd.description?.toLowerCase().includes(search.toLowerCase())
    );

    const groupedCommands = filteredCommands.reduce((acc, cmd) => {
        if (!acc[cmd.category]) {
            acc[cmd.category] = [];
        }
        acc[cmd.category].push(cmd);
        return acc;
    }, {} as Record<string, CommandItem[]>);

    const handleSelect = useCallback((item: CommandItem) => {
        setOpen(false);
        setSearch("");
        item.action();
    }, []);

    return (
        <>
            {/* Trigger Button */}
            {/* Trigger Button */}
            {/* Trigger Button (Hybrid Style) */}
            {/* Trigger Button (Minimalist) */}
            <button
                onClick={() => setOpen(true)}
                className="w-full flex items-center gap-3 px-4 py-3 bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 hover:border-indigo-500/30 rounded-xl text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all group"
            >
                <Search className="w-5 h-5 group-hover:scale-110 transition-transform" />
                <span className="text-base font-semibold truncate">Search</span>
            </button>

            {/* Command Palette Modal */}
            <AnimatePresence>
                {open && (
                    <>
                        {/* Backdrop */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setOpen(false)}
                            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
                        />

                        {/* Command Dialog */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: -20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: -20 }}
                            className="fixed top-[20%] left-1/2 -translate-x-1/2 w-full max-w-2xl z-50"
                        >
                            <Command className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
                                <div className="flex items-center border-b border-slate-200 dark:border-slate-800 px-4">
                                    <Search className="w-5 h-5 text-slate-400 mr-3" />
                                    <Command.Input
                                        value={search}
                                        onValueChange={setSearch}
                                        placeholder="Type a command or search..."
                                        className="w-full py-4 bg-transparent border-none outline-none text-slate-900 dark:text-white placeholder:text-slate-400"
                                    />
                                    <kbd className="text-xs bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded border border-slate-300 dark:border-slate-700">
                                        ESC
                                    </kbd>
                                </div>

                                <Command.List className="max-h-[400px] overflow-y-auto p-2">
                                    <Command.Empty className="py-12 text-center text-sm text-slate-500">
                                        No results found.
                                    </Command.Empty>

                                    {Object.entries(groupedCommands).map(([category, items]) => (
                                        <Command.Group
                                            key={category}
                                            heading={category}
                                            className="mb-4"
                                        >
                                            <div className="px-2 py-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                                                {category}
                                            </div>
                                            {items.map((item) => (
                                                <Command.Item
                                                    key={item.id}
                                                    onSelect={() => handleSelect(item)}
                                                    className="flex items-center gap-3 px-3 py-3 rounded-lg cursor-pointer hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-colors group"
                                                >
                                                    <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 group-hover:bg-indigo-100 dark:group-hover:bg-indigo-500/20 transition-colors">
                                                        <item.icon className="w-4 h-4 text-slate-600 dark:text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400" />
                                                    </div>
                                                    <div className="flex-1">
                                                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                                                            {item.label}
                                                        </div>
                                                        {item.description && (
                                                            <div className="text-xs text-slate-500 dark:text-slate-400">
                                                                {item.description}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <ArrowRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                                                </Command.Item>
                                            ))}
                                        </Command.Group>
                                    ))}
                                </Command.List>

                                <div className="border-t border-slate-200 dark:border-slate-800 px-4 py-3 bg-slate-50 dark:bg-slate-900/50">
                                    <div className="flex items-center justify-between text-xs text-slate-500">
                                        <div className="flex items-center gap-4">
                                            <span className="flex items-center gap-1">
                                                <kbd className="bg-white dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700">↑↓</kbd>
                                                Navigate
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <kbd className="bg-white dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700">↵</kbd>
                                                Select
                                            </span>
                                        </div>
                                        <span>AetherPay Command Palette</span>
                                    </div>
                                </div>
                            </Command>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </>
    );
}
