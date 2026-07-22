"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useTheme } from "next-themes";

const data = [
    { name: "Do Not Honor", value: 450 },
    { name: "Insufficient Funds", value: 320 },
    { name: "Fraud Suspicion", value: 180 },
    { name: "Invalid Card", value: 120 },
    { name: "Gateway Timeout", value: 80 },
];

export function DeclineReasonChart() {
    const { theme } = useTheme();
    const isDark = theme === "dark";

    return (
        <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart layout="vertical" data={data} margin={{ top: 0, right: 30, left: 40, bottom: 0 }}>
                    <XAxis type="number" hide />
                    <YAxis
                        dataKey="name"
                        type="category"
                        width={120}
                        tick={{ fill: isDark ? "#a3a3a3" : "#64748b", fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                    />
                    <Tooltip
                        cursor={{ fill: 'transparent' }}
                        contentStyle={{
                            backgroundColor: isDark ? "#171717" : "#fff",
                            borderColor: isDark ? "#262626" : "#e2e8f0",
                            borderRadius: "12px",
                        }}
                    />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={20}>
                        {data.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={index === 0 ? "#ef4444" : "#f87171"} />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
