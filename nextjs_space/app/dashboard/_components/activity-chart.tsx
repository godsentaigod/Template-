"use client";

import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from "recharts";

interface ChartProps {
  data: Array<{ date: string; completed: number; failed: number; total: number }>;
}

export default function ActivityChart({ data }: ChartProps) {
  const safeData = data?.length ? data : [
    { date: "Mon", completed: 0, failed: 0, total: 0 },
    { date: "Tue", completed: 0, failed: 0, total: 0 },
    { date: "Wed", completed: 0, failed: 0, total: 0 },
    { date: "Thu", completed: 0, failed: 0, total: 0 },
    { date: "Fri", completed: 0, failed: 0, total: 0 },
  ];

  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={safeData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
          <defs>
            <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="failedGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="date" tickLine={false} tick={{ fontSize: 10 }} />
          <YAxis tickLine={false} tick={{ fontSize: 10 }} />
          <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
          <Area type="monotone" dataKey="completed" stroke="#06b6d4" fill="url(#completedGrad)" strokeWidth={2} />
          <Area type="monotone" dataKey="failed" stroke="#ef4444" fill="url(#failedGrad)" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
