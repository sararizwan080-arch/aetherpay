"use client";

import React, { useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { ArrowLeft, Save, Play, Plus, Trash2 } from "lucide-react";
import {
    DndContext,
    DragOverlay,
    useSensor,
    useSensors,
    PointerSensor,
    KeyboardSensor,
    DragStartEvent,
    DragEndEvent,
    closestCenter,
    defaultDropAnimationSideEffects,
    DropAnimation
} from "@dnd-kit/core";
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { nanoid } from "nanoid";

import { DraggableSidebarItem, SidebarItemOverlay } from "@/components/workflow/DraggableSidebarItem";
import { WorkflowNode, WorkflowNodeOverlay } from "@/components/workflow/WorkflowNode";
import { CreditCard, ShieldAlert, CheckCircle, Globe, Mail, MessageSquare } from "lucide-react";

// --- Types ---
type NodeType = "trigger" | "action";

interface WorkflowNodeData {
    id: string;
    label: string;
    type: NodeType;
    iconName: string;
}

// --- Icons Mapping ---
const ICON_MAP: Record<string, React.ElementType> = {
    Stripe: CreditCard,
    PayPal: CreditCard,
    Adyen: CreditCard,
    "Anti-Fraud check": ShieldAlert,
    "3D Secure": ShieldAlert,
    "Send Email": Mail,
    "Slack Notify": MessageSquare,
    "Geo Check": Globe,
    "Allow": CheckCircle,
};

// --- Sidebar Items Config ---
const SIDEBAR_ITEMS = [
    { type: "trigger" as const, label: "Payment Created", icon: CreditCard, id: "trigger-payment-created" },
    { type: "action" as const, label: "Anti-Fraud check", icon: ShieldAlert, id: "action-fraud-check" },
    { type: "action" as const, label: "3D Secure", icon: ShieldAlert, id: "action-3ds" },
    { type: "action" as const, label: "Geo Check", icon: Globe, id: "action-geo" },
    { type: "action" as const, label: "Send Email", icon: Mail, id: "action-email" },
    { type: "action" as const, label: "Slack Notify", icon: MessageSquare, id: "action-slack" },
];

export default function WorkflowBuilderPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const templateId = searchParams.get("template");

    // --- State ---
    // Start with a default Trigger node if new
    const [nodes, setNodes] = useState<WorkflowNodeData[]>([
        { id: "start-node", label: "Payment Created", type: "trigger", iconName: "Stripe" }
    ]);
    const [activeId, setActiveId] = useState<string | null>(null);
    const [activeSidebarItem, setActiveSidebarItem] = useState<any>(null);

    // --- Sensors ---
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 5, // Prevent accidental drags
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    // --- Handlers ---

    const handleDragStart = (event: DragStartEvent) => {
        const { active } = event;
        setActiveId(active.id as string);

        // Check if dragging from sidebar
        if (active.data.current?.type === "sidebar-item") {
            setActiveSidebarItem(active.data.current.item);
        }
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;

        setActiveId(null);
        setActiveSidebarItem(null);

        if (!over) return;

        // 1. Dropping Sidebar Item -> Canvas
        if (active.data.current?.type === "sidebar-item") {
            const item = active.data.current.item;

            // Only add if dropped on the canvas area (we use the SortableContext ID or a wrapper ID)
            // For simplicity, if we drop strictly inside the list area or "canvas-droppable"

            const newNode: WorkflowNodeData = {
                id: nanoid(),
                label: item.label,
                type: item.type,
                iconName: item.label // simplified mapping
            };

            setNodes((prev) => [...prev, newNode]);
            return;
        }

        // 2. Reordering Canvas Items
        if (active.id !== over.id) {
            setNodes((items) => {
                const oldIndex = items.findIndex((i) => i.id === active.id);
                const newIndex = items.findIndex((i) => i.id === over.id);
                return arrayMove(items, oldIndex, newIndex);
            });
        }
    };

    const handleRemoveNode = (id: string) => {
        if (id === "start-node") return; // Prevent removing start node
        setNodes((prev) => prev.filter(n => n.id !== id));
    };

    const dropAnimation: DropAnimation = {
        sideEffects: defaultDropAnimationSideEffects({
            styles: {
                active: {
                    opacity: '0.5',
                },
            },
        }),
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
        >
            <div className="h-[calc(100vh-140px)] flex flex-col">
                {/* Toolbar */}
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => router.back()}
                            className="p-2 -ml-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-colors"
                        >
                            <ArrowLeft className="w-5 h-5 text-zinc-500" />
                        </button>
                        <div>
                            <h1 className="text-2xl font-black text-slate-900 dark:text-white">
                                New Workflow
                            </h1>
                            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                                {templateId ? `Starting from template: ${templateId}` : "Untitled Workflow"}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button className="px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-sm font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-2">
                            <Save className="w-4 h-4" /> Save Draft
                        </button>
                        <button className="px-6 py-2 bg-indigo-600 text-white rounded-xl text-sm font-black shadow-lg shadow-indigo-500/20 hover:scale-105 transition-transform flex items-center gap-2">
                            <Play className="w-4 h-4" /> Publish
                        </button>
                    </div>
                </div>

                {/* Builder Area */}
                <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden flex shadow-xl">

                    {/* Canvas Area (Center) */}
                    <div className="flex-1 bg-slate-50/50 dark:bg-black/20 p-8 relative flex flex-col items-center overflow-y-auto min-h-full">
                        <div className="w-full max-w-md pb-24">
                            <SortableContext
                                items={nodes.map(n => n.id)}
                                strategy={verticalListSortingStrategy}
                            >
                                {nodes.map((node, index) => (
                                    <React.Fragment key={node.id}>
                                        <WorkflowNode
                                            id={node.id}
                                            label={node.label}
                                            type={node.type}
                                            iconName={node.iconName}
                                            onRemove={handleRemoveNode}
                                        />
                                        {/* Add Node Placeholder Visual */}
                                        {index === nodes.length - 1 && (
                                            <div className="w-full flex justify-center mt-2 opacity-50 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-4">
                                                <p className="text-xs font-bold text-slate-400">Drop Action Here</p>
                                            </div>
                                        )}
                                    </React.Fragment>
                                ))}
                            </SortableContext>
                        </div>
                    </div>

                    {/* Right Sidebar */}
                    <div className="w-80 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col z-20 shadow-[-10px_0_30px_-10px_rgba(0,0,0,0.1)]">
                        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex gap-2">
                            <button className="flex-1 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-bold text-slate-900 dark:text-white">Components</button>
                            <button className="flex-1 py-1.5 text-slate-500 hover:text-slate-900 rounded-lg text-xs font-bold">Logic</button>
                        </div>
                        <div className="p-4 flex-1 overflow-y-auto">
                            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-4">Triggers</p>
                            {SIDEBAR_ITEMS.filter(i => i.type === 'trigger').map(item => (
                                <DraggableSidebarItem
                                    key={item.id}
                                    id={item.id}
                                    label={item.label}
                                    type={item.type}
                                    icon={item.icon}
                                />
                            ))}

                            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-4 mt-6">Actions</p>
                            {SIDEBAR_ITEMS.filter(i => i.type === 'action').map(item => (
                                <DraggableSidebarItem
                                    key={item.id}
                                    id={item.id}
                                    label={item.label}
                                    type={item.type}
                                    icon={item.icon}
                                />
                            ))}
                        </div>
                    </div>
                </div>

                {/* Drag Overlay */}
                <DragOverlay dropAnimation={dropAnimation}>
                    {activeSidebarItem ? (
                        <SidebarItemOverlay
                            label={activeSidebarItem.label}
                            type={activeSidebarItem.type}
                            icon={SIDEBAR_ITEMS.find(i => i.label === activeSidebarItem.label)?.icon || Globe}
                        />
                    ) : activeId ? (
                        <WorkflowNodeOverlay
                            label={nodes.find(n => n.id === activeId)?.label || ""}
                            type={nodes.find(n => n.id === activeId)?.type || "action"}
                        />
                    ) : null}
                </DragOverlay>
            </div>
        </DndContext>
    );
}
