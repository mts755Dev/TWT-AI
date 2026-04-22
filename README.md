# Teacher Workflow AI

A **client-side only** Next.js MVP that helps teachers transform any lesson or
article into four classroom-ready artifacts in one click:

1. **Simplified Version** — lower reading level
2. **ELL-Supported Version** — scaffolds, bolded vocabulary, sentence frames
3. **Glossary** — 6–12 student-friendly definitions
4. **5-question Quiz** — formative check with answer key

There is no backend. Your OpenAI API key and full transformation history live
only in your browser's `localStorage`. OpenAI is called directly from the
browser.

## Features

- **Persistent app shell** — a left sidebar hosts navigation (Dashboard /
  Workspace), a recent-history list, and a profile card with menu. The
  top bar shows a live page title and contextual actions, including the
  Generate CTA while in Workspace.
- **Local teacher sign-in** — polished split-layout login captures name,
  school, and subject, stored under `twt_ai_profile_v1`.
- **Dashboard** — total lessons, quiz questions, glossary terms, and
  most-used mode at the top; a mode-breakdown bar chart; a searchable /
  mode-filterable grid of past results.
- **Workspace** — side-by-side Source Material panel (textarea + drop zone)
  and Configuration panel (5 instructional-mode cards with icons + custom
  instruction); Generate button lives in the top bar; `⌘`/`Ctrl`+`Enter`
  runs generation.
- **Streaming per-task progress** — the Output tabs show each of the four
  AI calls (Simplified / ELL / Glossary / Quiz) as `running`, `done`, or
  `error` independently, with inline skeletons + shimmer while a task is
  in flight.
- **Document/text upload** — client-side parsing for `.txt`, `.md`, and
  `.pdf` (via `pdfjs-dist`).
- **Instructional modes** — Plain Language, Step-by-Step, Analogy-based,
  Vocabulary-first, Real-life Example, plus an optional custom instruction.
- **Transformation engine** — `startTransformations()` kicks off four
  parallel OpenAI calls and exposes per-task promises so outputs stream in
  as each completes. JSON mode is used for glossary and quiz.
- **Glossary generation** — 6–12 student-friendly term/definition pairs.
- **Quiz generation** — 5 multiple-choice questions with answer keys and
  explanations; interactive reveal in the UI.
- **Copy-to-clipboard** — on every output panel.
- **Design system** — Inter typography, refined indigo/emerald palette,
  surface tokens (`surface-base`, `surface-subtle`, `primary-soft`,
  `accent-soft`), layered shadows, and slim scrollbars.

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000. On first run you'll:

1. See a **Welcome, teacher** screen — enter at least your name to create a
   local profile.
2. Be prompted to add your **OpenAI API key** (created at
   https://platform.openai.com/api-keys) and pick a model.
3. Land on the **Workspace** (empty history) or **Dashboard** (with history).

Use the view switcher in the header to toggle between Dashboard and
Workspace. The avatar on the right opens a menu with Connection settings and
Sign out.

## Project structure

```
app/
  layout.tsx        Root layout + ToastProvider
  page.tsx          Renders <Workspace />
  globals.css       Tailwind base + shadcn CSS variables (EdTech palette)
components/
  ui/               Shadcn-style primitives (button, dialog, select, tabs,
                    dropdown-menu, scroll-area, toast, …)
  app-shell.tsx     Persistent sidebar + topbar layout
  login-screen.tsx  Local teacher profile sign-in
  workspace.tsx     Auth gate, state wiring, keyboard shortcut
  dashboard.tsx     Stats, mode breakdown, filters, results grid
  settings-modal.tsx
  mode-selector.tsx Card-based instructional-mode picker
  file-drop.tsx     Styled .txt/.md/.pdf drop zone
  output-tabs.tsx   Tabbed outputs with per-task streaming status
lib/
  openai.ts         Client-side OpenAI fetch + prompt templates
  pdf.ts            pdfjs-dist text extraction
  storage.ts        localStorage helpers (settings + history)
  types.ts          Shared types and instructional modes
  utils.ts          cn(), formatters
```

## Security & privacy notes

- **There is no real authentication.** The "login" is a locally-stored
  profile (`twt_ai_profile_v1`). Anyone with access to this browser profile
  can see the saved profile, API key, and history. Do not use on a shared or
  unattended device.
- Your OpenAI API key is stored under `twt_ai_settings_v1`. Use a dedicated
  key with a usage limit.
- Every generation sends your source text directly to OpenAI's API from your
  browser. It never touches any server in this project.

## Scripts

| Script          | Description              |
| --------------- | ------------------------ |
| `npm run dev`   | Start the dev server.    |
| `npm run build` | Production build.        |
| `npm run start` | Serve the built app.     |
| `npm run lint`  | Run Next.js ESLint rules. |
