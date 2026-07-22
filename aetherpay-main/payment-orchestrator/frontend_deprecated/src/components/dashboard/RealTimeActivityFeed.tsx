"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    CreditCard,
    TrendingUp,
    AlertCircle,
    CheckCircle,
    XCircle,
    RefreshCw,
    DollarSign
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Activity {
    id: string;
    type: 'PAYMENT' | 'REFUND' | 'DISPUTE' | 'PSP_STATUS';
    status: 'SUCCESS' | 'FAILED' | 'PENDING';
    description: string;
    amount?: number;
    currency?: string;
    timestamp: Date;
}

export function RealTimeActivityFeed() {
    const [activities, setActivities] = useState<Activity[]>([]);
    const [isConnected, setIsConnected] = useState(false);

    useEffect(() => {
        // Connect to Server-Sent Events stream
        const eventSource = new EventSource("/api/live/stream");

        eventSource.onopen = () => {
            setIsConnected(true);
            console.log("Connected to live activity stream");
        };

        eventSource.onmessage = (event) => {
            try {
                const activity: Activity = JSON.parse(event.data);
                setActivities((prev) => [activity, ...prev].slice(0, 10)); // Keep last 10
            } catch (error) {
                console.error("Failed to parse activity:", error);
            }
        };

        eventSource.onerror = () => {
            setIsConnected(false);
            console.error("Lost connection to activity stream");
        };

        return () => {
            eventSource.close();
        };
    }, []);

    const getActivityIcon = (type: Activity['type'], status: Activity['status']) => {
        if (type === 'PAYMENT') {
            return status === 'SUCCESS' ? CheckCircle : status === 'FAILED' ? XCircle : RefreshCw;
        }
        if (type === 'REFUND') return DollarSign;
        if (type === 'DISPUTE') return AlertCircle;
        return TrendingUp;
    };

    const getActivityColor = (status: Activity['status']) => {
        switch (status) {
            case 'SUCCESS':
                return 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10';
            case 'FAILED':
                return 'border-rose-500 bg-rose-50 dark:bg-rose-500/10';
            case 'PENDING':
                return 'border-amber-500 bg-amber-50 dark:bg-amber-500/10';
            default:
                return 'border-slate-300 bg-slate-50 dark:bg-slate-800';
        }
    };

    const getIconColor = (status: Activity['status']) => {
        switch (status) {
            case 'SUCCESS':
                return 'text-emerald-600 dark:text-emerald-400';
            case 'FAILED':
                return 'text-rose-600 dark:text-rose-400';
            case 'PENDING':
                return 'text-amber-600 dark:text-amber-400';
            default:
                return 'text-slate-600 dark:text-slate-400';
        }
    };

    return (
        <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h3 className="text-xl font-black dark:text-white">Live Activity</h3>
                    <p className="text-sm text-slate-500">Real-time transaction stream</p>
                </div>
                <div className="flex items-center gap-2">
                    <div className={`h-2 w-2 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                    <span className="text-xs font-bold text-slate-500 uppercase">
                        {isConnected ? 'Live' : 'Disconnected'}
                    </span>
                </div>
            </div>

            <div className="space-y-2">
                <AnimatePresence mode="popLayout">
                    {activities.length === 0 ? (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="py-12 text-center text-sm text-slate-500"
                        >
                            <CreditCard className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                            Waiting for activity...
                        </motion.div>
                    ) : (
                        activities.map((activity, index) => {
                            const Icon = getActivityIcon(activity.type, activity.status);
                            return (
                                <motion.div
                                    key={activity.id}
                                    initial={{ opacity: 0, y: -20, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, x: -100, scale: 0.95 }}
                                    transition={{ delay: index * 0.05 }}
                                    className={`p-4 rounded-lg border-l-4 ${getActivityColor(activity.status)} transition-all hover:shadow-md`}
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-start gap-3 flex-1">
                                            <Icon className={`w-5 h-5 mt-0.5 ${getIconColor(activity.status)} ${activity.status === 'PENDING' ? 'animate-spin' : ''}`} />
                                            <div className="flex-1 min-w-0">
                                                <p className="font-bold text-sm text-slate-900 dark:text-white">
                                                    {activity.type.replace('_', ' ')}
                                                </p>
                                                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                                                    {activity.description}
                                                </p>
                                                {activity.amount && (
                                                    <p className="text-sm font-black text-slate-900 dark:text-white mt-1">
                                                        {activity.amount.toLocaleString()} {activity.currency}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        <span className="text-xs text-slate-400 whitespace-nowrap">
                                            {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                                        </span>
                                    </div>
                                </motion.div>
                            );
                        })
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
