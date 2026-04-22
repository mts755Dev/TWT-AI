"use client";

import * as React from "react";
import { CheckCircle2, FileText, Loader2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { extractTextFromFile } from "@/lib/pdf";
import { useToast } from "@/components/ui/toast";

interface FileDropProps {
  onExtracted: (text: string, fileName: string) => void;
  className?: string;
}

export function FileDrop({ onExtracted, className }: FileDropProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [fileName, setFileName] = React.useState<string | null>(null);
  const [chars, setChars] = React.useState<number | null>(null);
  const { toast } = useToast();

  async function handleFiles(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setBusy(true);
    setFileName(file.name);
    setChars(null);
    try {
      const text = await extractTextFromFile(file);
      if (!text.trim()) {
        throw new Error("No extractable text was found in this file.");
      }
      onExtracted(text, file.name);
      setChars(text.length);
      toast({
        title: "File loaded",
        description: `Extracted ${text.length.toLocaleString()} characters from ${file.name}.`,
        variant: "success",
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to read file";
      toast({ title: "Could not read file", description: message, variant: "error" });
      setFileName(null);
      setChars(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        void handleFiles(e.dataTransfer.files);
      }}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={cn(
        "relative flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed border-border-strong bg-muted/40 px-4 py-3 text-sm transition-colors",
        "hover:border-primary/40 hover:bg-primary-soft/40",
        dragOver && "border-primary bg-primary-soft",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-md border",
            fileName
              ? "border-accent/30 bg-accent-soft text-accent"
              : "border-border-strong bg-card text-muted-foreground",
          )}
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
          ) : fileName ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <Upload className="h-4 w-4" />
          )}
        </div>
        <div className="min-w-0 leading-tight">
          <div className="truncate text-[13px] font-medium text-foreground">
            {fileName ?? "Drop a .txt, .md, or .pdf"}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {fileName
              ? chars != null
                ? `Parsed locally · ${chars.toLocaleString()} characters extracted`
                : "Parsing locally…"
              : "Or click to browse. Nothing is uploaded to any server."}
          </div>
        </div>
      </div>
      <div className="shrink-0 rounded-md border border-border-strong bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
        Browse
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".txt,.md,.pdf,text/plain,application/pdf"
        className="hidden"
        onChange={(e) => void handleFiles(e.target.files)}
      />
    </div>
  );
}
