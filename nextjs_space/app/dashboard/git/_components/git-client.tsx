"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { GitBranch, GitCommit, GitPullRequest, Settings, Save, RefreshCw, AlertCircle, CheckCircle2, Terminal } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export default function GitClient() {
  const [config, setConfig] = useState({ repoUrl: "", branch: "main", token: "", autoCommit: false });
  const [commitMsg, setCommitMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    // Fetch git config from project configs
    fetch("/api/config?category=github")
      .then((r) => r.json())
      .then((configs: any[]) => {
        const getVal = (key: string) => configs?.find((c: any) => c?.key === key)?.value ?? "";
        setConfig({
          repoUrl: getVal("GITHUB_REPO_URL"),
          branch: getVal("GITHUB_BRANCH") || "main",
          token: getVal("GITHUB_TOKEN"),
          autoCommit: getVal("GITHUB_AUTO_COMMIT") === "true",
        });
      })
      .catch(() => {});

    fetch("/api/logs?category=git&limit=20")
      .then((r) => r.json())
      .then(setLogs)
      .catch(() => {});
  }, []);

  const saveConfig = async () => {
    setLoading(true);
    try {
      const configs = [
        { key: "GITHUB_REPO_URL", value: config.repoUrl, category: "github", description: "GitHub repository URL" },
        { key: "GITHUB_BRANCH", value: config.branch, category: "github", description: "Default branch" },
        { key: "GITHUB_TOKEN", value: config.token, category: "github", isSecret: true, description: "GitHub personal access token" },
        { key: "GITHUB_AUTO_COMMIT", value: String(config.autoCommit), category: "github", description: "Enable auto-commit" },
      ];
      for (const c of configs) {
        await fetch("/api/config", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(c),
        });
      }
      toast.success("Git configuration saved");
    } catch {
      toast.error("Failed to save");
    } finally {
      setLoading(false);
    }
  };

  const simulateCommit = async () => {
    if (!commitMsg?.trim()) { toast.error("Enter a commit message"); return; }
    setLoading(true);
    try {
      await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          level: "info",
          category: "git",
          message: `Commit: ${commitMsg}`,
          metadata: { repo: config.repoUrl, branch: config.branch },
        }),
      });
      toast.success("Commit logged. Connect GitHub token to push to remote.");
      setCommitMsg("");
      // Refresh logs
      fetch("/api/logs?category=git&limit=20").then((r) => r.json()).then(setLogs).catch(() => {});
    } catch {
      toast.error("Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Git Integration</h1>
        <p className="text-muted-foreground text-sm mt-1">Configure GitHub repository for auto-commits and pushes</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2"><Settings className="h-4 w-4 text-cyan-500" /> Repository Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Repository URL</Label>
              <Input value={config.repoUrl} onChange={(e: any) => setConfig({ ...config, repoUrl: e?.target?.value })} placeholder="https://github.com/user/repo" className="mt-1 font-mono text-sm" />
            </div>
            <div>
              <Label>Branch</Label>
              <Input value={config.branch} onChange={(e: any) => setConfig({ ...config, branch: e?.target?.value })} placeholder="main" className="mt-1" />
            </div>
            <div>
              <Label>Personal Access Token</Label>
              <Input type="password" value={config.token} onChange={(e: any) => setConfig({ ...config, token: e?.target?.value })} placeholder="ghp_xxxxxxxxxxxx" className="mt-1 font-mono text-sm" />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="autoCommit"
                checked={config.autoCommit}
                onChange={(e: any) => setConfig({ ...config, autoCommit: e?.target?.checked })}
                className="rounded border-border"
              />
              <Label htmlFor="autoCommit" className="text-sm">Enable auto-commit on task completion</Label>
            </div>
            <Button onClick={saveConfig} disabled={loading} className="w-full">
              <Save className="h-4 w-4 mr-1" /> Save Configuration
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2"><GitCommit className="h-4 w-4 text-violet-500" /> Quick Commit</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Commit Message</Label>
              <Textarea value={commitMsg} onChange={(e: any) => setCommitMsg(e?.target?.value)} rows={3} placeholder="feat: add new feature..." className="mt-1 font-mono text-sm" />
            </div>
            <Button onClick={simulateCommit} disabled={loading} variant="outline" className="w-full">
              <GitCommit className="h-4 w-4 mr-1" /> Commit & Push
            </Button>
            <div className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-3">
              <AlertCircle className="h-3 w-3 inline mr-1" />
              Configure a GitHub personal access token to enable remote push operations.
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2"><Terminal className="h-4 w-4 text-emerald-500" /> Git Activity Log</CardTitle>
        </CardHeader>
        <CardContent>
          {(logs?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No git activity recorded</p>
          ) : (
            <div className="space-y-2">
              {(logs ?? []).map((log: any) => (
                <div key={log?.id} className="flex items-center gap-3 text-sm p-2 rounded-lg bg-muted/30">
                  <GitCommit className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="flex-1 truncate font-mono text-xs">{log?.message ?? ""}</span>
                  <span className="text-xs text-muted-foreground shrink-0">
                    {log?.createdAt ? new Date(log.createdAt).toLocaleString() : ""}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
