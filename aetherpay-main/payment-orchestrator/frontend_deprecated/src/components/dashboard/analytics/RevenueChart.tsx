"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useTheme } from "next-themes";

const data = [
    { name: "Mon", revenue: 4000, failed: 240 },
    { name: "Tue", revenue: 3000, failed: 139 },
    { name: "Wed", revenue: 2000, failed: 980 },
    { name: "Thu", revenue: 2780, failed: 390 },
    { name: "Fri", revenue: 1890, failed: 480 },
    { name: "Sat", revenue: 2390, failed: 380 },
    { name: "Sun", revenue: 3490, failed: 430 },
];

export function RevenueChart() {
    const { theme } = useTheme();
    const isDark = theme === "dark";

    return (
        <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                        <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <XAxis
                        dataKey="name"
                        stroke={isDark ? "#525252" : "#94a3b8"}
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                    />
                    <YAxis
                        stroke={isDark ? "#525252" : "#94a3b8"}
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) => `$${value}`}
                    />
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "#262626" : "#e2e8f0"} />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: isDark ? "#171717" : "#fff",
                            borderColor: isDark ? "#262626" : "#e2e8f0",
                            borderRadius: "12px",
                            boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)"
                        }}
                        itemStyle={{ color: isDark ? "#fff" : "#0f172a" }}
                    />
                    <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#6366f1"
                        strokeWidth={3}
                        fillOpacity={1}
                        fill="url(#colorRevenue)"
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}
