"use client";

import * as React from "react";
import {
  BookMarked,
  Info,
  Languages,
  ListOrdered,
  SquarePen,
  Trees,
} from "lucide-react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { INSTRUCTIONAL_MODES, type InstructionalMode } from "@/lib/types";

const MODE_ICONS: Record<
  InstructionalMode,
  React.ComponentType<{ className?: string }>
> = {
  plain: SquarePen,
  step_by_step: ListOrdered,
  analogy: Trees,
  vocabulary_first: BookMarked,
  real_life: Languages,
};

interface ModeSelectorProps {
  mode: InstructionalMode;
  onModeChange: (m: InstructionalMode) => void;
  customInstruction: string;
  onCustomInstructionChange: (s: string) => void;
}

export function ModeSelector({
  mode,
  onModeChange,
  customInstruction,
  onCustomInstructionChange,
}: ModeSelectorProps) {
  const active = INSTRUCTIONAL_MODES.find((m) => m.value === mode);

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <Label className="text-[12.5px] font-medium">
            Instructional mode
          </Label>
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {INSTRUCTIONAL_MODES.findIndex((m) => m.value === mode) + 1} /{" "}
            {INSTRUCTIONAL_MODES.length}
          </span>
        </div>

        <div role="radiogroup" className="mt-2 grid grid-cols-2 gap-2">
          {INSTRUCTIONAL_MODES.map((m) => {
            const Icon = MODE_ICONS[m.value];
            const isActive = m.value === mode;
            return (
              <button
                key={m.value}
                type="button"
                role="radio"
                aria-checked={isActive}
                title={m.description}
                onClick={() => onModeChange(m.value)}
                className={cn(
                  "group relative flex items-center gap-2.5 rounded-md border px-3 py-2 text-left transition-all",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                  isActive
                    ? "border-primary bg-primary-soft shadow-[0_0_0_3px_hsl(var(--primary)/0.08)]"
                    : "border-border bg-card hover:border-border-strong hover:bg-muted",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground group-hover:bg-background",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span
                  className={cn(
                    "min-w-0 truncate text-[13px] font-medium",
                    isActive ? "text-primary" : "text-foreground",
                  )}
                >
                  {m.label}
                </span>
              </button>
            );
          })}
        </div>

        {active && (
          <div className="mt-2.5 flex items-start gap-2 rounded-md border border-border bg-muted/50 px-3 py-2 text-[11.5px] leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 h-3 w-3 shrink-0 text-primary" />
            <span>
              <span className="font-medium text-foreground">
                {active.label}:
              </span>{" "}
              {active.description}
            </span>
          </div>
        )}
      </div>

      <div>
        <Label htmlFor="custom" className="text-[12.5px] font-medium">
          Custom instruction{" "}
          <span className="font-normal text-muted-foreground">
            (optional)
          </span>
        </Label>
        <Textarea
          id="custom"
          placeholder="e.g. Focus on photosynthesis vocabulary for 7th grade ELL students."
          value={customInstruction}
          onChange={(e) => onCustomInstructionChange(e.target.value)}
          rows={2}
          className="mt-1.5 min-h-[62px]"
        />
      </div>
    </div>
  );
}
