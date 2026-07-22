"use client";

import React, { useState, useRef, useEffect } from "react";
import {
    MessageSquare,
    X,
    Send,
    Sparkles,
    User,
    Loader2,
    Zap,
    ShieldCheck,
    TrendingUp,
    ChevronRight
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface Message {
    role: "user" | "ai";
    content: string;
    actionItems?: { label: string; action: string; type: 'OPTIMIZE' | 'SECURITY' | 'ALERT' }[];
}

export default function AIAssistant() {
    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState("");
    const [messages, setMessages] = useState<Message[]>([
        {
            role: "ai",
            content: "Welcome to the Command Center. I'm AetherPay AI. I'm monitoring your orchestration mesh in real-time. How can I assist?",
        }
    ]);
    const [loading, setLoading] = useState(false);
    const chatEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        if (isOpen) scrollToBottom();
    }, [messages, isOpen]);

    const handleSend = async (e?: React.FormEvent, presetQuery?: string) => {
        e?.preventDefault();
        const query = presetQuery || input.trim();
        if (!query || loading) return;

        const userMsg: Message = { role: "user", content: query };
        setMessages(prev => [...prev, userMsg]);
        setInput("");
        setLoading(true);

        try {
            const response = await fetch("/api/ai/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ query: userMsg.content })
            });

            const data = await response.json();
            setMessages(prev => [...prev, {
                role: "ai",
                content: data.message,
                actionItems: data.actionItems
            }]);
        } catch (error) {
            setMessages(prev => [...prev, {
                role: "ai",
                content: "Internal mesh error. I'm unable to reach the intelligence layer at this moment.",
            }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed bottom-8 right-8 z-[100]">
            <AnimatePresence>
                {!isOpen && (
                    <motion.button
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        onClick={() => setIsOpen(true)}
                        className="h-16 w-16 rounded-2xl premium-gradient shadow-2xl flex items-center justify-center text-white hover:scale-110 active:scale-95 transition-all duration-200"
                    >
                        <Sparkles className="h-7 w-7" />
                        <div className="absolute -top-1 -right-1 h-4 w-4 bg-emerald-500 rounded-full border-2 border-white dark:border-slate-900 animate-pulse" />
                    </motion.button>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 100, scale: 0.9, filter: "blur(10px)" }}
                        animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                        exit={{ opacity: 0, y: 100, scale: 0.9, filter: "blur(10px)" }}
                        className="glass shadow-[0_32px_64px_-16px_rgba(0,0,0,0.2)] dark:shadow-[0_32px_64px_-16px_rgba(0,0,0,0.8)] w-[400px] h-[600px] rounded-[32px] flex flex-col overflow-hidden border border-white/20 dark:border-slate-800/50"
                    >
                        {/* Header */}
                        <div className="p-6 flex items-center justify-between border-b border-white/10 dark:border-slate-800/50 bg-white/40 dark:bg-slate-900/40 backdrop-blur-md">
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-xl premium-gradient flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
                                    <Sparkles className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-black dark:text-white uppercase tracking-widest">AetherPay AI</h3>
                                    <div className="flex items-center gap-1.5">
                                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">Systems Nominal</span>
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-400"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Messages Area */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-6 no-scrollbar bg-slate-50/30 dark:bg-slate-950/30">
                            {messages.map((msg, i) => (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    key={i}
                                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                                >
                                    <div className={`flex gap-3 max-w-[85%] ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                                        <div className={`
                                            h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 shadow-sm
                                            ${msg.role === "ai" ? "premium-gradient text-white" : "bg-slate-200 dark:bg-slate-800 text-slate-600"}
                                        `}>
                                            {msg.role === "ai" ? <Sparkles className="h-4 w-4" /> : <User className="h-4 w-4" />}
                                        </div>
                                        <div className="space-y-3">
                                            <div className={`
                                                p-4 rounded-2xl text-sm leading-relaxed
                                                ${msg.role === "ai"
                                                    ? "bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 shadow-sm border border-slate-100 dark:border-slate-800"
                                                    : "bg-indigo-600 text-white shadow-lg shadow-indigo-500/10"}
                                            `}>
                                                {msg.content}
                                            </div>

                                            {/* Action Items */}
                                            {msg.actionItems && msg.actionItems.length > 0 && (
                                                <div className="flex flex-wrap gap-2">
                                                    {msg.actionItems.map((item, idx) => (
                                                        <button
                                                            key={idx}
                                                            onClick={() => handleSend(undefined, item.label)}
                                                            className={`
                                                                flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all hover:scale-105 active:scale-95
                                                                ${item.type === 'OPTIMIZE' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10' :
                                                                    item.type === 'SECURITY' ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/10' :
                                                                        'bg-amber-50 text-amber-600 dark:bg-amber-500/10'}
                                                            `}
                                                        >
                                                            {item.type === 'OPTIMIZE' ? <TrendingUp className="w-3 h-3" /> :
                                                                item.type === 'SECURITY' ? <ShieldCheck className="w-3 h-3" /> :
                                                                    <Zap className="w-3 h-3" />}
                                                            {item.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                            {loading && (
                                <div className="flex justify-start">
                                    <div className="flex gap-3">
                                        <div className="h-8 w-8 rounded-lg premium-gradient text-white flex items-center justify-center animate-pulse">
                                            <Sparkles className="h-4 w-4" />
                                        </div>
                                        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-center gap-3 shadow-sm">
                                            <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
                                            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Scanning Mesh...</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                            <div ref={chatEndRef} />
                        </div>

                        {/* Input Area */}
                        <div className="p-6 bg-white/40 dark:bg-slate-900/40 backdrop-blur-md border-t border-white/10 dark:border-slate-800/50">
                            <form
                                onSubmit={handleSend}
                                className="relative group"
                            >
                                <input
                                    type="text"
                                    placeholder="Query orchestration mesh..."
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    className="w-full bg-white dark:bg-slate-950 border-2 border-slate-100 dark:border-slate-800 rounded-2xl py-4 pl-5 pr-14 text-sm font-bold focus:border-indigo-500 transition-all outline-none dark:text-white dark:placeholder-slate-600"
                                />
                                <button
                                    type="submit"
                                    disabled={!input.trim() || loading}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 flex items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-500/20 disabled:opacity-0 transition-all hover:bg-indigo-700 active:scale-95"
                                >
                                    <ChevronRight className="h-5 w-5" />
                                </button>
                            </form>
                            <p className="mt-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">
                                AetherPay Intelligence Layer • Latency 142ms
                            </p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
