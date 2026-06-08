"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { FolderOpen, Upload, Trash2, Download, FileText, Image, FileCode, File, Filter } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

const getFileIcon = (type: string) => {
  if (type?.startsWith("image/")) return Image;
  if (type?.includes("javascript") || type?.includes("typescript") || type?.includes("json")) return FileCode;
  if (type?.includes("text") || type?.includes("pdf")) return FileText;
  return File;
};

const formatSize = (bytes: number) => {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  let size = bytes;
  while (size >= 1024 && i < units.length - 1) { size /= 1024; i++; }
  return `${size.toFixed(1)} ${units[i]}`;
};

export default function FilesClient() {
  const [files, setFiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [category, setCategory] = useState("all");
  const inputRef = useRef<HTMLInputElement>(null);

  const fetchFiles = () => {
    const params = category !== "all" ? `?category=${category}` : "";
    fetch(`/api/files${params}`).then((r) => r.json()).then(setFiles).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => { fetchFiles(); }, [category]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e?.target?.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      // Get presigned URL
      const presignRes = await fetch("/api/upload/presigned", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: file.name, contentType: file.type, isPublic: false }),
      });
      const { uploadUrl, cloud_storage_path } = await presignRes.json();

      // Upload to S3
      await fetch(uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });

      // Save record
      await fetch("/api/upload/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cloud_storage_path, isPublic: false,
          fileName: file.name, fileType: file.type, fileSize: file.size,
          category: "general",
        }),
      });
      toast.success("File uploaded");
      fetchFiles();
    } catch {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const deleteFile = async (id: string) => {
    if (!confirm("Delete this file?")) return;
    await fetch(`/api/files/${id}`, { method: "DELETE" });
    toast.success("File deleted");
    fetchFiles();
  };

  const downloadFile = (url: string, name: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Project Files</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage project assets and resources</p>
        </div>
        <div className="flex gap-2">
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-[130px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {["all", "general", "asset", "config", "export", "skill"].map((c: string) => (
                <SelectItem key={c} value={c}>{c === "all" ? "All Files" : c.charAt(0).toUpperCase() + c.slice(1)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <input ref={inputRef} type="file" className="hidden" onChange={handleUpload} />
          <Button className="bg-cyan-600 hover:bg-cyan-700" onClick={() => inputRef?.current?.click()} disabled={uploading}>
            <Upload className="h-4 w-4 mr-1" /> {uploading ? "Uploading..." : "Upload"}
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-3">{[1, 2, 3].map((i: number) => <div key={i} className="h-16 bg-muted/30 rounded-lg animate-pulse" />)}</div>
      ) : (files?.length ?? 0) === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground"><FolderOpen className="h-10 w-10 mx-auto mb-3 text-muted-foreground/50" />No files uploaded yet</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {(files ?? []).map((file: any, i: number) => {
            const FileIcon = getFileIcon(file?.fileType);
            return (
              <motion.div key={file?.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-3 flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      <FileIcon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{file?.fileName ?? "Unknown"}</p>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">{formatSize(file?.fileSize ?? 0)}</span>
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0">{file?.category ?? "general"}</Badge>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {file?.url && (
                        <Button variant="ghost" size="sm" onClick={() => downloadFile(file.url, file?.fileName ?? "file")}>
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => deleteFile(file?.id)} className="text-destructive">
                        <Trash2 className="h-3.5 w-3.5" />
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
