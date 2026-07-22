"use client";

import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { X, GripVertical, Settings } from "lucide-react";

interface WorkflowNodeProps {
    id: string;
    label: string;
    type: "trigger" | "action";
    iconName?: string; // Basic string identifier for icon mapping in parent
    onRemove?: (id: string) => void;
}

export function WorkflowNode({ id, label, type, iconName, onRemove }: WorkflowNodeProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.3 : 1,
        zIndex: isDragging ? 999 : 1,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className="group relative flex flex-col items-center mb-8" // mb-8 for connecting line space
        >
            {/* The Node Card */}
            <div className="w-72 bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm hover:border-indigo-500 hover:shadow-md transition-all p-4 relative z-10">

                {/* Drag Handle */}
                <div
                    {...attributes}
                    {...listeners}
                    className="absolute left-2 top-1/2 -translate-y-1/2 p-2 cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-600 dark:hover:text-slate-400"
                >
                    <GripVertical className="w-4 h-4" />
                </div>

                {/* Content */}
                <div className="pl-8 pr-8 text-center">
                    <span className={`text-[10px] font-black uppercase tracking-wider mb-1 block ${type === 'trigger' ? 'text-amber-500' : 'text-indigo-500'
                        }`}>
                        {type}
                    </span>
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm truncate">
                        {label}
                    </h4>
                </div>

                {/* Remove Button */}
                <button
                    onClick={() => onRemove?.(id)}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-red-600"
                >
                    <X className="w-3 h-3" />
                </button>
            </div>

            {/* Connecting Line (Visual only, rendered below the node) */}
            <div className="w-0.5 h-8 bg-slate-300 dark:bg-slate-700 absolute top-full left-1/2 -translate-x-1/2 -z-0" />
        </div>
    );
}

// Visual overlay for when dragging a node inside the canvas (reordering)
export function WorkflowNodeOverlay({ label, type }: Omit<WorkflowNodeProps, "id">) {
    return (
        <div className="w-72 bg-white dark:bg-slate-900 border-2 border-indigo-500 rounded-2xl shadow-xl p-4 relative z-50 cursor-grabbing">
            <div className="pl-8 pr-8 text-center">
                <span className={`text-[10px] font-black uppercase tracking-wider mb-1 block ${type === 'trigger' ? 'text-amber-500' : 'text-indigo-500'
                    }`}>
                    {type}
                </span>
                <h4 className="font-bold text-slate-900 dark:text-white text-sm truncate">
                    {label}
                </h4>
            </div>
        </div>
    );
}
