"use client";

import { useState } from "react";

interface CodeBlockProps {
    code: string;
    language: string;
    filename?: string;
}

export default function CodeBlock({ code, language, filename }: CodeBlockProps) {
    const [copied, setCopied] = useState(false);

    const copyToClipboard = () => {
        navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="group relative rounded-2xl overflow-hidden glass-card border border-white/10 bg-slate-950/50 my-8">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-white/[0.02]">
                <div className="flex items-center gap-3">
                    <div className="flex gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full bg-slate-800" />
                        <div className="w-2.5 h-2.5 rounded-full bg-slate-800" />
                        <div className="w-2.5 h-2.5 rounded-full bg-slate-800" />
                    </div>
                    {filename && (
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">
                            {filename}
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-4">
                    <span className="text-[10px] font-black text-primary-400 uppercase tracking-widest">
                        {language}
                    </span>
                    <button
                        onClick={copyToClipboard}
                        className="p-1.5 transition-all duration-200 hover:bg-white/10 rounded-lg group/copy focus:outline-none"
                        title="Copy code"
                    >
                        {copied ? (
                            <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                        ) : (
                            <svg className="w-4 h-4 text-slate-500 group-hover/copy:text-slate-300 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                        )}
                    </button>
                </div>
            </div>

            {/* Code Area */}
            <div className="p-6 overflow-x-auto font-mono text-sm leading-relaxed scrollbar-hide">
                <pre className="text-slate-300">
                    <code className="block">
                        {code.trim().split('\n').map((line, i) => (
                            <div key={i} className="flex gap-8 group/line min-w-max">
                                <span className="w-8 shrink-0 text-slate-700 text-right select-none group-hover/line:text-slate-500 transition-colors">
                                    {i + 1}
                                </span>
                                <span className="pr-4">{line || ' '}</span>
                            </div>
                        ))}
                    </code>
                </pre>
            </div>

            {/* Subtle Gradient Shadow */}
            <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-primary-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
    );
}
