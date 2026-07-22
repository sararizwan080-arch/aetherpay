"use client";

import { DndContext, closestCenter, DragEndEvent } from "@dnd-kit/core";
import {
    SortableContext,
    verticalListSortingStrategy,
    useSortable
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Trash2, Edit, ToggleLeft, ToggleRight } from "lucide-react";
import { motion } from "framer-motion";

interface RoutingRule {
    id: string;
    name: string;
    priority: number;
    active: boolean;
    conditions: any[];
    targetPspId: string;
    targetPspName?: string;
}

interface DragDropRoutingBuilderProps {
    rules: RoutingRule[];
    onReorder: (activeId: string, overId: string) => void;
    onToggle: (id: string) => void;
    onEdit: (id: string) => void;
    onDelete: (id: string) => void;
}

function SortableRule({
    rule,
    onToggle,
    onEdit,
    onDelete
}: {
    rule: RoutingRule;
    onToggle: (id: string) => void;
    onEdit: (id: string) => void;
    onDelete: (id: string) => void;
}) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: rule.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`glass-card p-6 cursor-move hover:shadow-lg transition-all ${isDragging ? 'shadow-2xl scale-105' : ''}`}
        >
            <div className="flex items-center justify-between gap-4">
                {/* Drag Handle */}
                <div
                    {...attributes}
                    {...listeners}
                    className="cursor-grab active:cursor-grabbing p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                    <GripVertical className="h-5 w-5 text-slate-400" />
                </div>

                {/* Rule Info */}
                <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-black dark:text-white">{rule.name}</h3>
                        <span className={`px-2 py-0.5 text-xs font-black uppercase tracking-wider rounded-full ${rule.active
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                                : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                            }`}>
                            {rule.active ? 'Active' : 'Paused'}
                        </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                        <span className="text-slate-500">
                            Priority: <span className="font-bold text-slate-900 dark:text-white">{rule.priority}</span>
                        </span>
                        <span className="text-slate-500">•</span>
                        <span className="text-slate-500">
                            Routes to: <span className="font-bold text-indigo-600 dark:text-indigo-400">{rule.targetPspName || 'PSP'}</span>
                        </span>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => onToggle(rule.id)}
                        className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                        title={rule.active ? 'Pause rule' : 'Activate rule'}
                    >
                        {rule.active ? (
                            <ToggleRight className="h-5 w-5 text-emerald-600" />
                        ) : (
                            <ToggleLeft className="h-5 w-5 text-slate-400" />
                        )}
                    </button>
                    <button
                        onClick={() => onEdit(rule.id)}
                        className="p-2 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-lg transition-colors"
                        title="Edit rule"
                    >
                        <Edit className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                    </button>
                    <button
                        onClick={() => onDelete(rule.id)}
                        className="p-2 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition-colors"
                        title="Delete rule"
                    >
                        <Trash2 className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                    </button>
                </div>
            </div>
        </div>
    );
}

export function DragDropRoutingBuilder({
    rules,
    onReorder,
    onToggle,
    onEdit,
    onDelete,
}: DragDropRoutingBuilderProps) {
    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;

        if (over && active.id !== over.id) {
            onReorder(active.id as string, over.id as string);
        }
    };

    return (
        <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={rules.map(r => r.id)} strategy={verticalListSortingStrategy}>
                <div className="space-y-4">
                    {rules.length === 0 ? (
                        <div className="glass-card p-12 text-center">
                            <div className="bg-slate-100 dark:bg-slate-800 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                                <GripVertical className="h-8 w-8 text-slate-400" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                                No routing rules yet
                            </h3>
                            <p className="text-sm text-slate-500">
                                Create your first rule to start routing payments intelligently
                            </p>
                        </div>
                    ) : (
                        rules.map((rule) => (
                            <SortableRule
                                key={rule.id}
                                rule={rule}
                                onToggle={onToggle}
                                onEdit={onEdit}
                                onDelete={onDelete}
                            />
                        ))
                    )}
                </div>
            </SortableContext>
        </DndContext>
    );
}
