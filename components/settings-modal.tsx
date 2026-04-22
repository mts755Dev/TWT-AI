"use client";

import * as React from "react";
import { Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { loadSettings, saveSettings } from "@/lib/storage";
import type { Settings } from "@/lib/types";
import { useToast } from "@/components/ui/toast";

const MODEL_OPTIONS = [
  { value: "gpt-4o-mini", label: "gpt-4o-mini — fast & inexpensive" },
  { value: "gpt-4o", label: "gpt-4o — higher quality" },
  { value: "gpt-4.1-mini", label: "gpt-4.1-mini" },
  { value: "gpt-4.1", label: "gpt-4.1 — most capable" },
];

interface SettingsModalProps {
  settings: Settings;
  onSettingsChange: (s: Settings) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Optional trigger. Pass `null` to render in fully-controlled mode. */
  trigger?: React.ReactNode | null;
}

export function SettingsModal({
  settings,
  onSettingsChange,
  open,
  onOpenChange,
  trigger,
}: SettingsModalProps) {
  const [localKey, setLocalKey] = React.useState(settings.apiKey);
  const [localModel, setLocalModel] = React.useState(settings.model);
  const [reveal, setReveal] = React.useState(false);
  const { toast } = useToast();

  React.useEffect(() => {
    setLocalKey(settings.apiKey);
    setLocalModel(settings.model);
  }, [settings.apiKey, settings.model, open]);

  function handleSave() {
    const next: Settings = {
      apiKey: localKey.trim(),
      model: localModel || "gpt-4o-mini",
    };
    saveSettings(next);
    onSettingsChange(next);
    toast({
      title: "Settings saved",
      description: "Your OpenAI key is stored locally on this device.",
      variant: "success",
    });
    onOpenChange?.(false);
  }

  function handleClear() {
    const next: Settings = { apiKey: "", model: localModel };
    saveSettings(next);
    onSettingsChange(next);
    setLocalKey("");
    toast({ title: "API key cleared" });
  }

  const keyLooksValid = localKey.trim().startsWith("sk-");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger === null ? null : trigger !== undefined ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : (
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <KeyRound />
            Settings
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mb-1 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <KeyRound className="h-4 w-4" />
          </div>
          <DialogTitle>Connection settings</DialogTitle>
          <DialogDescription>
            Your OpenAI API key is stored only in this browser&apos;s
            localStorage. It&apos;s sent directly to OpenAI and never touches
            any server run by this app.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="api-key">OpenAI API key</Label>
            <div className="relative">
              <Input
                id="api-key"
                type={reveal ? "text" : "password"}
                placeholder="sk-..."
                value={localKey}
                onChange={(e) => setLocalKey(e.target.value)}
                className="pr-9 font-mono text-[12.5px]"
                autoComplete="off"
                spellCheck={false}
              />
              <button
                type="button"
                onClick={() => setReveal((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                aria-label={reveal ? "Hide key" : "Show key"}
              >
                {reveal ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Get a key at{" "}
              <a
                href="https://platform.openai.com/api-keys"
                target="_blank"
                rel="noreferrer"
                className="text-primary underline-offset-2 hover:underline"
              >
                platform.openai.com/api-keys
              </a>
              . Use a key scoped to a small spend limit.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="model">Model</Label>
            <Select value={localModel} onValueChange={setLocalModel}>
              <SelectTrigger id="model">
                <SelectValue placeholder="Select a model" />
              </SelectTrigger>
              <SelectContent>
                {MODEL_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-start gap-2 rounded-md border border-border bg-muted/50 p-3 text-[11.5px] leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
            <div>
              Each generation runs four OpenAI calls in parallel. On{" "}
              <code className="font-mono">gpt-4o-mini</code>, a typical lesson
              costs well under $0.01.
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          {localKey && (
            <Button variant="ghost" onClick={handleClear} className="mr-auto">
              Clear key
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange?.(false)}>
            Cancel
          </Button>
          <Button
            variant="accent"
            onClick={handleSave}
            disabled={localKey.length > 0 && !keyLooksValid}
            title={
              localKey.length > 0 && !keyLooksValid
                ? "Keys usually start with sk-"
                : undefined
            }
          >
            Save settings
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function useSettingsState() {
  const [settings, setSettings] = React.useState<Settings>({
    apiKey: "",
    model: "gpt-4o-mini",
  });
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    setSettings(loadSettings());
    setHydrated(true);
  }, []);

  return { settings, setSettings, hydrated };
}
