"use client";

import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from "recharts";

const colors: Record<string, string> = {
  info: "#60B5FF",
  warn: "#FF9149",
  error: "#FF6363",
  debug: "#A19AD3",
};

export default function LogChart({ data }: { data: Array<{ name: string; value: number }> }) {
  const safeData = data?.length ? data : [{ name: "info", value: 0 }];
  return (
    <div className="h-[200px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={safeData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
          <XAxis dataKey="name" tickLine={false} tick={{ fontSize: 10 }} />
          <YAxis tickLine={false} tick={{ fontSize: 10 }} />
          <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
          <Bar dataKey="value" radius={[4, 4, 0, 0]}>
            {(safeData ?? []).map((entry: any, index: number) => (
              <Cell key={index} fill={colors[entry?.name] ?? "#60B5FF"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
