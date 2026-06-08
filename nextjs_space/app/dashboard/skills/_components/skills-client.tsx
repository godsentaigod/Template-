"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { BookOpen, Plus, Code, Rocket, Globe, MessageSquare, Zap, Pencil } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";

const categoryIcons: Record<string, any> = {
  coding: Code,
  deployment: Rocket,
  research: Globe,
  communication: MessageSquare,
  general: Zap,
};

const categoryColors: Record<string, string> = {
  coding: "text-cyan-500 bg-cyan-500/10",
  deployment: "text-violet-500 bg-violet-500/10",
  research: "text-emerald-500 bg-emerald-500/10",
  communication: "text-amber-500 bg-amber-500/10",
  general: "text-blue-500 bg-blue-500/10",
};

export default function SkillsClient() {
  const [skills, setSkills] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", instructions: "", category: "general" });

  const fetchSkills = () => {
    fetch("/api/skills").then((r) => r.json()).then(setSkills).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => { fetchSkills(); }, []);

  const createSkill = async () => {
    try {
      await fetch("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      toast.success("Skill created");
      setDialogOpen(false);
      setForm({ name: "", description: "", instructions: "", category: "general" });
      fetchSkills();
    } catch {
      toast.error("Failed");
    }
  };

  const grouped = (skills ?? []).reduce((acc: Record<string, any[]>, s: any) => {
    const cat = s?.category ?? "general";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(s);
    return acc;
  }, {} as Record<string, any[]>);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Skills Directory</h1>
          <p className="text-muted-foreground text-sm mt-1">Capabilities available to agents for task execution</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-cyan-600 hover:bg-cyan-700"><Plus className="h-4 w-4 mr-1" /> New Skill</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Skill</DialogTitle></DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label>Name</Label>
                <Input value={form.name} onChange={(e: any) => setForm({ ...form, name: e?.target?.value })} placeholder="skill-name" className="mt-1 font-mono" />
              </div>
              <div>
                <Label>Category</Label>
                <Select value={form.category} onValueChange={(v: string) => setForm({ ...form, category: v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["general", "coding", "deployment", "research", "communication"].map((c: string) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Description</Label>
                <Input value={form.description} onChange={(e: any) => setForm({ ...form, description: e?.target?.value })} placeholder="What this skill enables" className="mt-1" />
              </div>
              <div>
                <Label>Instructions</Label>
                <Textarea value={form.instructions} onChange={(e: any) => setForm({ ...form, instructions: e?.target?.value })} rows={4} placeholder="Detailed instructions for agents..." className="mt-1 font-mono text-sm" />
              </div>
              <Button onClick={createSkill} className="w-full">Create Skill</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="grid gap-4">{[1, 2].map((i: number) => <div key={i} className="h-32 bg-muted/30 rounded-lg animate-pulse" />)}</div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped ?? {}).map(([category, skills]: [string, any[]]) => {
            const CatIcon = categoryIcons[category] ?? Zap;
            const colorClass = categoryColors[category] ?? "text-blue-500 bg-blue-500/10";
            return (
              <div key={category}>
                <div className="flex items-center gap-2 mb-3">
                  <div className={`h-7 w-7 rounded-md flex items-center justify-center ${colorClass}`}>
                    <CatIcon className="h-3.5 w-3.5" />
                  </div>
                  <h2 className="font-medium text-sm capitalize">{category}</h2>
                  <Badge variant="secondary" className="text-xs">{skills?.length ?? 0}</Badge>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(skills ?? []).map((skill: any, i: number) => (
                    <motion.div key={skill?.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                      <Card className="hover:shadow-md transition-shadow">
                        <CardContent className="p-3">
                          <div className="flex items-center justify-between mb-1">
                            <p className="font-mono text-sm font-medium">{skill?.name ?? "unnamed"}</p>
                            {skill?.isBuiltIn && <Badge variant="outline" className="text-[10px]">Built-in</Badge>}
                          </div>
                          <p className="text-xs text-muted-foreground">{skill?.description ?? "No description"}</p>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
