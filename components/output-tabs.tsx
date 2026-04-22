"use client";

import * as React from "react";
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  GraduationCap,
  ListChecks,
  Loader2,
  Sparkles,
} from "lucide-react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import type {
  GlossaryEntry,
  QuizQuestion,
  TransformationResult,
} from "@/lib/types";
import { cn } from "@/lib/utils";

export type TaskStatus = "idle" | "running" | "done" | "error";

export interface OutputState {
  result: Partial<TransformationResult>;
  statuses: {
    simplified: TaskStatus;
    supported: TaskStatus;
    glossary: TaskStatus;
    quiz: TaskStatus;
  };
  errors: Partial<Record<keyof OutputState["statuses"], string>>;
}

interface OutputTabsProps {
  state: OutputState;
  anyRunning: boolean;
  neverRun: boolean;
}

export function OutputTabs({ state, anyRunning, neverRun }: OutputTabsProps) {
  const { result, statuses, errors } = state;

  if (neverRun) {
    return <EmptyState />;
  }

  return (
    <div className="surface-card">
      <div className="flex flex-col items-start justify-between gap-3 border-b border-border p-4 md:flex-row md:items-center md:p-5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold">Generated outputs</h2>
        </div>
        <ProgressStrip statuses={statuses} />
      </div>

      <div className="p-4 md:p-5">
        <Tabs defaultValue="simplified" className="w-full">
          <TabsList className="w-full justify-start bg-muted">
            <TabsTrigger value="simplified" className="gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Simplified
              <StatusDot status={statuses.simplified} />
            </TabsTrigger>
            <TabsTrigger value="supported" className="gap-1.5">
              <GraduationCap className="h-3.5 w-3.5" />
              ELL supported
              <StatusDot status={statuses.supported} />
            </TabsTrigger>
            <TabsTrigger value="glossary" className="gap-1.5">
              <BookOpen className="h-3.5 w-3.5" />
              Glossary
              <StatusDot status={statuses.glossary} />
            </TabsTrigger>
            <TabsTrigger value="quiz" className="gap-1.5">
              <ListChecks className="h-3.5 w-3.5" />
              Quiz
              <StatusDot status={statuses.quiz} />
            </TabsTrigger>
          </TabsList>

          <TabsContent value="simplified">
            <TextPanel
              label="Simplified version"
              status={statuses.simplified}
              text={result.simplified}
              error={errors.simplified}
            />
          </TabsContent>
          <TabsContent value="supported">
            <TextPanel
              label="ELL-supported version"
              status={statuses.supported}
              text={result.supported}
              error={errors.supported}
            />
          </TabsContent>
          <TabsContent value="glossary">
            <GlossaryPanel
              entries={result.glossary ?? null}
              status={statuses.glossary}
              error={errors.glossary}
            />
          </TabsContent>
          <TabsContent value="quiz">
            <QuizPanel
              questions={result.quiz ?? null}
              status={statuses.quiz}
              error={errors.quiz}
            />
          </TabsContent>
        </Tabs>

        {anyRunning && (
          <div className="mt-4 flex items-center gap-2 text-[11.5px] text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
            Streaming results as each OpenAI call completes…
          </div>
        )}
      </div>
    </div>
  );
}

function ProgressStrip({ statuses }: { statuses: OutputState["statuses"] }) {
  const labels: {
    key: keyof OutputState["statuses"];
    label: string;
  }[] = [
    { key: "simplified", label: "Simplified" },
    { key: "supported", label: "ELL" },
    { key: "glossary", label: "Glossary" },
    { key: "quiz", label: "Quiz" },
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      {labels.map(({ key, label }) => (
        <div
          key={key}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px]",
            statuses[key] === "done"
              ? "border-accent/30 bg-accent-soft text-accent"
              : statuses[key] === "running"
                ? "border-primary/30 bg-primary-soft text-primary"
                : statuses[key] === "error"
                  ? "border-destructive/30 bg-destructive/10 text-destructive"
                  : "border-border bg-card text-muted-foreground",
          )}
        >
          <StatusIcon status={statuses[key]} />
          {label}
        </div>
      ))}
    </div>
  );
}

function StatusIcon({ status }: { status: TaskStatus }) {
  if (status === "running")
    return <Loader2 className="h-3 w-3 animate-spin" />;
  if (status === "done") return <CheckCircle2 className="h-3 w-3" />;
  if (status === "error") return <AlertCircle className="h-3 w-3" />;
  return <span className="h-1.5 w-1.5 rounded-full bg-current opacity-50" />;
}

function StatusDot({ status }: { status: TaskStatus }) {
  if (status === "idle") return null;
  return (
    <span
      className={cn(
        "ml-0.5 inline-flex h-3.5 w-3.5 items-center justify-center rounded-full",
        status === "running" && "text-primary",
        status === "done" && "text-accent",
        status === "error" && "text-destructive",
      )}
    >
      <StatusIcon status={status} />
    </span>
  );
}

function EmptyState() {
  return (
    <div className="surface-card relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40 dot-grid"
      />
      <div className="relative flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="text-sm font-semibold">
          Your transformations will show up here
        </div>
        <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
          Paste or upload a lesson, pick a mode, and click Generate to produce
          a simplified version, ELL scaffolds, a glossary, and a 5-question
          quiz — all at once.
        </p>
      </div>
    </div>
  );
}

function CopyButton({ text }: { text: string; label?: string }) {
  const [copied, setCopied] = React.useState(false);
  const { toast } = useToast();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast({ title: "Copied to clipboard", variant: "success" });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast({ title: "Could not copy", variant: "error" });
    }
  }

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={handleCopy}
      className={cn(copied && "border-accent text-accent")}
    >
      {copied ? <Check /> : <Copy />}
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}

function PanelHeader({
  label,
  status,
  copyText,
}: {
  label: string;
  status: TaskStatus;
  copyText?: string;
}) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="text-[13px] font-semibold">{label}</div>
        <StatusPill status={status} />
      </div>
      {copyText ? <CopyButton text={copyText} /> : null}
    </div>
  );
}

function StatusPill({ status }: { status: TaskStatus }) {
  if (status === "idle") return null;
  const map = {
    running: {
      cls: "bg-primary-soft text-primary",
      label: "Generating",
    },
    done: { cls: "bg-accent-soft text-accent", label: "Ready" },
    error: { cls: "bg-destructive/10 text-destructive", label: "Error" },
  } as const;
  const style = map[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
        style.cls,
      )}
    >
      <StatusIcon status={status} />
      {style.label}
    </span>
  );
}

function TextPanel({
  label,
  status,
  text,
  error,
}: {
  label: string;
  status: TaskStatus;
  text?: string;
  error?: string;
}) {
  return (
    <div>
      <PanelHeader
        label={label}
        status={status}
        copyText={text && status === "done" ? text : undefined}
      />
      <div className="rounded-lg border border-border bg-card">
        <div className="max-h-[520px] overflow-y-auto slim-scroll">
          {status === "error" ? (
            <ErrorBox message={error ?? "Something went wrong."} />
          ) : status === "running" && !text ? (
            <SkeletonLines />
          ) : text ? (
            <div className="prose-reader p-5">
              <MarkdownLite text={text} />
            </div>
          ) : (
            <SkeletonLines />
          )}
        </div>
      </div>
    </div>
  );
}

function GlossaryPanel({
  entries,
  status,
  error,
}: {
  entries: GlossaryEntry[] | null;
  status: TaskStatus;
  error?: string;
}) {
  const plain =
    entries && entries.length
      ? entries.map((e) => `• ${e.term}: ${e.definition}`).join("\n")
      : undefined;

  return (
    <div>
      <PanelHeader
        label="Key vocabulary"
        status={status}
        copyText={plain && status === "done" ? plain : undefined}
      />
      <div className="rounded-lg border border-border bg-card">
        <div className="max-h-[520px] overflow-y-auto slim-scroll">
          {status === "error" ? (
            <ErrorBox message={error ?? "Something went wrong."} />
          ) : !entries || entries.length === 0 ? (
            status === "done" ? (
              <div className="p-5 text-sm text-muted-foreground">
                No glossary entries were returned.
              </div>
            ) : (
              <SkeletonLines />
            )
          ) : (
            <ul className="divide-y divide-border">
              {entries.map((entry, i) => (
                <li key={i} className="p-4">
                  <div className="text-sm font-semibold text-primary">
                    {entry.term}
                  </div>
                  <div className="mt-1 text-[14px] leading-relaxed text-foreground">
                    {entry.definition}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function QuizPanel({
  questions,
  status,
  error,
}: {
  questions: QuizQuestion[] | null;
  status: TaskStatus;
  error?: string;
}) {
  const plain =
    questions && questions.length
      ? questions
          .map((q, i) => {
            const choices = q.choices
              .map(
                (c, idx) =>
                  `   ${String.fromCharCode(65 + idx)}. ${c}`,
              )
              .join("\n");
            return `${i + 1}. ${q.question}\n${choices}\n   Answer: ${q.answer}${
              q.explanation ? `\n   Why: ${q.explanation}` : ""
            }`;
          })
          .join("\n\n")
      : undefined;

  return (
    <div>
      <PanelHeader
        label="Formative quiz"
        status={status}
        copyText={plain && status === "done" ? plain : undefined}
      />
      <div className="rounded-lg border border-border bg-card">
        <div className="max-h-[520px] overflow-y-auto slim-scroll">
          {status === "error" ? (
            <ErrorBox message={error ?? "Something went wrong."} />
          ) : !questions || questions.length === 0 ? (
            status === "done" ? (
              <div className="p-5 text-sm text-muted-foreground">
                No quiz questions were returned.
              </div>
            ) : (
              <SkeletonLines />
            )
          ) : (
            <ol className="divide-y divide-border">
              {questions.map((q, i) => (
                <QuizItem key={i} index={i} q={q} />
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}

function QuizItem({ index, q }: { index: number; q: QuizQuestion }) {
  const [revealed, setRevealed] = React.useState(false);
  const [picked, setPicked] = React.useState<string | null>(null);

  return (
    <li className="p-4">
      <div className="text-[13.5px] font-medium leading-snug">
        <span className="text-muted-foreground">{index + 1}.</span>{" "}
        {q.question}
      </div>
      <ul className="mt-3 space-y-1.5">
        {q.choices.map((c, ci) => {
          const isAnswer = c === q.answer;
          const isPicked = picked === c;
          return (
            <li key={ci}>
              <button
                type="button"
                onClick={() => {
                  setPicked(c);
                  setRevealed(true);
                }}
                className={cn(
                  "flex w-full items-start gap-2 rounded-md border px-3 py-2 text-left text-[13.5px] transition-colors",
                  "hover:bg-muted",
                  revealed && isAnswer && "border-accent/40 bg-accent-soft text-foreground",
                  revealed &&
                    isPicked &&
                    !isAnswer &&
                    "border-destructive/40 bg-destructive/10",
                  !revealed && "border-border",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-md text-[10px] font-semibold",
                    revealed && isAnswer
                      ? "bg-accent text-accent-foreground"
                      : revealed && isPicked && !isAnswer
                        ? "bg-destructive text-destructive-foreground"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  {String.fromCharCode(65 + ci)}
                </span>
                <span>{c}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {revealed && (
        <div className="mt-3 rounded-md border border-border bg-muted/60 px-3 py-2 text-[12px] text-muted-foreground">
          <span className="font-medium text-foreground">Answer:</span>{" "}
          {q.answer}
          {q.explanation && <div className="mt-1">{q.explanation}</div>}
        </div>
      )}
    </li>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 p-5 text-sm text-destructive">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0">
        <div className="font-medium">This task failed</div>
        <div className="mt-1 text-xs text-destructive/80">{message}</div>
      </div>
    </div>
  );
}

function SkeletonLines() {
  return (
    <div className="space-y-2.5 p-5">
      {[100, 92, 80, 96, 70].map((w, i) => (
        <div
          key={i}
          className="relative h-3 overflow-hidden rounded bg-muted"
          style={{ width: `${w}%` }}
        >
          <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-background/80 to-transparent" />
        </div>
      ))}
    </div>
  );
}

/**
 * Lightweight markdown renderer for AI output. Handles headings, bold,
 * italics, inline code, and basic lists — enough without pulling in a parser.
 */
function MarkdownLite({ text }: { text: string }) {
  const lines = text.split("\n");
  const nodes: React.ReactNode[] = [];
  let buffer: string[] = [];
  let listType: "ul" | "ol" | null = null;

  function flushList() {
    if (!listType) return;
    const items = buffer.map((line, i) => (
      <li key={`${listType}-${nodes.length}-${i}`}>
        <Inline text={line} />
      </li>
    ));
    nodes.push(
      listType === "ul" ? (
        <ul key={`ul-${nodes.length}`}>{items}</ul>
      ) : (
        <ol key={`ol-${nodes.length}`}>{items}</ol>
      ),
    );
    buffer = [];
    listType = null;
  }

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flushList();
      nodes.push(<div key={`sp-${nodes.length}`} className="h-2" />);
      continue;
    }

    const ulMatch = line.match(/^\s*[-*•]\s+(.*)$/);
    const olMatch = line.match(/^\s*\d+[.)]\s+(.*)$/);
    const heading = line.match(/^(#{1,3})\s+(.*)$/);

    if (heading) {
      flushList();
      const level = heading[1].length;
      const content = heading[2];
      nodes.push(
        level === 1 ? (
          <h1 key={`h-${nodes.length}`}>
            <Inline text={content} />
          </h1>
        ) : level === 2 ? (
          <h2 key={`h-${nodes.length}`}>
            <Inline text={content} />
          </h2>
        ) : (
          <h3 key={`h-${nodes.length}`}>
            <Inline text={content} />
          </h3>
        ),
      );
      continue;
    }

    if (ulMatch) {
      if (listType !== "ul") flushList();
      listType = "ul";
      buffer.push(ulMatch[1]);
      continue;
    }
    if (olMatch) {
      if (listType !== "ol") flushList();
      listType = "ol";
      buffer.push(olMatch[1]);
      continue;
    }

    flushList();
    nodes.push(
      <p key={`p-${nodes.length}`}>
        <Inline text={line} />
      </p>,
    );
  }
  flushList();

  return <>{nodes}</>;
}

function Inline({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let remaining = text;
  let key = 0;
  const patterns: {
    regex: RegExp;
    render: (m: string) => React.ReactNode;
  }[] = [
    {
      regex: /\*\*([^*]+)\*\*/,
      render: (m) => <strong key={key++}>{m}</strong>,
    },
    {
      regex: /_([^_]+)_|\*([^*]+)\*/,
      render: (m) => <em key={key++}>{m}</em>,
    },
    {
      regex: /`([^`]+)`/,
      render: (m) => <code key={key++}>{m}</code>,
    },
  ];

  while (remaining.length) {
    let earliest: {
      index: number;
      length: number;
      node: React.ReactNode;
    } | null = null;
    for (const p of patterns) {
      const m = remaining.match(p.regex);
      if (m && m.index !== undefined) {
        const inner = m[1] ?? m[2] ?? "";
        if (!earliest || m.index < earliest.index) {
          earliest = {
            index: m.index,
            length: m[0].length,
            node: p.render(inner),
          };
        }
      }
    }
    if (!earliest) {
      parts.push(remaining);
      break;
    }
    if (earliest.index > 0) {
      parts.push(remaining.slice(0, earliest.index));
    }
    parts.push(earliest.node);
    remaining = remaining.slice(earliest.index + earliest.length);
  }
  return <>{parts}</>;
}
