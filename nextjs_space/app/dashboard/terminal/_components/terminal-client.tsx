"use client";

import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Terminal, Send, Bot, User, Trash2, Settings } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Message {
  role: string;
  content: string;
}

export default function TerminalClient() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [agents, setAgents] = useState<any[]>([]);
  const [selectedAgent, setSelectedAgent] = useState("default");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/agents").then((r) => r.json()).then(setAgents).catch(() => {});
  }, []);

  useEffect(() => {
    if (scrollRef?.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async () => {
    if (!input?.trim() || streaming) return;
    const userMsg: Message = { role: "user", content: input.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setStreaming(true);

    // Add placeholder for assistant
    setMessages([...newMessages, { role: "assistant", content: "" }]);

    try {
      const body: any = {
        messages: newMessages.map((m: Message) => ({ role: m?.role, content: m?.content })),
      };
      if (selectedAgent !== "default") body.agentId = selectedAgent;

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response?.ok) {
        setMessages([...newMessages, { role: "assistant", content: "Error: Failed to get response" }]);
        setStreaming(false);
        return;
      }

      const reader = response?.body?.getReader();
      const decoder = new TextDecoder();
      let fullContent = "";
      let partialRead = "";

      while (true) {
        const { done, value } = (await reader?.read()) ?? { done: true, value: undefined };
        if (done) break;
        partialRead += decoder.decode(value, { stream: true });
        const lines = partialRead.split("\n");
        partialRead = lines?.pop() ?? "";
        for (const line of lines ?? []) {
          if (line?.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") continue;
            try {
              const parsed = JSON.parse(data);
              const content = parsed?.choices?.[0]?.delta?.content ?? "";
              fullContent += content;
              setMessages((prev: Message[]) => {
                const updated = [...(prev ?? [])];
                if (updated.length > 0) {
                  updated[updated.length - 1] = { role: "assistant", content: fullContent };
                }
                return updated;
              });
            } catch {}
          }
        }
      }

      if (!fullContent) {
        setMessages([...newMessages, { role: "assistant", content: "No response received" }]);
      }
    } catch {
      setMessages((prev: Message[]) => {
        const updated = [...(prev ?? [])];
        if (updated.length > 0) {
          updated[updated.length - 1] = { role: "assistant", content: "Error: Connection failed" };
        }
        return updated;
      });
    } finally {
      setStreaming(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">AI Terminal</h1>
          <p className="text-muted-foreground text-sm mt-1">Chat directly with your AI agents</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={selectedAgent} onValueChange={setSelectedAgent}>
            <SelectTrigger className="w-[180px] h-9 text-sm">
              <SelectValue placeholder="Select Agent" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="default">Default Assistant</SelectItem>
              {(agents ?? []).map((a: any) => (
                <SelectItem key={a?.id} value={a?.id}>{a?.name ?? "Agent"}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="ghost" size="sm" onClick={() => setMessages([])}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Card className="flex flex-col" style={{ height: "calc(100vh - 240px)" }}>
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
          {(messages?.length ?? 0) === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
              <Terminal className="h-12 w-12 mb-4 opacity-30" />
              <p className="text-sm">Start a conversation with your AI agent</p>
              <p className="text-xs mt-1">Type a message below to begin</p>
            </div>
          )}
          {(messages ?? []).map((msg: Message, i: number) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-3 ${msg?.role === "user" ? "justify-end" : ""}`}
            >
              {msg?.role !== "user" && (
                <div className="h-7 w-7 rounded-lg bg-cyan-500/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="h-3.5 w-3.5 text-cyan-500" />
                </div>
              )}
              <div className={`max-w-[80%] rounded-lg p-3 text-sm ${
                msg?.role === "user"
                  ? "bg-cyan-600 text-white"
                  : "bg-muted/50"
              }`}>
                <pre className="whitespace-pre-wrap font-sans">{msg?.content ?? ""}</pre>
                {msg?.role === "assistant" && !msg?.content && streaming && (
                  <span className="inline-block h-4 w-1 bg-cyan-500 animate-pulse" />
                )}
              </div>
              {msg?.role === "user" && (
                <div className="h-7 w-7 rounded-lg bg-violet-500/10 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="h-3.5 w-3.5 text-violet-500" />
                </div>
              )}
            </motion.div>
          ))}
        </div>
        <div className="border-t border-border p-4">
          <form
            onSubmit={(e: React.FormEvent) => { e.preventDefault(); sendMessage(); }}
            className="flex gap-2"
          >
            <Input
              value={input}
              onChange={(e: any) => setInput(e?.target?.value)}
              placeholder="Type your message..."
              disabled={streaming}
              className="flex-1"
            />
            <Button type="submit" disabled={streaming || !input?.trim()} className="bg-cyan-600 hover:bg-cyan-700">
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
