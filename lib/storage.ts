import type { HistoryEntry, Settings, TeacherProfile } from "./types";

const SETTINGS_KEY = "twt_ai_settings_v1";
const HISTORY_KEY = "twt_ai_history_v1";
const PROFILE_KEY = "twt_ai_profile_v1";

const DEFAULT_SETTINGS: Settings = {
  apiKey: "",
  model: "gpt-4o-mini",
};

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadSettings(): Settings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...safeParse<Partial<Settings>>(localStorage.getItem(SETTINGS_KEY), {}),
  };
}

export function saveSettings(settings: Settings): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadHistory(): HistoryEntry[] {
  if (typeof window === "undefined") return [];
  const list = safeParse<HistoryEntry[]>(
    localStorage.getItem(HISTORY_KEY),
    [],
  );
  return Array.isArray(list) ? list : [];
}

export function saveHistory(entries: HistoryEntry[]): void {
  if (typeof window === "undefined") return;
  // Cap history at 50 entries to keep localStorage lean.
  const capped = entries.slice(0, 50);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(capped));
}

export function addHistoryEntry(entry: HistoryEntry): HistoryEntry[] {
  const next = [entry, ...loadHistory().filter((e) => e.id !== entry.id)];
  saveHistory(next);
  return next;
}

export function deleteHistoryEntry(id: string): HistoryEntry[] {
  const next = loadHistory().filter((e) => e.id !== id);
  saveHistory(next);
  return next;
}

export function clearHistory(): void {
  saveHistory([]);
}

export function loadProfile(): TeacherProfile | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(PROFILE_KEY);
  if (!raw) return null;
  const parsed = safeParse<TeacherProfile | null>(raw, null);
  if (!parsed || typeof parsed.name !== "string") return null;
  return parsed;
}

export function saveProfile(profile: TeacherProfile): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function clearProfile(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(PROFILE_KEY);
}
