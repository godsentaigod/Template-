"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Rocket, Globe, Database, Server, Save, ExternalLink,
  CheckCircle2, AlertCircle, Settings
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

interface PlatformConfig {
  [key: string]: string;
}

export default function DeployClient() {
  const [vercelConfig, setVercelConfig] = useState<PlatformConfig>({ VERCEL_TOKEN: "", VERCEL_PROJECT_ID: "", VERCEL_ORG_ID: "", DOMAIN: "" });
  const [supabaseConfig, setSupabaseConfig] = useState<PlatformConfig>({ SUPABASE_URL: "", SUPABASE_ANON_KEY: "", SUPABASE_SERVICE_KEY: "" });
  const [railwayConfig, setRailwayConfig] = useState<PlatformConfig>({ RAILWAY_TOKEN: "", RAILWAY_PROJECT_ID: "" });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadConfig = async (category: string, setter: any) => {
      try {
        const res = await fetch(`/api/config?category=${category}`);
        const configs = await res.json();
        const mapped: PlatformConfig = {};
        (configs ?? []).forEach((c: any) => { mapped[c?.key ?? ""] = c?.value ?? ""; });
        setter((prev: PlatformConfig) => ({ ...prev, ...mapped }));
      } catch {}
    };
    loadConfig("vercel", setVercelConfig);
    loadConfig("supabase", setSupabaseConfig);
    loadConfig("railway", setRailwayConfig);
  }, []);

  const saveConfig = async (configs: PlatformConfig, category: string) => {
    setLoading(true);
    try {
      for (const [key, value] of Object.entries(configs ?? {})) {
        if (!value) continue;
        await fetch("/api/config", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key, value, category, isSecret: key?.toLowerCase()?.includes("token") || key?.toLowerCase()?.includes("key") }),
        });
      }
      toast.success(`${category.charAt(0).toUpperCase() + category.slice(1)} configuration saved`);
    } catch {
      toast.error("Failed to save");
    } finally {
      setLoading(false);
    }
  };

  const platforms = [
    { key: "vercel", label: "Vercel", icon: Globe, color: "text-white", bg: "bg-black", desc: "Edge-first deployment platform" },
    { key: "supabase", label: "Supabase", icon: Database, color: "text-emerald-400", bg: "bg-emerald-950", desc: "Open source Firebase alternative" },
    { key: "railway", label: "Railway", icon: Server, color: "text-violet-400", bg: "bg-violet-950", desc: "Infrastructure as code deployment" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Deployment Configuration</h1>
        <p className="text-muted-foreground text-sm mt-1">Configure deployment targets for your project</p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        {platforms.map((p: any, i: number) => (
          <motion.div key={p.key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
            <Card className="hover:shadow-lg transition-shadow">
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`h-10 w-10 rounded-lg ${p.bg} flex items-center justify-center`}>
                  <p.icon className={`h-5 w-5 ${p.color}`} />
                </div>
                <div>
                  <p className="font-medium text-sm">{p.label}</p>
                  <p className="text-xs text-muted-foreground">{p.desc}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <Tabs defaultValue="vercel">
        <TabsList>
          <TabsTrigger value="vercel">Vercel</TabsTrigger>
          <TabsTrigger value="supabase">Supabase</TabsTrigger>
          <TabsTrigger value="railway">Railway</TabsTrigger>
        </TabsList>

        <TabsContent value="vercel">
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base">Vercel Configuration</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {Object.keys(vercelConfig ?? {}).map((key: string) => (
                <div key={key}>
                  <Label className="font-mono text-xs">{key}</Label>
                  <Input
                    type={key?.includes("TOKEN") || key?.includes("KEY") ? "password" : "text"}
                    value={vercelConfig?.[key] ?? ""}
                    onChange={(e: any) => setVercelConfig({ ...(vercelConfig ?? {}), [key]: e?.target?.value })}
                    placeholder={`Enter ${key}`}
                    className="mt-1 font-mono text-sm"
                  />
                </div>
              ))}
              <Button onClick={() => saveConfig(vercelConfig, "vercel")} disabled={loading}>
                <Save className="h-4 w-4 mr-1" /> Save Vercel Config
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="supabase">
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base">Supabase Configuration</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {Object.keys(supabaseConfig ?? {}).map((key: string) => (
                <div key={key}>
                  <Label className="font-mono text-xs">{key}</Label>
                  <Input
                    type={key?.includes("KEY") ? "password" : "text"}
                    value={supabaseConfig?.[key] ?? ""}
                    onChange={(e: any) => setSupabaseConfig({ ...(supabaseConfig ?? {}), [key]: e?.target?.value })}
                    placeholder={`Enter ${key}`}
                    className="mt-1 font-mono text-sm"
                  />
                </div>
              ))}
              <Button onClick={() => saveConfig(supabaseConfig, "supabase")} disabled={loading}>
                <Save className="h-4 w-4 mr-1" /> Save Supabase Config
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="railway">
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base">Railway Configuration</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {Object.keys(railwayConfig ?? {}).map((key: string) => (
                <div key={key}>
                  <Label className="font-mono text-xs">{key}</Label>
                  <Input
                    type={key?.includes("TOKEN") ? "password" : "text"}
                    value={railwayConfig?.[key] ?? ""}
                    onChange={(e: any) => setRailwayConfig({ ...(railwayConfig ?? {}), [key]: e?.target?.value })}
                    placeholder={`Enter ${key}`}
                    className="mt-1 font-mono text-sm"
                  />
                </div>
              ))}
              <Button onClick={() => saveConfig(railwayConfig, "railway")} disabled={loading}>
                <Save className="h-4 w-4 mr-1" /> Save Railway Config
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
