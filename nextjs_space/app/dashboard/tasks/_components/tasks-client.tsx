"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import {
  ListTodo, Plus, Play, Square, Trash2, ChevronDown, Bot,
  CheckCircle2, XCircle, Clock, Loader2, Filter
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";

const statusColors: Record<string, string> = {
  pending: "bg-amber-500/10 text-amber-500",
  running: "bg-blue-500/10 text-blue-500",
  completed: "bg-emerald-500/10 text-emerald-500",
  failed: "bg-red-500/10 text-red-500",
  cancelled: "bg-gray-500/10 text-gray-500",
};

const statusIcons: Record<string, any> = {
  pending: Clock,
  running: Loader2,
  completed: CheckCircle2,
  failed: XCircle,
  cancelled: Square,
};

export default function TasksClient() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  const [executingId, setExecutingId] = useState<string | null>(null);
  const [streamOutput, setStreamOutput] = useState("");
  const [showOutput, setShowOutput] = useState<string | null>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  const [form, setForm] = useState({ title: "", description: "", type: "general", agentId: "", input: "", priority: 0 });

  const fetchTasks = () => {
    const params = filter !== "all" ? `?status=${filter}` : "";
    fetch(`/api/tasks${params}`).then((r) => r.json()).then(setTasks).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => {
    fetch("/api/agents").then((r) => r.json()).then(setAgents).catch(() => {});
  }, []);

  useEffect(() => { fetchTasks(); }, [filter]);

  const createTask = async () => {
    try {
      await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, agentId: form.agentId || null }),
      });
      toast.success("Task created");
      setDialogOpen(false);
      setForm({ title: "", description: "", type: "general", agentId: "", input: "", priority: 0 });
      fetchTasks();
    } catch {
      toast.error("Failed to create task");
    }
  };

  const executeTask = async (taskId: string) => {
    setExecutingId(taskId);
    setStreamOutput("");
    setShowOutput(taskId);
    try {
      const response = await fetch("/api/tasks/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId }),
      });
      if (!response?.ok) {
        toast.error("Execution failed");
        setExecutingId(null);
        return;
      }
      const reader = response?.body?.getReader();
      const decoder = new TextDecoder();
      let partialRead = "";
      while (true) {
        const { done, value } = (await reader?.read()) ?? { done: true, value: undefined };
        if (done) break;
        partialRead += decoder.decode(value, { stream: true });
        const lines = partialRead.split("\n");
        partialRead = lines?.pop() ?? "";
        for (const line of lines ?? []) {
          if (line?.startsWith("data: ")) {
            try {
              const parsed = JSON.parse(line.slice(6));
              if (parsed?.status === "streaming") {
                setStreamOutput(parsed?.partial ?? "");
              } else if (parsed?.status === "completed") {
                setStreamOutput(parsed?.output ?? "");
                toast.success("Task completed");
              }
            } catch {}
          }
        }
      }
    } catch (err: any) {
      toast.error("Execution error");
    } finally {
      setExecutingId(null);
      fetchTasks();
    }
  };

  const deleteTask = async (id: string) => {
    await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    toast.success("Task deleted");
    fetchTasks();
  };

  useEffect(() => {
    if (outputRef?.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [streamOutput]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Task Queue</h1>
          <p className="text-muted-foreground text-sm mt-1">Create and execute tasks with AI agents</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-cyan-600 hover:bg-cyan-700"><Plus className="h-4 w-4 mr-1" /> New Task</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Create Task</DialogTitle></DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label>Title</Label>
                <Input value={form.title} onChange={(e: any) => setForm({ ...form, title: e?.target?.value })} placeholder="Task title" className="mt-1" />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea value={form.description} onChange={(e: any) => setForm({ ...form, description: e?.target?.value })} rows={3} placeholder="What should be done..." className="mt-1" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Type</Label>
                  <Select value={form.type} onValueChange={(v: string) => setForm({ ...form, type: v })}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["general", "code", "deploy", "browse", "email", "git"].map((t: string) => (
                        <SelectItem key={t} value={t}>{t}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Assign Agent</Label>
                  <Select value={form.agentId} onValueChange={(v: string) => setForm({ ...form, agentId: v })}>
                    <SelectTrigger className="mt-1"><SelectValue placeholder="Optional" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {(agents ?? []).map((a: any) => <SelectItem key={a?.id} value={a?.id}>{a?.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Input / Context</Label>
                <Textarea value={form.input} onChange={(e: any) => setForm({ ...form, input: e?.target?.value })} rows={3} placeholder="Additional context..." className="mt-1 font-mono text-sm" />
              </div>
              <Button onClick={createTask} className="w-full">Create Task</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {["all", "pending", "running", "completed", "failed"].map((f: string) => (
          <Button
            key={f}
            variant={filter === f ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(f)}
            className={filter === f ? "bg-cyan-600 hover:bg-cyan-700" : ""}
          >
            {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}
          </Button>
        ))}
      </div>

      {/* Stream output */}
      {showOutput && streamOutput && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              {executingId && <Loader2 className="h-4 w-4 animate-spin text-cyan-500" />}
              <span className="text-sm font-medium">Agent Output</span>
              <Button variant="ghost" size="sm" onClick={() => { setShowOutput(null); setStreamOutput(""); }} className="ml-auto">Close</Button>
            </div>
            <div ref={outputRef} className="bg-muted/50 rounded-lg p-4 max-h-[300px] overflow-y-auto">
              <pre className="text-sm font-mono whitespace-pre-wrap">{streamOutput}</pre>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Task list */}
      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i: number) => <div key={i} className="h-20 bg-muted/30 rounded-lg animate-pulse" />)}</div>
      ) : (tasks?.length ?? 0) === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No tasks found</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {(tasks ?? []).map((task: any, i: number) => {
            const StatusIcon = statusIcons[task?.status] ?? Clock;
            return (
              <motion.div key={task?.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${statusColors[task?.status] ?? "bg-muted"}`}>
                        <StatusIcon className={`h-4 w-4 ${task?.status === "running" ? "animate-spin" : ""}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm truncate">{task?.title ?? "Untitled"}</p>
                          <Badge variant="outline" className="text-[10px] shrink-0">{task?.type ?? "general"}</Badge>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          {task?.agent?.name && (
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Bot className="h-3 w-3" /> {task.agent.name}
                            </span>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {task?.createdAt ? new Date(task.createdAt).toLocaleDateString() : ""}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {task?.status === "pending" && (
                          <Button size="sm" variant="ghost" onClick={() => executeTask(task?.id)} disabled={!!executingId}>
                            <Play className="h-3.5 w-3.5 text-emerald-500" />
                          </Button>
                        )}
                        {(task?.status === "completed" || task?.status === "failed") && task?.output && (
                          <Button size="sm" variant="ghost" onClick={() => { setShowOutput(task?.id); setStreamOutput(task?.output ?? ""); }}>
                            <ChevronDown className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button size="sm" variant="ghost" onClick={() => deleteTask(task?.id)} className="text-destructive">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
