"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Settings, Plus, Trash2, Save, Eye, EyeOff, Shield, Key,
  Globe, Database, Server, Mail, GitBranch, Fingerprint
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";

const categoryIcons: Record<string, any> = {
  general: Settings,
  github: GitBranch,
  vercel: Globe,
  supabase: Database,
  railway: Server,
  email: Mail,
  domain: Globe,
};

export default function ConfigClient() {
  const [configs, setConfigs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [form, setForm] = useState({ key: "", value: "", category: "general", description: "", isSecret: false });

  const fetchConfigs = () => {
    fetch("/api/config").then((r) => r.json()).then(setConfigs).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => { fetchConfigs(); }, []);

  const saveConfig = async () => {
    if (!form?.key?.trim()) { toast.error("Key is required"); return; }
    try {
      await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      toast.success("Configuration saved");
      setDialogOpen(false);
      setForm({ key: "", value: "", category: "general", description: "", isSecret: false });
      fetchConfigs();
    } catch {
      toast.error("Failed");
    }
  };

  const deleteConfig = async (id: string) => {
    if (!confirm("Delete this configuration?")) return;
    await fetch(`/api/config/${id}`, { method: "DELETE" });
    toast.success("Deleted");
    fetchConfigs();
  };

  const grouped = (configs ?? []).reduce((acc: Record<string, any[]>, c: any) => {
    const cat = c?.category ?? "general";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(c);
    return acc;
  }, {} as Record<string, any[]>);

  // Template configs for new projects
  const templateVars = [
    { key: "PROJECT_NAME", category: "general", desc: "Project display name" },
    { key: "PROJECT_DOMAIN", category: "domain", desc: "Custom domain" },
    { key: "PRIMARY_EMAIL", category: "email", desc: "Primary contact email" },
    { key: "SECONDARY_EMAIL", category: "email", desc: "Secondary email" },
    { key: "PHONE_NUMBER", category: "email", desc: "Contact phone" },
    { key: "GITHUB_REPO_URL", category: "github", desc: "GitHub repository URL" },
    { key: "GITHUB_TOKEN", category: "github", desc: "GitHub PAT (secret)" },
    { key: "VERCEL_TOKEN", category: "vercel", desc: "Vercel deploy token (secret)" },
    { key: "SUPABASE_URL", category: "supabase", desc: "Supabase project URL" },
    { key: "RAILWAY_TOKEN", category: "railway", desc: "Railway deploy token (secret)" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Environment Configuration</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage project-specific variables and secrets</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-cyan-600 hover:bg-cyan-700"><Plus className="h-4 w-4 mr-1" /> Add Variable</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Configuration</DialogTitle></DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label>Key</Label>
                <Input value={form.key} onChange={(e: any) => setForm({ ...form, key: e?.target?.value?.toUpperCase() })} placeholder="VARIABLE_NAME" className="mt-1 font-mono" />
              </div>
              <div>
                <Label>Value</Label>
                <Input
                  type={form.isSecret ? "password" : "text"}
                  value={form.value}
                  onChange={(e: any) => setForm({ ...form, value: e?.target?.value })}
                  placeholder="Variable value"
                  className="mt-1 font-mono text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Category</Label>
                  <Select value={form.category} onValueChange={(v: string) => setForm({ ...form, category: v })}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["general", "github", "vercel", "supabase", "railway", "email", "domain"].map((c: string) => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2 mt-6">
                  <Switch checked={form.isSecret} onCheckedChange={(v: boolean) => setForm({ ...form, isSecret: v })} />
                  <Label className="text-sm">Secret</Label>
                </div>
              </div>
              <div>
                <Label>Description</Label>
                <Input value={form.description} onChange={(e: any) => setForm({ ...form, description: e?.target?.value })} placeholder="What this variable is for" className="mt-1" />
              </div>
              <Button onClick={saveConfig} className="w-full">Save Configuration</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Template quick-add */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Fingerprint className="h-4 w-4 text-cyan-500" />
            Project Template Variables
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground mb-4">Quick-add common configuration variables for new project instances</p>
          <div className="flex flex-wrap gap-2">
            {templateVars.map((tv: any) => {
              const exists = configs?.some((c: any) => c?.key === tv.key);
              return (
                <Button
                  key={tv.key}
                  variant={exists ? "secondary" : "outline"}
                  size="sm"
                  className="text-xs"
                  disabled={exists}
                  onClick={() => {
                    setForm({ key: tv.key, value: "", category: tv.category, description: tv.desc, isSecret: tv.key?.includes("TOKEN") || tv.key?.includes("KEY") });
                    setDialogOpen(true);
                  }}
                >
                  <Key className="h-3 w-3 mr-1" />
                  {tv.key}
                  {exists && " ✓"}
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Existing configs */}
      {loading ? (
        <div className="space-y-3">{[1, 2].map((i: number) => <div key={i} className="h-24 bg-muted/30 rounded-lg animate-pulse" />)}</div>
      ) : Object.keys(grouped ?? {}).length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No configuration variables set</CardContent></Card>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped ?? {}).map(([category, items]: [string, any[]]) => {
            const CatIcon = categoryIcons[category] ?? Settings;
            return (
              <Card key={category}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2 capitalize">
                    <CatIcon className="h-4 w-4 text-muted-foreground" /> {category}
                    <Badge variant="secondary" className="text-xs ml-auto">{items?.length ?? 0}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {(items ?? []).map((config: any) => (
                    <div key={config?.id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                      <span className="font-mono text-xs font-medium min-w-[160px] shrink-0">{config?.key ?? ""}</span>
                      <span className="text-xs text-muted-foreground flex-1 truncate font-mono">
                        {config?.isSecret && !showSecrets[config?.id]
                          ? "••••••••"
                          : config?.value ?? ""}
                      </span>
                      {config?.isSecret && (
                        <Button variant="ghost" size="sm" onClick={() => setShowSecrets((s: Record<string, boolean>) => ({ ...s, [config?.id]: !s[config?.id] }))}>
                          {showSecrets[config?.id] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => deleteConfig(config?.id)} className="text-destructive">
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
