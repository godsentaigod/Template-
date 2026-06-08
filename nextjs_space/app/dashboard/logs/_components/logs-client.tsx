"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Activity, Filter, RefreshCw, Info, AlertTriangle, XCircle, Bug } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import dynamic from "next/dynamic";

const LogChart = dynamic(() => import("./log-chart"), { ssr: false, loading: () => <div className="h-[200px] bg-muted/30 rounded-lg animate-pulse" /> });

const levelIcons: Record<string, any> = { info: Info, warn: AlertTriangle, error: XCircle, debug: Bug };
const levelColors: Record<string, string> = {
  info: "bg-blue-500/10 text-blue-500",
  warn: "bg-amber-500/10 text-amber-500",
  error: "bg-red-500/10 text-red-500",
  debug: "bg-gray-500/10 text-gray-500",
};

export default function LogsClient() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [levelFilter, setLevelFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const fetchLogs = () => {
    setLoading(true);
    let params = "?limit=200";
    if (levelFilter !== "all") params += `&level=${levelFilter}`;
    if (categoryFilter !== "all") params += `&category=${categoryFilter}`;
    fetch(`/api/logs${params}`).then((r) => r.json()).then(setLogs).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => { fetchLogs(); }, [levelFilter, categoryFilter]);

  const logsByLevel = (logs ?? []).reduce((acc: Record<string, number>, l: any) => {
    const level = l?.level ?? "info";
    acc[level] = (acc[level] ?? 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const chartData = Object.entries(logsByLevel ?? {}).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Activity Logs</h1>
          <p className="text-muted-foreground text-sm mt-1">Monitor all system activity and agent operations</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchLogs}>
          <RefreshCw className="h-4 w-4 mr-1" /> Refresh
        </Button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <CardTitle className="text-base">Log Distribution</CardTitle>
              <div className="flex-1" />
              <Select value={levelFilter} onValueChange={setLevelFilter}>
                <SelectTrigger className="w-[110px] h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["all", "info", "warn", "error", "debug"].map((l: string) => (
                    <SelectItem key={l} value={l}>{l === "all" ? "All Levels" : l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[120px] h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["all", "system", "agent", "task", "git", "deploy", "email", "browser", "file"].map((c: string) => (
                    <SelectItem key={c} value={c}>{c === "all" ? "All Categories" : c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <LogChart data={chartData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {["info", "warn", "error", "debug"].map((level: string) => {
              const Icon = levelIcons[level] ?? Info;
              return (
                <div key={level} className="flex items-center gap-3">
                  <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${levelColors[level] ?? "bg-muted"}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium capitalize">{level}</p>
                  </div>
                  <span className="font-mono text-sm font-bold">{logsByLevel?.[level] ?? 0}</span>
                </div>
              );
            })}
            <div className="pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total</span>
                <span className="font-mono text-sm font-bold">{logs?.length ?? 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="max-h-[500px] overflow-y-auto">
            {loading ? (
              <div className="p-6 text-center text-muted-foreground">Loading...</div>
            ) : (logs?.length ?? 0) === 0 ? (
              <div className="p-6 text-center text-muted-foreground">No logs found</div>
            ) : (
              <table className="w-full">
                <thead className="sticky top-0 bg-card">
                  <tr className="border-b border-border">
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">Level</th>
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">Category</th>
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">Message</th>
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {(logs ?? []).map((log: any) => {
                    const Icon = levelIcons[log?.level] ?? Info;
                    return (
                      <tr key={log?.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                        <td className="p-3">
                          <Badge className={`text-[10px] ${levelColors[log?.level] ?? ""}`}>{log?.level ?? "info"}</Badge>
                        </td>
                        <td className="p-3">
                          <span className="text-xs text-muted-foreground">{log?.category ?? "system"}</span>
                        </td>
                        <td className="p-3">
                          <p className="text-sm truncate max-w-[400px]">{log?.message ?? ""}</p>
                          {log?.agent?.name && <span className="text-xs text-muted-foreground">Agent: {log.agent.name}</span>}
                        </td>
                        <td className="p-3">
                          <span className="text-xs text-muted-foreground font-mono">
                            {log?.createdAt ? new Date(log.createdAt).toLocaleString() : ""}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
