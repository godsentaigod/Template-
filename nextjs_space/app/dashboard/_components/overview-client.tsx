"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Bot, ListTodo, FolderOpen, Activity, GitBranch, Rocket,
  TrendingUp, Clock, CheckCircle2, AlertCircle, Plus, ArrowRight
} from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import dynamic from "next/dynamic";

const ActivityChart = dynamic(() => import("./activity-chart"), { ssr: false, loading: () => <div className="h-[250px] bg-muted/30 rounded-lg animate-pulse" /> });

interface Stats {
  agents: number;
  tasks: number;
  completedTasks: number;
  failedTasks: number;
  pendingTasks: number;
  runningTasks: number;
  files: number;
  recentLogs: Array<any>;
  tasksByDay: Array<any>;
}

export default function OverviewClient() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then((r) => r.json())
      .then((d) => setStats(d))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const statCards = [
    { label: "Active Agents", value: stats?.agents ?? 0, icon: Bot, color: "text-cyan-500", bg: "bg-cyan-500/10" },
    { label: "Total Tasks", value: stats?.tasks ?? 0, icon: ListTodo, color: "text-violet-500", bg: "bg-violet-500/10" },
    { label: "Completed", value: stats?.completedTasks ?? 0, icon: CheckCircle2, color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { label: "Files", value: stats?.files ?? 0, icon: FolderOpen, color: "text-amber-500", bg: "bg-amber-500/10" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Command Center</h1>
          <p className="text-muted-foreground text-sm mt-1">Autonomous project management overview</p>
        </div>
        <Link href="/dashboard/tasks">
          <Button size="sm" className="bg-cyan-600 hover:bg-cyan-700">
            <Plus className="h-4 w-4 mr-1" /> New Task
          </Button>
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s: any, i: number) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <Card className="hover:shadow-lg transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className={`h-9 w-9 rounded-lg ${s.bg} flex items-center justify-center`}>
                    <s.icon className={`h-4 w-4 ${s.color}`} />
                  </div>
                  <TrendingUp className="h-3 w-3 text-muted-foreground" />
                </div>
                <AnimatedCounter value={s.value} loading={loading} />
                <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Charts and Recent Activity */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="h-4 w-4 text-cyan-500" />
              Task Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ActivityChart data={stats?.tasksByDay ?? []} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4 text-violet-500" />
              Recent Logs
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(stats?.recentLogs ?? [])?.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-6">No activity yet</p>
            )}
            {(stats?.recentLogs ?? [])?.slice(0, 6)?.map((log: any) => (
              <div key={log?.id} className="flex items-start gap-3 text-sm">
                <div className={`h-2 w-2 rounded-full mt-1.5 shrink-0 ${
                  log?.level === "error" ? "bg-red-500" :
                  log?.level === "warn" ? "bg-amber-500" : "bg-emerald-500"
                }`} />
                <div className="min-w-0">
                  <p className="truncate text-foreground">{log?.message ?? ""}</p>
                  <p className="text-xs text-muted-foreground">{log?.category ?? "system"}</p>
                </div>
              </div>
            ))}
            {(stats?.recentLogs?.length ?? 0) > 0 && (
              <Link href="/dashboard/logs" className="text-xs text-cyan-500 hover:text-cyan-400 flex items-center gap-1">
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Manage Agents", desc: "Configure AI workforce", icon: Bot, href: "/dashboard/agents", color: "text-cyan-500" },
          { label: "Git Operations", desc: "Commit and push code", icon: GitBranch, href: "/dashboard/git", color: "text-violet-500" },
          { label: "Deployments", desc: "Deploy to cloud", icon: Rocket, href: "/dashboard/deploy", color: "text-emerald-500" },
          { label: "Environment", desc: "Configure variables", icon: Activity, href: "/dashboard/config", color: "text-amber-500" },
        ].map((action: any, i: number) => (
          <motion.div
            key={action.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + i * 0.05 }}
          >
            <Link href={action.href}>
              <Card className="hover:shadow-lg hover:bg-muted/30 transition-all cursor-pointer group">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center group-hover:bg-muted/50 transition-colors">
                    <action.icon className={`h-5 w-5 ${action.color}`} />
                  </div>
                  <div>
                    <p className="font-medium text-sm">{action.label}</p>
                    <p className="text-xs text-muted-foreground">{action.desc}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 ml-auto text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </CardContent>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function AnimatedCounter({ value, loading }: { value: number; loading: boolean }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (loading) return;
    const duration = 600;
    const start = performance.now();
    const animate = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      setDisplay(Math.floor(progress * value));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [value, loading]);
  return <p className="text-2xl font-bold font-display tracking-tight">{loading ? "-" : display}</p>;
}
