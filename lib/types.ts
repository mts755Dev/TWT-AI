export type InstructionalMode =
  | "plain"
  | "step_by_step"
  | "analogy"
  | "vocabulary_first"
  | "real_life";

export const INSTRUCTIONAL_MODES: {
  value: InstructionalMode;
  label: string;
  description: string;
}[] = [
  {
    value: "plain",
    label: "Plain Language",
    description: "Simplify with direct, everyday words.",
  },
  {
    value: "step_by_step",
    label: "Step-by-Step",
    description: "Break ideas into a numbered, ordered procedure.",
  },
  {
    value: "analogy",
    label: "Analogy-based",
    description: "Explain using relatable, concrete comparisons.",
  },
  {
    value: "vocabulary_first",
    label: "Vocabulary-first",
    description: "Surface key terms up front before explanations.",
  },
  {
    value: "real_life",
    label: "Real-life Example",
    description: "Ground the concept in real world scenarios.",
  },
];

export interface QuizQuestion {
  question: string;
  choices: string[];
  answer: string;
  explanation?: string;
}

export interface GlossaryEntry {
  term: string;
  definition: string;
}

export interface TransformationResult {
  simplified: string;
  supported: string;
  glossary: GlossaryEntry[];
  quiz: QuizQuestion[];
}

export interface HistoryEntry {
  id: string;
  createdAt: number;
  title: string;
  mode: InstructionalMode;
  customInstruction?: string;
  sourceText: string;
  result: TransformationResult;
}

export interface Settings {
  apiKey: string;
  model: string;
}

export interface TeacherProfile {
  id: string;
  name: string;
  school?: string;
  subject?: string;
  createdAt: number;
}
