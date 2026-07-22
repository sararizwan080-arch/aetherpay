"use client";

import React from "react";
import { useDraggable } from "@dnd-kit/core";
import { GripVertical } from "lucide-react";

interface DraggableSidebarItemProps {
    id: string;
    label: string;
    icon: React.ElementType; // Lucide icon
    type: "trigger" | "action";
}

export function DraggableSidebarItem({ id, label, icon: Icon, type }: DraggableSidebarItemProps) {
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
        id: id,
        data: {
            type: "sidebar-item",
            item: { id, label, type }
        }
    });

    const style = {
        opacity: isDragging ? 0.5 : 1,
    };

    return (
        <div
            ref={setNodeRef}
            {...listeners}
            {...attributes}
            style={style}
            className="p-3 mb-2 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center gap-3 hover:border-indigo-500 cursor-grab active:cursor-grabbing bg-white dark:bg-slate-900 shadow-sm transition-all group"
        >
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${type === 'trigger'
                    ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-600'
                    : 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600'
                }`}>
                <Icon className="w-4 h-4" />
            </div>
            <span className="text-sm font-bold text-slate-700 dark:text-slate-300 flex-1">{label}</span>
            <GripVertical className="w-4 h-4 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
    );
}

// Separate component for the drag overlay (pure visual, no dnd hooks)
export function SidebarItemOverlay({ label, icon: Icon, type }: Omit<DraggableSidebarItemProps, "id">) {
    return (
        <div className="p-3 w-64 border border-indigo-500 bg-white dark:bg-slate-900 rounded-xl flex items-center gap-3 shadow-xl scale-105 cursor-grabbing z-50">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${type === 'trigger'
                    ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-600'
                    : 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600'
                }`}>
                <Icon className="w-4 h-4" />
            </div>
            <span className="text-sm font-bold text-slate-900 dark:text-white">{label}</span>
        </div>
    );
}
