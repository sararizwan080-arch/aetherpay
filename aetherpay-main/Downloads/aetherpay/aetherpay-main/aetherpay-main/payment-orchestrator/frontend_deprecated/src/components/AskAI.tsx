"use client";

import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, X, Send, Bot, User, Loader2 } from "lucide-react";
import { useBranding } from "./providers/branding-provider";

interface Message {
    role: "user" | "ai";
    content: string;
    timestamp: Date;
}

export default function AskAI() {
    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState("");
    const [messages, setMessages] = useState<Message[]>([
        {
            role: "ai",
            content: "Hello! I'm the AetherPay Assistant. How can I help you with your payment orchestration today?",
            timestamp: new Date()
        }
    ]);
    const [loading, setLoading] = useState(false);
    const { primaryColor } = useBranding();
    const chatEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        if (isOpen) {
            scrollToBottom();
        }
    }, [messages, isOpen]);

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || loading) return;

        const userMsg: Message = {
            role: "user",
            content: input.trim(),
            timestamp: new Date()
        };

        setMessages(prev => [...prev, userMsg]);
        setInput("");
        setLoading(true);

        try {
            const response = await fetch("/api/ai/ask", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message: userMsg.content })
            });

            const data = await response.json();

            if (data.answer) {
                setMessages(prev => [...prev, {
                    role: "ai",
                    content: data.answer,
                    timestamp: new Date()
                }]);
            } else {
                throw new Error("No answer from AI");
            }
        } catch (error) {
            setMessages(prev => [...prev, {
                role: "ai",
                content: "I'm having trouble connecting to my knowledge base. Please try again in a moment.",
                timestamp: new Date()
            }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed bottom-6 right-6 z-50">
            {/* Toggle Button */}
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    style={{ backgroundColor: primaryColor }}
                    className="h-14 w-14 rounded-full shadow-2xl flex items-center justify-center text-white hover:scale-110 transition-transform duration-200 focus:outline-none"
                >
                    <MessageSquare className="h-6 w-6" />
                </button>
            )}

            {/* Chat Window */}
            {isOpen && (
                <div className="bg-white rounded-2xl shadow-2xl w-80 md:w-96 flex flex-col overflow-hidden border border-gray-100 animate-in slide-in-from-bottom-5 duration-300">
                    {/* Header */}
                    <div
                        style={{ backgroundColor: primaryColor }}
                        className="p-4 flex items-center justify-between text-white"
                    >
                        <div className="flex items-center gap-2">
                            <Bot className="h-5 w-5" />
                            <span className="font-bold">AetherPay Assistant</span>
                        </div>
                        <button
                            onClick={() => setIsOpen(false)}
                            className="hover:bg-white/20 p-1 rounded-full transition-colors"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    {/* Messages Body */}
                    <div className="flex-1 h-96 overflow-y-auto p-4 space-y-4 bg-gray-50/50">
                        {messages.map((msg, i) => (
                            <div
                                key={i}
                                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                            >
                                <div className={`flex gap-2 max-w-[85%] ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                                    <div className={`
                                        h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0
                                        ${msg.role === "ai" ? "bg-indigo-100 text-indigo-600" : "bg-gray-200 text-gray-600"}
                                    `}>
                                        {msg.role === "ai" ? <Bot className="h-4 w-4" /> : <User className="h-4 w-4" />}
                                    </div>
                                    <div className={`
                                        p-3 rounded-2xl text-sm shadow-sm
                                        ${msg.role === "ai"
                                            ? "bg-white text-gray-800 rounded-tl-none border border-gray-100"
                                            : "bg-indigo-600 text-white rounded-tr-none"}
                                    `}>
                                        {msg.content}
                                    </div>
                                </div>
                            </div>
                        ))}
                        {loading && (
                            <div className="flex justify-start">
                                <div className="flex gap-2">
                                    <div className="h-8 w-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center">
                                        <Bot className="h-4 w-4" />
                                    </div>
                                    <div className="bg-white p-3 rounded-2xl rounded-tl-none border border-gray-100 shadow-sm flex items-center gap-2">
                                        <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                                        <span className="text-sm text-gray-500 italic">Thinking...</span>
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={chatEndRef} />
                    </div>

                    {/* Input Area */}
                    <form onSubmit={handleSend} className="p-4 bg-white border-t">
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="Ask about routing, tokens, fees..."
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                className="w-full bg-gray-100 border-none rounded-xl py-2.5 pl-4 pr-10 text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                            />
                            <button
                                type="submit"
                                disabled={!input.trim() || loading}
                                style={{ color: primaryColor }}
                                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 disabled:opacity-30"
                            >
                                <Send className="h-5 w-5" />
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
