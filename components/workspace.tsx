"use client";

import * as React from "react";
import {
  CornerDownLeft,
  FileText,
  Loader2,
  Sparkles,
  StopCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FileDrop } from "@/components/file-drop";
import { ModeSelector } from "@/components/mode-selector";
import { OutputTabs, type OutputState } from "@/components/output-tabs";
import { SettingsModal, useSettingsState } from "@/components/settings-modal";
import { LoginScreen } from "@/components/login-screen";
import { Dashboard } from "@/components/dashboard";
import { AppShell, type ViewKey } from "@/components/app-shell";
import { useToast } from "@/components/ui/toast";
import {
  addHistoryEntry,
  clearProfile,
  deleteHistoryEntry,
  loadHistory,
  loadProfile,
  saveHistory,
} from "@/lib/storage";
import type {
  HistoryEntry,
  InstructionalMode,
  TeacherProfile,
  TransformationResult,
} from "@/lib/types";
import { startTransformations, suggestTitle } from "@/lib/openai";
import { cn, truncate } from "@/lib/utils";

const MIN_CHARS = 80;

export function Workspace() {
  const [profile, setProfile] = React.useState<TeacherProfile | null>(null);
  const [hydratedProfile, setHydratedProfile] = React.useState(false);

  React.useEffect(() => {
    setProfile(loadProfile());
    setHydratedProfile(true);
  }, []);

  if (!hydratedProfile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-base">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      </div>
    );
  }

  if (!profile) {
    return <LoginScreen onSignIn={setProfile} />;
  }

  return (
    <AuthenticatedWorkspace
      profile={profile}
      onSignOut={() => {
        clearProfile();
        setProfile(null);
      }}
    />
  );
}

const IDLE_OUTPUT: OutputState = {
  result: {},
  statuses: {
    simplified: "idle",
    supported: "idle",
    glossary: "idle",
    quiz: "idle",
  },
  errors: {},
};

function AuthenticatedWorkspace({
  profile,
  onSignOut,
}: {
  profile: TeacherProfile;
  onSignOut: () => void;
}) {
  const { settings, setSettings, hydrated } = useSettingsState();
  const { toast } = useToast();

  const [view, setView] = React.useState<ViewKey>("dashboard");
  const [sourceText, setSourceText] = React.useState("");
  const [fileName, setFileName] = React.useState<string | null>(null);
  const [mode, setMode] = React.useState<InstructionalMode>("plain");
  const [customInstruction, setCustomInstruction] = React.useState("");

  const [output, setOutput] = React.useState<OutputState>(IDLE_OUTPUT);
  const [neverRun, setNeverRun] = React.useState(true);
  const [activeHistoryId, setActiveHistoryId] = React.useState<string | null>(
    null,
  );
  const [history, setHistory] = React.useState<HistoryEntry[]>([]);
  const [settingsOpen, setSettingsOpen] = React.useState(false);

  const abortRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    const list = loadHistory();
    setHistory(list);
    if (list.length === 0) setView("workspace");
  }, []);

  React.useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  // First-run nudge: open Settings when no API key yet.
  const promptedRef = React.useRef(false);
  React.useEffect(() => {
    if (!hydrated || promptedRef.current) return;
    promptedRef.current = true;
    if (!settings.apiKey) setSettingsOpen(true);
  }, [hydrated, settings.apiKey]);

  const trimmedLen = sourceText.trim().length;
  const anyRunning = Object.values(output.statuses).some(
    (s) => s === "running",
  );
  const allDone =
    output.statuses.simplified === "done" &&
    output.statuses.supported === "done" &&
    output.statuses.glossary === "done" &&
    output.statuses.quiz === "done";
  const canGenerate =
    hydrated && !!settings.apiKey && trimmedLen >= MIN_CHARS && !anyRunning;

  async function handleGenerate() {
    if (!settings.apiKey) {
      setSettingsOpen(true);
      toast({
        title: "Add your OpenAI API key",
        description: "Open settings and paste a key to start generating.",
      });
      return;
    }
    if (trimmedLen < MIN_CHARS) {
      toast({
        title: "Add more source text",
        description: `Please provide at least ${MIN_CHARS} characters.`,
      });
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setNeverRun(false);
    setActiveHistoryId(null);
    setOutput({
      result: {},
      statuses: {
        simplified: "running",
        supported: "running",
        glossary: "running",
        quiz: "running",
      },
      errors: {},
    });

    const tasks = startTransformations({
      apiKey: settings.apiKey,
      model: settings.model,
      mode,
      customInstruction: customInstruction.trim() || undefined,
      sourceText,
      signal: controller.signal,
    });

    const wire = <K extends keyof TransformationResult>(
      key: K,
      promise: Promise<TransformationResult[K]>,
    ) =>
      promise
        .then((value) => {
          if (controller.signal.aborted) return;
          setOutput((prev) => ({
            ...prev,
            result: { ...prev.result, [key]: value },
            statuses: { ...prev.statuses, [key]: "done" },
          }));
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          const message =
            err instanceof Error ? err.message : "Something went wrong";
          setOutput((prev) => ({
            ...prev,
            statuses: { ...prev.statuses, [key]: "error" },
            errors: { ...prev.errors, [key]: message },
          }));
        });

    const wireCalls = [
      wire("simplified", tasks.simplified),
      wire("supported", tasks.supported),
      wire("glossary", tasks.glossary),
      wire("quiz", tasks.quiz),
    ];

    try {
      const [transformations, title] = await Promise.all([
        tasks.all,
        suggestTitle({
          apiKey: settings.apiKey,
          model: settings.model,
          sourceText,
          signal: controller.signal,
        }),
      ]);
      await Promise.allSettled(wireCalls);

      if (controller.signal.aborted) return;

      const entry: HistoryEntry = {
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        title:
          title || fileName || truncate(sourceText, 60) || "Untitled lesson",
        mode,
        customInstruction: customInstruction.trim() || undefined,
        sourceText,
        result: transformations,
      };
      const next = addHistoryEntry(entry);
      setHistory(next);
      setActiveHistoryId(entry.id);
      toast({
        title: "Transformations ready",
        description: "Saved to history on this device.",
        variant: "success",
      });
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
      const message = err instanceof Error ? err.message : "Something went wrong";
      toast({
        title: "Generation failed",
        description: message,
        variant: "error",
      });
    }
  }

  function handleCancel() {
    abortRef.current?.abort();
    setOutput((prev) => {
      const statuses = { ...prev.statuses };
      (Object.keys(statuses) as (keyof typeof statuses)[]).forEach((k) => {
        if (statuses[k] === "running") statuses[k] = "idle";
      });
      return { ...prev, statuses };
    });
  }

  function handleSelectHistory(entry: HistoryEntry) {
    abortRef.current?.abort();
    setSourceText(entry.sourceText);
    setMode(entry.mode);
    setCustomInstruction(entry.customInstruction ?? "");
    setOutput({
      result: entry.result,
      statuses: {
        simplified: "done",
        supported: "done",
        glossary: "done",
        quiz: "done",
      },
      errors: {},
    });
    setNeverRun(false);
    setActiveHistoryId(entry.id);
    setFileName(null);
    setView("workspace");
  }

  function handleDeleteHistory(id: string) {
    const next = deleteHistoryEntry(id);
    setHistory(next);
    if (activeHistoryId === id) setActiveHistoryId(null);
  }

  function handleClearHistory() {
    saveHistory([]);
    setHistory([]);
    setActiveHistoryId(null);
  }

  function handleNewLesson() {
    abortRef.current?.abort();
    setSourceText("");
    setCustomInstruction("");
    setMode("plain");
    setOutput(IDLE_OUTPUT);
    setNeverRun(true);
    setActiveHistoryId(null);
    setFileName(null);
    setView("workspace");
  }

  // Cmd/Ctrl+Enter to generate from anywhere in the workspace.
  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        if (view === "workspace" && canGenerate) void handleGenerate();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, canGenerate, sourceText, mode, customInstruction, settings.apiKey]);

  const topbarTitle =
    view === "dashboard" ? "Dashboard" : activeHistoryId ? "Editing lesson" : "Workspace";
  const topbarSubtitle =
    view === "dashboard"
      ? `Welcome back, ${profile.name.split(" ")[0]}`
      : activeHistoryId
        ? "Restored from history"
        : "Paste or upload source material to begin";

  const topbarActions =
    view === "workspace" ? (
      <GenerateButton
        loading={anyRunning}
        disabled={!canGenerate}
        onClick={handleGenerate}
        onCancel={handleCancel}
      />
    ) : (
      <Button variant="accent" onClick={handleNewLesson}>
        <Sparkles />
        New lesson
      </Button>
    );

  return (
    <>
      <AppShell
        profile={profile}
        view={view}
        onViewChange={setView}
        history={history}
        activeHistoryId={activeHistoryId}
        onSelectHistory={handleSelectHistory}
        onDeleteHistory={handleDeleteHistory}
        hasApiKey={!!settings.apiKey}
        hydrated={hydrated}
        onOpenSettings={() => setSettingsOpen(true)}
        onSignOut={onSignOut}
        topbarTitle={topbarTitle}
        topbarSubtitle={topbarSubtitle}
        topbarActions={topbarActions}
      >
        {view === "dashboard" ? (
          <Dashboard
            entries={history}
            teacherName={profile.name}
            onOpen={handleSelectHistory}
            onDelete={handleDeleteHistory}
            onNewLesson={handleNewLesson}
          />
        ) : (
          <WorkspaceView
            sourceText={sourceText}
            onSourceTextChange={(t) => {
              setSourceText(t);
              if (fileName) setFileName(null);
            }}
            fileName={fileName}
            onFileExtracted={(text, name) => {
              setSourceText(text);
              setFileName(name);
            }}
            trimmedLen={trimmedLen}
            mode={mode}
            onModeChange={setMode}
            customInstruction={customInstruction}
            onCustomInstructionChange={setCustomInstruction}
            output={output}
            anyRunning={anyRunning}
            allDone={allDone}
            neverRun={neverRun}
            historyClearable={history.length > 0}
            onClearHistory={handleClearHistory}
          />
        )}
      </AppShell>

      <SettingsModal
        settings={settings}
        onSettingsChange={setSettings}
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        trigger={null}
      />
    </>
  );
}

function WorkspaceView({
  sourceText,
  onSourceTextChange,
  fileName,
  onFileExtracted,
  trimmedLen,
  mode,
  onModeChange,
  customInstruction,
  onCustomInstructionChange,
  output,
  anyRunning,
  allDone,
  neverRun,
  historyClearable,
  onClearHistory,
}: {
  sourceText: string;
  onSourceTextChange: (t: string) => void;
  fileName: string | null;
  onFileExtracted: (text: string, fileName: string) => void;
  trimmedLen: number;
  mode: InstructionalMode;
  onModeChange: (m: InstructionalMode) => void;
  customInstruction: string;
  onCustomInstructionChange: (s: string) => void;
  output: OutputState;
  anyRunning: boolean;
  allDone: boolean;
  neverRun: boolean;
  historyClearable: boolean;
  onClearHistory: () => void;
}) {
  const charOk = trimmedLen >= MIN_CHARS;
  return (
    <div className="space-y-5">
      {/* Source + Configuration side by side on large screens, stacked otherwise */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
        <section className="surface-card flex flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3 md:px-5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary-soft text-primary">
                <FileText className="h-3.5 w-3.5" />
              </div>
              <div>
                <div className="text-[13px] font-semibold">Source material</div>
                <div className="text-[11px] text-muted-foreground">
                  Paste text or upload a .txt / .md / .pdf
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <span
                className={cn(
                  "tabular-nums",
                  charOk ? "text-muted-foreground" : "text-warning",
                )}
              >
                {trimmedLen.toLocaleString()} chars
              </span>
              <span className="text-border-strong">·</span>
              <span>min {MIN_CHARS}</span>
            </div>
          </div>
          <div className="space-y-3 p-4 md:p-5">
            <FileDrop onExtracted={onFileExtracted} />
            <Textarea
              id="source"
              placeholder="Paste a passage, article, or lesson plan here — or drop a file above."
              value={sourceText}
              onChange={(e) => onSourceTextChange(e.target.value)}
              rows={12}
              className="min-h-[280px] text-[14px] leading-[1.65]"
            />
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>
                Tip: Press{" "}
                <kbd className="kbd">⌘</kbd>
                <span className="mx-0.5">/</span>
                <kbd className="kbd">Ctrl</kbd>
                <span className="mx-0.5">+</span>
                <kbd className="kbd">Enter</kbd> to generate.
              </span>
              {fileName && (
                <span className="truncate" title={fileName}>
                  from {fileName}
                </span>
              )}
            </div>
          </div>
        </section>

        <section className="surface-card flex flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3 md:px-5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary-soft text-primary">
                <Sparkles className="h-3.5 w-3.5" />
              </div>
              <div>
                <div className="text-[13px] font-semibold">Configuration</div>
                <div className="text-[11px] text-muted-foreground">
                  Choose how the model transforms the source
                </div>
              </div>
            </div>
            {historyClearable && (
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-destructive"
                onClick={onClearHistory}
              >
                Clear history
              </Button>
            )}
          </div>
          <div className="p-4 md:p-5">
            <ModeSelector
              mode={mode}
              onModeChange={onModeChange}
              customInstruction={customInstruction}
              onCustomInstructionChange={onCustomInstructionChange}
            />
          </div>
        </section>
      </div>

      <OutputTabs state={output} anyRunning={anyRunning} neverRun={neverRun} />

      {allDone && !anyRunning && (
        <div className="rounded-lg border border-accent/30 bg-accent-soft px-4 py-2.5 text-[12px] text-accent">
          All four outputs are ready. Use the copy buttons on each tab to bring
          them into your slides, doc, or LMS.
        </div>
      )}
    </div>
  );
}

function GenerateButton({
  loading,
  disabled,
  onClick,
  onCancel,
}: {
  loading: boolean;
  disabled: boolean;
  onClick: () => void;
  onCancel: () => void;
}) {
  if (loading) {
    return (
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={onCancel}>
          <StopCircle />
          Cancel
        </Button>
        <Button variant="accent" size="default" disabled>
          <Loader2 className="animate-spin" />
          Generating…
        </Button>
      </div>
    );
  }
  return (
    <Button
      variant="accent"
      size="default"
      onClick={onClick}
      disabled={disabled}
      className="min-w-[140px]"
    >
      <Sparkles />
      Generate
      <kbd className="hidden items-center gap-0.5 rounded border border-white/30 bg-white/10 px-1.5 py-0.5 text-[10px] font-medium md:inline-flex">
        <CornerDownLeft className="h-3 w-3" />
      </kbd>
    </Button>
  );
}
