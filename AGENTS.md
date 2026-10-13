<!-- Kept in sync with CLAUDE.md, which is the source of truth. -->

# Repository guide

This repo holds several unrelated pieces of work. Read this before assuming a stack — the global
`CLAUDE.md` workflow rules still apply, but the build commands there do not match every folder here.

| Path | What it is | Stack |
|---|---|---|
| `lumus-app/` | Lumus AI-assistant demo app | Next.js 15 App Router, React 19, TypeScript strict, CSS Modules |
| `lumi-ai-app/` | Lumi AI — a separate, unrelated "AI Department" collaboration SaaS demo, rebuilt from a Figma Make export | Vite 6 + React 18, TypeScript, Tailwind v4, MUI + Radix UI |
| `apps-sdk-ui-playground/` | Local showcase for `@openai/apps-sdk-ui` (OpenAI's ChatGPT-app design system); unrelated to the other apps | Vite + React 19, TypeScript, Tailwind v4 |
| `design-system/` | Colour tokens generated from Figma DTCG exports | Node scripts, plain CSS/JS |
| `*.html` at the root | Standalone Figma-derived pages (403, 404, coming-soon, onboarding) | Static HTML, no build |

Product requirements live in [docs/PRD.md](docs/PRD.md); user stories with acceptance criteria live
in [docs/USER-STORIES.md](docs/USER-STORIES.md). Both describe `lumus-app/` only — `lumi-ai-app/` is
a different product and is not covered by those docs.

## lumus-app

See [lumus-app/README.md](lumus-app/README.md) for the full architecture. Summary:

- **Mobile-first.** One phone-width column capped at 460px, sticky glass header, floating capsule
  tab bar, bottom settings sheet, safe-area insets. There is no desktop layout on purpose.
- Four routes: `/login`, `/dashboard`, `/chat`, `/integrations`. `/` redirects to `/login`.
- A mascot ("Lumi") — the Lumus mark itself — whose mood is split into a context-owned base mood and
  a timed override mood.
- iOS-flavoured liquid glass: one `.lg` recipe in `styles/glass.css`, three layers per surface
  (frosted fill, masked specular rim, edge-lensing pass).
- **Glass is achromatic; brand blue `#1b5ee4` is only for primary intent** — primary button, active
  tab, focus ring, live marker, progress and chart fills, the user's chat bubble, the mascot. Do not
  tint containers, inputs or avatars blue.
- Runtime language switch (vi/en) from a typed dictionary, and light/dark/system theming.
- All data is fixture data in `lib/mock/`. No API calls, no persistence, no auth guard.

### Commands

Run these from the repo root.

```bash
npm --prefix lumus-app run typecheck
```

```bash
npm --prefix lumus-app run build
```

```bash
npm --prefix lumus-app run dev
```

`dev` serves on port 3100.

**Never run `next build` while `next dev` is running against the same output directory** — the
production build overwrites the chunks the dev server holds in memory and every route starts
returning 500 (`Cannot find module './NNN.js'`) until `.next` is deleted. `next.config.ts` reads
`NEXT_DIST_DIR`, so verification builds go somewhere else:

```bash
cd lumus-app && NEXT_DIST_DIR=.next-build npx next build
```

If `.next` has already been clobbered, the recovery is: stop the dev server, `rm -rf lumus-app/.next`,
start it again.

There is no test suite and no ESLint config in `lumus-app` yet, so `typecheck` plus `build` is the
gate — do not claim a lint or test pass that did not run.

### Static pages and design system

The root HTML files are self-contained; open them directly or serve the repo with
`python -m http.server 8000`. `design-system/colors.css` is generated — edit
`design-system/figma-tokens/*.tokens.json` and re-run `build-from-tokens.mjs`, never the CSS by hand.
`lumus-app/styles/tokens.colors.css` is a copy of that generated file; re-copy it after regenerating.

## lumi-ai-app

Rebuilt from a Figma Make export (`C:\Users\Admin\Downloads\Lumi AI`) into this repo unchanged in
product scope — a single-page "Department" collaboration app (chat with an AI, department file
hub, workflow templates, pricing, notifications), all state as in-memory fixtures. Unrelated to the
`lumus-app` mascot product; there is no shared code between the two.

- Single `App.tsx` with view-state routing (`department` / `ai-chat` / `workflow` / `pricing`), no
  router library in use despite `react-router` being a dependency.
- UI kit is MUI + a local shadcn/Radix component set under `src/app/components/ui/`, styled with
  Tailwind v4 (`@tailwindcss/vite`, no `tailwind.config` — v4 is CSS-first).
- The export shipped with no `tsconfig.json` and with `react`/`react-dom` only as optional peer
  dependencies (fine for the Figma Make sandbox, broken for a local install). Both were fixed here:
  `tsconfig.json` / `tsconfig.node.json` were added, and `react`/`react-dom` moved into real
  `dependencies`. Keep them that way — do not revert to peer-only.
- `vite.config.ts` registers a `figma:asset/` resolver required by the Figma Make tooling; nothing
  in the code currently imports through it (the one image asset is imported directly from
  `src/imports/`). Leave the resolver in place even though it's unused.
- The AI Chat "agent swarm" lives in `src/app/components/AgentSwarmView.tsx`: a dependency-driven
  runner (`useSwarmRunner`) where agents sharing a `stage` run in parallel and a later stage depends
  on the closest earlier one. Chatting with a finished agent re-runs it plus everything downstream.
  See `lumi-ai-app/README.md` before touching it.
- AI Chat has two modes picked next to the input: **Fast** (default, `FastTaskView.tsx` — Lumi alone
  runs big steps of small sub-steps; the work log disappears once the answer shows) and **Thinking** (the agent swarm). Each mode has its own suggestions.
- Sidebar "Super Agent" (`SuperAgentPage.tsx`): chat with Lumi to build a custom agent (2 chip questions,
  then a scan-and-assemble animation), a list of preset agents, and a canned "Chat thử" per agent.
- The user previews through a published Artifact (a static `vite build --base=./` snapshot), not only
  the dev server. After any `lumi-ai-app` change they will look at, rebuild and republish that
  Artifact — otherwise they see a stale build and report the feature as missing.
- Framer Motion exit animations (`AnimatePresence mode="wait"`) only advance when the browser paints.
  When the Browser pane is hidden, screenshots come back black and view switches look stuck; take a
  screenshot to pump frames and read state through the DOM rather than concluding the app broke.

### Commands

Run these from the repo root.

```bash
npm --prefix lumi-ai-app run typecheck
```

```bash
npm --prefix lumi-ai-app run build
```

```bash
npm --prefix lumi-ai-app run dev
```

`dev` serves on port 5173. No test suite and no ESLint config — `typecheck` plus `build` is the gate.

## apps-sdk-ui-playground

Component, icon and colour-token showcase for `@openai/apps-sdk-ui` (v0.2.2), built on branch
`feat/apps-sdk-ui-playground`. No shared code with `lumus-app` / `lumi-ai-app`; not covered by
`docs/PRD.md` / `docs/USER-STORIES.md`. See `apps-sdk-ui-playground/README.md` before changing it.

- The library needs `tailwindcss` 4 plus three lines in the global CSS (`@import "tailwindcss"`,
  `@import "@openai/apps-sdk-ui/css"`, `@source` on the package). `AppsSDKUIProvider` requires
  `linkComponent` (pass `"a"`).
- Light/dark is `data-theme="light|dark"` on `<html>`; the library's CSS keys off that attribute.
- Import components per path (`@openai/apps-sdk-ui/components/Button`); there is no root barrel.
- The token page reads `--color-*` from the loaded stylesheets at runtime — do not hand-copy the list.

### Commands

Run these from the repo root.

```bash
npm --prefix apps-sdk-ui-playground run typecheck
```

```bash
npm --prefix apps-sdk-ui-playground run build
```

```bash
npm --prefix apps-sdk-ui-playground run dev
```

`dev` serves on port 5180. No test suite and no ESLint config — `typecheck` plus `build` is the gate.

## Conventions specific to this repo

- TypeScript strict with `noUncheckedIndexedAccess` — index access is `T | undefined`, handle it.
- Server components by default; `'use client'` only where state, effects or context are needed.
- Co-locate route-only components with the route (`app/(workspace)/chat/ToolCallCard.tsx`).
- Shared UI lives in `components/`; shared logic in `lib/`.
- Theme-aware CSS must define light on bare `:root`, then redefine only what changes under both
  `:root[data-theme="dark"]` and `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) }`.
- New UI copy goes in `lib/i18n/dictionary.ts` in both locales. The English object is typed against
  the Vietnamese source, so a missing key is a type error.
- Code, identifiers, comments and committed docs are English. Product copy is bilingual.

## Documentation sync

After changing `lumus-app`, update `lumus-app/README.md`, `docs/PRD.md` and `docs/USER-STORIES.md` so
route lists, component lists and described behaviour match the code. After changing `lumi-ai-app`,
update `lumi-ai-app/README.md` only — it has no entry in `docs/PRD.md` / `docs/USER-STORIES.md`.
This file mirrors `CLAUDE.md`; edit `CLAUDE.md` first, then propagate here.
