import type {
  GlossaryEntry,
  InstructionalMode,
  QuizQuestion,
  TransformationResult,
} from "./types";
import { INSTRUCTIONAL_MODES } from "./types";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";

interface CallOptions {
  apiKey: string;
  model: string;
  mode: InstructionalMode;
  customInstruction?: string;
  sourceText: string;
  signal?: AbortSignal;
}

function modeLabel(mode: InstructionalMode): string {
  return (
    INSTRUCTIONAL_MODES.find((m) => m.value === mode)?.label ?? "Plain Language"
  );
}

function modeDescription(mode: InstructionalMode): string {
  return (
    INSTRUCTIONAL_MODES.find((m) => m.value === mode)?.description ??
    "Use simple, direct language."
  );
}

async function chat({
  apiKey,
  model,
  system,
  user,
  jsonMode,
  signal,
}: {
  apiKey: string;
  model: string;
  system: string;
  user: string;
  jsonMode?: boolean;
  signal?: AbortSignal;
}): Promise<string> {
  const body: Record<string, unknown> = {
    model,
    temperature: 0.4,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  };
  if (jsonMode) {
    body.response_format = { type: "json_object" };
  }

  const res = await fetch(OPENAI_URL, {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `OpenAI error ${res.status}: ${text || res.statusText}`.slice(0, 500),
    );
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return data.choices?.[0]?.message?.content?.trim() ?? "";
}

function modeClause(mode: InstructionalMode, custom?: string): string {
  const base = `Instructional mode: ${modeLabel(mode)} — ${modeDescription(mode)}`;
  const extra = custom?.trim()
    ? `\nAdditional teacher instructions: ${custom.trim()}`
    : "";
  return base + extra;
}

async function runSimplified(opts: CallOptions): Promise<string> {
  const system =
    "You rewrite instructional material for K–12 classrooms. Keep meaning accurate. Respond in clean Markdown only — no preamble.";
  const user = `${modeClause(opts.mode, opts.customInstruction)}

Rewrite the following source text as a SIMPLIFIED VERSION at a noticeably lower reading level (aim ~grades 4–6) while preserving all key concepts. Use short sentences and concrete words.

SOURCE:
"""
${opts.sourceText}
"""`;
  return chat({
    apiKey: opts.apiKey,
    model: opts.model,
    system,
    user,
    signal: opts.signal,
  });
}

async function runSupported(opts: CallOptions): Promise<string> {
  const system =
    "You adapt instructional material for English Language Learners (ELL). Respond in clean Markdown only — no preamble.";
  const user = `${modeClause(opts.mode, opts.customInstruction)}

Produce an ELL-SUPPORTED VERSION of the source. Include:
- Short sentences with predictable syntax.
- Bold key vocabulary inline on first use.
- Parenthetical simple definitions after each bolded term.
- A brief "Sentence frames" section at the end with 3 frames students can reuse.

SOURCE:
"""
${opts.sourceText}
"""`;
  return chat({
    apiKey: opts.apiKey,
    model: opts.model,
    system,
    user,
    signal: opts.signal,
  });
}

async function runGlossary(opts: CallOptions): Promise<GlossaryEntry[]> {
  const system =
    'You extract glossaries. Respond ONLY with JSON of the shape {"entries":[{"term":"...","definition":"..."}]}.';
  const user = `${modeClause(opts.mode, opts.customInstruction)}

Extract 6–12 of the most important terms from the source and write a clear, student-friendly one-sentence definition for each. Return JSON only.

SOURCE:
"""
${opts.sourceText}
"""`;
  const raw = await chat({
    apiKey: opts.apiKey,
    model: opts.model,
    system,
    user,
    jsonMode: true,
    signal: opts.signal,
  });
  const parsed = JSON.parse(raw) as { entries?: GlossaryEntry[] };
  return Array.isArray(parsed.entries) ? parsed.entries : [];
}

async function runQuiz(opts: CallOptions): Promise<QuizQuestion[]> {
  const system =
    'You write formative assessments. Respond ONLY with JSON of shape {"questions":[{"question":"...","choices":["A","B","C","D"],"answer":"A","explanation":"..."}]}.';
  const user = `${modeClause(opts.mode, opts.customInstruction)}

Write exactly 5 multiple-choice questions that check understanding of the source. Each question needs 4 plausible choices and one correct answer (use the full choice text as "answer"). Add a one-sentence explanation. Return JSON only.

SOURCE:
"""
${opts.sourceText}
"""`;
  const raw = await chat({
    apiKey: opts.apiKey,
    model: opts.model,
    system,
    user,
    jsonMode: true,
    signal: opts.signal,
  });
  const parsed = JSON.parse(raw) as { questions?: QuizQuestion[] };
  return Array.isArray(parsed.questions) ? parsed.questions.slice(0, 5) : [];
}

export type TaskKey = "simplified" | "supported" | "glossary" | "quiz";

export interface TransformationTasks {
  simplified: Promise<string>;
  supported: Promise<string>;
  glossary: Promise<GlossaryEntry[]>;
  quiz: Promise<QuizQuestion[]>;
  all: Promise<TransformationResult>;
}

/**
 * Starts all four OpenAI calls in parallel and returns individual promises so
 * the UI can reveal each output the moment it's ready.
 */
export function startTransformations(opts: CallOptions): TransformationTasks {
  const simplified = runSimplified(opts);
  const supported = runSupported(opts);
  const glossary = runGlossary(opts);
  const quiz = runQuiz(opts);
  const all = Promise.all([simplified, supported, glossary, quiz]).then(
    ([s, sp, g, q]) =>
      ({
        simplified: s,
        supported: sp,
        glossary: g,
        quiz: q,
      }) satisfies TransformationResult,
  );
  return { simplified, supported, glossary, quiz, all };
}

export async function suggestTitle(opts: {
  apiKey: string;
  model: string;
  sourceText: string;
  signal?: AbortSignal;
}): Promise<string> {
  try {
    const title = await chat({
      apiKey: opts.apiKey,
      model: opts.model,
      system:
        "You write short, descriptive titles. Return ONLY the title, 3–7 words, no quotes.",
      user: `Title this lesson excerpt:\n\n${opts.sourceText.slice(0, 1200)}`,
      signal: opts.signal,
    });
    return title.replace(/^["']|["']$/g, "").trim();
  } catch {
    return "Untitled lesson";
  }
}
