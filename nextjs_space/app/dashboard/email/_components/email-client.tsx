"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Mail, Send, Settings, Save, CheckCircle2, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export default function EmailClient() {
  const [config, setConfig] = useState({
    primaryEmail: "",
    secondaryEmail: "",
    phone: "",
  });
  const [compose, setCompose] = useState({ to: "", subject: "", body: "" });
  const [sending, setSending] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/config?category=email")
      .then((r) => r.json())
      .then((configs: any[]) => {
        const getVal = (key: string) => configs?.find((c: any) => c?.key === key)?.value ?? "";
        setConfig({
          primaryEmail: getVal("PRIMARY_EMAIL"),
          secondaryEmail: getVal("SECONDARY_EMAIL"),
          phone: getVal("PHONE_NUMBER"),
        });
      })
      .catch(() => {});

    fetch("/api/logs?category=email&limit=10")
      .then((r) => r.json())
      .then(setLogs)
      .catch(() => {});
  }, []);

  const saveConfig = async () => {
    try {
      const items = [
        { key: "PRIMARY_EMAIL", value: config.primaryEmail, category: "email", description: "Primary contact email" },
        { key: "SECONDARY_EMAIL", value: config.secondaryEmail, category: "email", description: "Secondary contact email" },
        { key: "PHONE_NUMBER", value: config.phone, category: "email", description: "Contact phone number" },
      ];
      for (const item of items) {
        if (!item?.value) continue;
        await fetch("/api/config", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(item),
        });
      }
      toast.success("Contact settings saved");
    } catch {
      toast.error("Failed to save");
    }
  };

  const sendEmail = async () => {
    if (!compose?.to || !compose?.subject || !compose?.body) {
      toast.error("Please fill in all fields");
      return;
    }
    setSending(true);
    try {
      const htmlBody = `<div style="font-family: Arial, sans-serif; max-width: 600px;"><p>${compose.body.replace(/\n/g, "<br/>")}</p></div>`;
      const res = await fetch("/api/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: compose.to, subject: compose.subject, body: htmlBody, isHtml: true }),
      });
      if (res?.ok) {
        toast.success("Email sent");
        setCompose({ to: "", subject: "", body: "" });
        fetch("/api/logs?category=email&limit=10").then((r) => r.json()).then(setLogs).catch(() => {});
      } else {
        const data = await res.json();
        toast.error(data?.error ?? "Failed to send");
      }
    } catch {
      toast.error("Failed to send email");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Email & Communications</h1>
        <p className="text-muted-foreground text-sm mt-1">Configure contact details and send project communications</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2"><Settings className="h-4 w-4 text-cyan-500" /> Contact Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Primary Email</Label>
              <Input value={config.primaryEmail} onChange={(e: any) => setConfig({ ...config, primaryEmail: e?.target?.value })} placeholder="genuiskass@proton.me" className="mt-1" />
            </div>
            <div>
              <Label>Secondary Email</Label>
              <Input value={config.secondaryEmail} onChange={(e: any) => setConfig({ ...config, secondaryEmail: e?.target?.value })} placeholder="theaucklandassistant@gmail.com" className="mt-1" />
            </div>
            <div>
              <Label>Phone Number</Label>
              <Input value={config.phone} onChange={(e: any) => setConfig({ ...config, phone: e?.target?.value })} placeholder="+1 234 567 8900" className="mt-1" />
            </div>
            <Button onClick={saveConfig} className="w-full">
              <Save className="h-4 w-4 mr-1" /> Save Settings
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2"><Send className="h-4 w-4 text-violet-500" /> Compose Email</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>To</Label>
              <Input value={compose.to} onChange={(e: any) => setCompose({ ...compose, to: e?.target?.value })} placeholder="recipient@example.com" className="mt-1" />
            </div>
            <div>
              <Label>Subject</Label>
              <Input value={compose.subject} onChange={(e: any) => setCompose({ ...compose, subject: e?.target?.value })} placeholder="Project update..." className="mt-1" />
            </div>
            <div>
              <Label>Body</Label>
              <Textarea value={compose.body} onChange={(e: any) => setCompose({ ...compose, body: e?.target?.value })} rows={5} placeholder="Your message..." className="mt-1" />
            </div>
            <Button onClick={sendEmail} disabled={sending} className="w-full bg-cyan-600 hover:bg-cyan-700">
              <Send className="h-4 w-4 mr-1" /> {sending ? "Sending..." : "Send Email"}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2"><Mail className="h-4 w-4 text-emerald-500" /> Email History</CardTitle>
        </CardHeader>
        <CardContent>
          {(logs?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No emails sent yet</p>
          ) : (
            <div className="space-y-2">
              {(logs ?? []).map((log: any) => (
                <div key={log?.id} className="flex items-center gap-3 text-sm p-2 rounded-lg bg-muted/30">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                  <span className="flex-1 truncate">{log?.message ?? ""}</span>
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
