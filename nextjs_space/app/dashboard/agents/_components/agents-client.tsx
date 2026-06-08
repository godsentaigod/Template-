"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bot, Plus, Pencil, Trash2, Power, PowerOff, ChevronDown,
  Zap, Code, Eye, Rocket, Globe, Search
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";

const agentTypes = [
  { value: "general", label: "General", icon: Zap },
  { value: "coder", label: "Coder", icon: Code },
  { value: "reviewer", label: "Reviewer", icon: Eye },
  { value: "deployer", label: "Deployer", icon: Rocket },
  { value: "researcher", label: "Researcher", icon: Globe },
  { value: "browser", label: "Browser", icon: Search },
];

const models = ["gpt-5.4-mini", "gpt-5.4", "gpt-5.5", "claude-sonnet-4-6", "claude-haiku-4-5-20251001", "gemini-2.5-flash"];

export default function AgentsClient() {
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<any>(null);
  const [form, setForm] = useState({
    name: "", description: "", type: "general", model: "gpt-5.4-mini",
    systemPrompt: "", temperature: 0.7, maxTokens: 3000, skills: "" as string,
  });

  const fetchAgents = () => {
    fetch("/api/agents").then((r) => r.json()).then(setAgents).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => { fetchAgents(); }, []);

  const resetForm = () => {
    setForm({ name: "", description: "", type: "general", model: "gpt-5.4-mini", systemPrompt: "", temperature: 0.7, maxTokens: 3000, skills: "" });
    setEditingAgent(null);
  };

  const openEdit = (agent: any) => {
    setEditingAgent(agent);
    setForm({
      name: agent?.name ?? "",
      description: agent?.description ?? "",
      type: agent?.type ?? "general",
      model: agent?.model ?? "gpt-5.4-mini",
      systemPrompt: agent?.systemPrompt ?? "",
      temperature: agent?.temperature ?? 0.7,
      maxTokens: agent?.maxTokens ?? 3000,
      skills: (agent?.skills ?? [])?.join(", ") ?? "",
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const payload = {
      ...form,
      skills: form.skills?.split(",")?.map((s: string) => s?.trim())?.filter(Boolean) ?? [],
    };
    try {
      if (editingAgent) {
        await fetch(`/api/agents/${editingAgent.id}`, {
          method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
        });
        toast.success("Agent updated");
      } else {
        await fetch("/api/agents", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
        });
        toast.success("Agent created");
      }
      setDialogOpen(false);
      resetForm();
      fetchAgents();
    } catch {
      toast.error("Failed to save agent");
    }
  };

  const toggleAgent = async (agent: any) => {
    await fetch(`/api/agents/${agent?.id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...agent, isActive: !agent?.isActive }),
    });
    fetchAgents();
  };

  const deleteAgent = async (id: string) => {
    if (!confirm("Delete this agent?")) return;
    await fetch(`/api/agents/${id}`, { method: "DELETE" });
    toast.success("Agent deleted");
    fetchAgents();
  };

  const getTypeIcon = (type: string) => {
    const t = agentTypes?.find((a: any) => a.value === type);
    return t?.icon ?? Bot;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Agent Workforce</h1>
          <p className="text-muted-foreground text-sm mt-1">Configure and manage AI agents for autonomous task execution</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(o: boolean) => { setDialogOpen(o); if (!o) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="bg-cyan-600 hover:bg-cyan-700" onClick={resetForm}>
              <Plus className="h-4 w-4 mr-1" /> New Agent
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingAgent ? "Edit Agent" : "Create Agent"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label>Name</Label>
                <Input value={form.name} onChange={(e: any) => setForm({ ...form, name: e?.target?.value })} placeholder="Agent name" className="mt-1" />
              </div>
              <div>
                <Label>Description</Label>
                <Input value={form.description} onChange={(e: any) => setForm({ ...form, description: e?.target?.value })} placeholder="What this agent does" className="mt-1" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Type</Label>
                  <Select value={form.type} onValueChange={(v: string) => setForm({ ...form, type: v })}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {agentTypes?.map((t: any) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Model</Label>
                  <Select value={form.model} onValueChange={(v: string) => setForm({ ...form, model: v })}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {models?.map((m: string) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>System Prompt</Label>
                <Textarea value={form.systemPrompt} onChange={(e: any) => setForm({ ...form, systemPrompt: e?.target?.value })} rows={4} placeholder="Instructions for this agent..." className="mt-1 font-mono text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Temperature ({form.temperature})</Label>
                  <input type="range" min="0" max="2" step="0.1" value={form.temperature} onChange={(e: any) => setForm({ ...form, temperature: parseFloat(e?.target?.value) })} className="w-full mt-2" />
                </div>
                <div>
                  <Label>Max Tokens</Label>
                  <Input type="number" value={form.maxTokens} onChange={(e: any) => setForm({ ...form, maxTokens: parseInt(e?.target?.value ?? "3000") })} className="mt-1" />
                </div>
              </div>
              <div>
                <Label>Skills (comma-separated)</Label>
                <Input value={form.skills} onChange={(e: any) => setForm({ ...form, skills: e?.target?.value })} placeholder="coding, debugging, research" className="mt-1" />
              </div>
              <Button onClick={handleSave} className="w-full">{editingAgent ? "Update Agent" : "Create Agent"}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i: number) => <div key={i} className="h-40 bg-muted/30 rounded-lg animate-pulse" />)}
        </div>
      ) : (agents?.length ?? 0) === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No agents configured yet</CardContent></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(agents ?? []).map((agent: any, i: number) => {
            const TypeIcon = getTypeIcon(agent?.type);
            return (
              <motion.div key={agent?.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card className="hover:shadow-lg transition-shadow group">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${agent?.isActive ? "bg-cyan-500/10" : "bg-muted"}`}>
                          <TypeIcon className={`h-5 w-5 ${agent?.isActive ? "text-cyan-500" : "text-muted-foreground"}`} />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{agent?.name ?? "Agent"}</p>
                          <p className="text-xs text-muted-foreground">{agent?.model ?? "gpt-5.4-mini"}</p>
                        </div>
                      </div>
                      <Badge variant={agent?.isActive ? "default" : "secondary"} className="text-xs">
                        {agent?.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{agent?.description ?? "No description"}</p>
                    <div className="flex flex-wrap gap-1 mb-3">
                      {(agent?.skills ?? [])?.slice(0, 3)?.map((s: string) => (
                        <Badge key={s} variant="outline" className="text-[10px] px-1.5 py-0">{s}</Badge>
                      ))}
                      {(agent?.skills?.length ?? 0) > 3 && <Badge variant="outline" className="text-[10px] px-1.5 py-0">+{(agent?.skills?.length ?? 0) - 3}</Badge>}
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(agent)}><Pencil className="h-3 w-3" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => toggleAgent(agent)}>
                        {agent?.isActive ? <PowerOff className="h-3 w-3" /> : <Power className="h-3 w-3" />}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => deleteAgent(agent?.id)} className="text-destructive">
                        <Trash2 className="h-3 w-3" />
                      </Button>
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
