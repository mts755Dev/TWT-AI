"use client";

import * as React from "react";
import {
  BookOpen,
  FileText,
  ListChecks,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn, formatDate, truncate } from "@/lib/utils";
import type { HistoryEntry, InstructionalMode } from "@/lib/types";
import { INSTRUCTIONAL_MODES } from "@/lib/types";

interface DashboardProps {
  entries: HistoryEntry[];
  teacherName: string;
  onOpen: (entry: HistoryEntry) => void;
  onDelete: (id: string) => void;
  onNewLesson: () => void;
}

type ModeFilter = InstructionalMode | "all";

export function Dashboard({
  entries,
  onOpen,
  onDelete,
  onNewLesson,
}: DashboardProps) {
  const [query, setQuery] = React.useState("");
  const [modeFilter, setModeFilter] = React.useState<ModeFilter>("all");

  const stats = React.useMemo(() => {
    const totalLessons = entries.length;
    const totalQuestions = entries.reduce(
      (acc, e) => acc + (e.result.quiz?.length ?? 0),
      0,
    );
    const totalGlossaryTerms = entries.reduce(
      (acc, e) => acc + (e.result.glossary?.length ?? 0),
      0,
    );
    const byMode = INSTRUCTIONAL_MODES.map((m) => ({
      mode: m,
      count: entries.filter((e) => e.mode === m.value).length,
    }));
    const mostUsed = byMode
      .slice()
      .sort((a, b) => b.count - a.count)
      .find((m) => m.count > 0);
    return {
      totalLessons,
      totalQuestions,
      totalGlossaryTerms,
      byMode,
      mostUsed,
    };
  }, [entries]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (modeFilter !== "all" && e.mode !== modeFilter) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.sourceText.toLowerCase().includes(q)
      );
    });
  }, [entries, query, modeFilter]);

  return (
    <div className="space-y-8">
      {/* Hero / stats */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Lessons transformed"
          value={stats.totalLessons}
          icon={<FileText className="h-4 w-4" />}
          tone="primary"
        />
        <StatCard
          label="Quiz questions created"
          value={stats.totalQuestions}
          icon={<ListChecks className="h-4 w-4" />}
          tone="accent"
        />
        <StatCard
          label="Glossary terms"
          value={stats.totalGlossaryTerms}
          icon={<BookOpen className="h-4 w-4" />}
          tone="primary"
        />
        <StatCard
          label="Most-used mode"
          value={stats.mostUsed?.mode.label ?? "—"}
          valueClassName="text-[22px]"
          icon={<Sparkles className="h-4 w-4" />}
          tone="accent"
        />
      </section>

      {/* Mode breakdown */}
      {stats.totalLessons > 0 && (
        <section className="surface-card p-5 md:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Mode breakdown</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                How you&apos;ve distributed instructional modes across
                transformations.
              </p>
            </div>
          </div>
          <div className="mt-5 space-y-2.5">
            {stats.byMode.map(({ mode, count }) => {
              const pct = stats.totalLessons
                ? Math.round((count / stats.totalLessons) * 100)
                : 0;
              return (
                <div key={mode.value} className="flex items-center gap-3">
                  <div className="w-40 shrink-0 text-[12.5px] font-medium text-foreground">
                    {mode.label}
                  </div>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-500",
                        count === 0 ? "bg-transparent" : "bg-primary",
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="w-16 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                    {count} · {pct}%
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Results */}
      <section className="surface-card">
        <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center md:justify-between md:p-5">
          <div>
            <h2 className="text-sm font-semibold">Your transformations</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Click any card to reopen it in the workspace.
            </p>
          </div>
          <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search titles and text…"
                className="w-full pl-8 sm:w-64"
              />
            </div>
            <Select
              value={modeFilter}
              onValueChange={(v) => setModeFilter(v as ModeFilter)}
            >
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="All modes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All modes</SelectItem>
                {INSTRUCTIONAL_MODES.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {entries.length === 0 ? (
          <EmptyDashboard onNewLesson={onNewLesson} />
        ) : filtered.length === 0 ? (
          <div className="p-14 text-center text-sm text-muted-foreground">
            No results match your filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2 md:p-5 xl:grid-cols-3">
            {filtered.map((entry) => (
              <ResultCard
                key={entry.id}
                entry={entry}
                onOpen={() => onOpen(entry)}
                onDelete={() => onDelete(entry.id)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  tone,
  valueClassName,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  tone: "primary" | "accent";
  valueClassName?: string;
}) {
  return (
    <div className="surface-card relative overflow-hidden p-5 transition-shadow hover:shadow-[var(--shadow-md)]">
      <div className="flex items-center gap-2 text-[12.5px] font-medium text-muted-foreground">
        <span
          className={cn(
            "flex h-6 w-6 items-center justify-center rounded-md",
            tone === "primary"
              ? "bg-primary-soft text-primary"
              : "bg-accent-soft text-accent",
          )}
        >
          {icon}
        </span>
        {label}
      </div>
      <div
        className={cn(
          "mt-3 text-3xl font-semibold tabular-nums tracking-tight",
          valueClassName,
        )}
      >
        {value}
      </div>
    </div>
  );
}

function ResultCard({
  entry,
  onOpen,
  onDelete,
}: {
  entry: HistoryEntry;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const mode =
    INSTRUCTIONAL_MODES.find((m) => m.value === entry.mode)?.label ??
    entry.mode;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card transition-all hover:-translate-y-0.5 hover:border-border-strong hover:shadow-[var(--shadow-md)]">
      <button
        type="button"
        onClick={onOpen}
        className="flex h-full flex-col items-start gap-3 p-4 text-left"
      >
        <div className="flex w-full items-start justify-between gap-2">
          <div className="text-[14px] font-semibold leading-snug">
            {truncate(entry.title, 80)}
          </div>
        </div>

        <p className="line-clamp-3 text-[12.5px] leading-relaxed text-muted-foreground">
          {truncate(entry.sourceText, 240)}
        </p>

        <div className="mt-auto flex w-full flex-wrap items-center gap-1.5 pt-2 text-[11px]">
          <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 font-medium text-primary">
            <Sparkles className="h-3 w-3" />
            {mode}
          </span>
          <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">
            {entry.result.glossary.length} terms
          </span>
          <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">
            {entry.result.quiz.length} Qs
          </span>
          <span className="ml-auto text-muted-foreground">
            {formatDate(entry.createdAt)}
          </span>
        </div>
      </button>

      <button
        type="button"
        aria-label="Delete entry"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        className="absolute right-2.5 top-2.5 inline-flex h-7 w-7 items-center justify-center rounded-md bg-card text-muted-foreground opacity-0 shadow-xs transition-opacity hover:text-destructive group-hover:opacity-100"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </article>
  );
}

function EmptyDashboard({ onNewLesson }: { onNewLesson: () => void }) {
  return (
    <div className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40 dot-grid"
      />
      <div className="relative flex flex-col items-center justify-center gap-3 p-14 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <Sparkles className="h-6 w-6" />
        </div>
        <div className="text-base font-semibold">No transformations yet</div>
        <p className="max-w-sm text-xs text-muted-foreground">
          Head to the workspace, paste or upload a lesson, and generate your
          first set of classroom-ready materials.
        </p>
        <Button variant="accent" onClick={onNewLesson}>
          <Plus />
          Create your first lesson
        </Button>
      </div>
    </div>
  );
}
