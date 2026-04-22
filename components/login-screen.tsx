"use client";

import * as React from "react";
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  ListChecks,
  Shield,
  Sparkles,
  Wand2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { TeacherProfile } from "@/lib/types";
import { saveProfile } from "@/lib/storage";

interface LoginScreenProps {
  onSignIn: (profile: TeacherProfile) => void;
}

export function LoginScreen({ onSignIn }: LoginScreenProps) {
  const [name, setName] = React.useState("");
  const [school, setSchool] = React.useState("");
  const [subject, setSubject] = React.useState("");
  const [touched, setTouched] = React.useState(false);

  const trimmedName = name.trim();
  const valid = trimmedName.length >= 2;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!valid) return;
    const profile: TeacherProfile = {
      id: crypto.randomUUID(),
      name: trimmedName,
      school: school.trim() || undefined,
      subject: subject.trim() || undefined,
      createdAt: Date.now(),
    };
    saveProfile(profile);
    onSignIn(profile);
  }

  return (
    <div className="relative flex min-h-screen bg-surface-base">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(60% 50% at 20% 0%, hsl(var(--primary) / 0.08) 0%, transparent 60%), radial-gradient(50% 40% at 100% 100%, hsl(var(--accent) / 0.08) 0%, transparent 60%)",
        }}
      />

      <div className="relative mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-6 py-12 md:min-h-screen md:grid-cols-[1.1fr_1fr]">
        {/* Left: product story */}
        <section className="flex flex-col justify-center gap-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <Wand2 className="h-4.5 w-4.5" />
            </div>
            <div className="text-sm font-semibold tracking-tight">
              Teacher Workflow AI
            </div>
          </div>

          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-border-strong bg-card px-3 py-1 text-[11px] font-medium text-muted-foreground shadow-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              100% client-side · no server · no telemetry
            </div>
            <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight md:text-[44px]">
              Adapt any lesson into a{" "}
              <span className="bg-gradient-to-br from-primary to-[hsl(243_75%_48%)] bg-clip-text text-transparent">
                classroom-ready pack
              </span>{" "}
              in one click.
            </h1>
            <p className="max-w-xl text-[15px] leading-relaxed text-muted-foreground">
              Paste a reading or upload a PDF. Pick a mode. Get a simplified
              version, ELL scaffolds, a glossary, and a formative quiz —
              generated in parallel, saved on this device.
            </p>
          </div>

          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FeatureItem
              icon={<Sparkles className="h-4 w-4" />}
              title="Simplified version"
              description="Lower reading level, faithful meaning."
            />
            <FeatureItem
              icon={<GraduationCap className="h-4 w-4" />}
              title="ELL scaffolds"
              description="Bolded vocab + sentence frames."
            />
            <FeatureItem
              icon={<BookOpen className="h-4 w-4" />}
              title="Glossary"
              description="6–12 student-friendly terms."
            />
            <FeatureItem
              icon={<ListChecks className="h-4 w-4" />}
              title="Formative quiz"
              description="5 MCQs with answer key."
            />
          </ul>

          <div className="hidden items-center gap-2 text-[11px] text-muted-foreground md:flex">
            <Shield className="h-3.5 w-3.5" />
            Your key and history stay in this browser. Nothing is uploaded to a
            server besides your direct OpenAI calls.
          </div>
        </section>

        {/* Right: sign in card */}
        <section className="md:pl-4">
          <div className="surface-elevated relative overflow-hidden p-7 md:p-9">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"
            />
            <div className="mb-6">
              <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Get started
              </div>
              <h2 className="mt-1 text-xl font-semibold">
                Create your teacher profile
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Local only — there&apos;s no real authentication.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="name">Full name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ms. Rivera"
                  autoFocus
                  autoComplete="name"
                  aria-invalid={touched && !valid}
                />
                {touched && !valid && (
                  <p className="text-xs text-destructive">
                    Please enter at least 2 characters.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="school">
                    School{" "}
                    <span className="font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </Label>
                  <Input
                    id="school"
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                    placeholder="Lincoln Middle School"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="subject">
                    Subject{" "}
                    <span className="font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </Label>
                  <Input
                    id="subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="7th grade Science"
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="accent"
                size="xl"
                className="w-full"
                disabled={!valid}
              >
                Continue
                <ArrowRight />
              </Button>

              <p className="text-[11px] leading-relaxed text-muted-foreground">
                By continuing, you agree that this profile is stored only in
                your browser. After signing in, you&apos;ll be prompted to
                paste your own OpenAI API key.
              </p>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}

function FeatureItem({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <li className="flex items-start gap-3 rounded-lg border border-border bg-card p-3.5 shadow-xs">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
        {icon}
      </span>
      <div className="min-w-0">
        <div className="text-sm font-semibold">{title}</div>
        <div className="mt-0.5 text-xs text-muted-foreground">
          {description}
        </div>
      </div>
    </li>
  );
}
