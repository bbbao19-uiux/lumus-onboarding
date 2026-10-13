# Lumi AI

A single-page "AI Department" collaboration demo — chat with an AI, a department file hub, workflow
templates, pricing, and notifications. All data is in-memory fixtures; there is no backend, no auth,
and no persistence. Originally exported from Figma Make
(https://www.figma.com/design/sc8uCCSKEFR2X96yAt32gx/Lumi-AI) and rebuilt here to run standalone.

This app is unrelated to `../lumus-app` (a different product, the "Lumus" mascot assistant). They
share no code.

## Stack

Vite 6 + React 18 + TypeScript, Tailwind v4 (`@tailwindcss/vite`, CSS-first — no `tailwind.config`),
MUI + Radix UI / shadcn-style components under `src/app/components/ui/`.

## Running the code

```bash
npm install
npm run dev        # dev server on http://localhost:5173
npm run build       # production build to dist/
npm run typecheck   # tsc --noEmit
```

No test suite and no ESLint config yet — `typecheck` plus `build` is the gate before opening a PR.

## Structure

- `src/app/App.tsx` — root component; owns view-state routing between `department`, `ai-chat`,
  `workflow`, `super-agent` and `pricing` (no router library, despite `react-router` being a dependency).
  The app opens on `ai-chat` (the new-chat screen), not the department hub.
- `src/app/components/` — route-level components (`AIChat`, `WorkflowPage`, `WorkspacePage`,
  `PricingPage`, `SuperAgentPage`, `Sidebar`, `ChatPanel`, `DeptModals`, `JunkScanner`, `notifications/`).
- `src/app/components/ui/` — shared shadcn/Radix UI primitives.
- `src/imports/` — static image assets pulled in from the Figma Make export.
- `src/styles/` — global CSS, Tailwind entry, theme tokens.

## AI Chat modes (`AIChat.tsx`)

The mode picker next to the input chooses how a query is handled; each mode has its own four
suggestions. Fast is the default.

- **Fast** (`FastTaskView.tsx`) — for simple tasks. Lumi alone works through 3 unnumbered big steps
  (`FastPhase`), each holding small sub-steps. While Lumi works, a one-line header beside its avatar
  shows the current sub-step (chevron toggles the list); the running big step lists its sub-steps,
  and a finished big step shrinks to its title with a check. When the answer arrives the whole work
  log disappears. The answer is a separate, unboxed message (prose plus an email, list or table).
  Four scripted scenarios — email, document summary, ad-spend table, onboarding checklist — are
  picked by keyword in `buildFastTask`; anything else gets a generic log.
- **Thinking** (`AgentSwarmView.tsx`) — the expert swarm below, for deep analysis.

## Agent swarm (`AgentSwarmView.tsx`)

Submitting a query in Thinking mode hands it to a "swarm": Lumi invites humanised expert sub-agents,
they work, and Lumi writes the final answer. Everything is simulated with timers and fixture content
from `buildConfig(query)`.

- **Stages.** Every `PipelineAgent` has a `stage`. Agents sharing a stage run in parallel; an agent
  depends on every agent of the closest earlier stage. All current scenarios are 3 independent
  research agents (stage 0) feeding Einstein, who synthesises (stage 1). The 12-agent roster is named after scientists (Einstein,
  Curie, Darwin, Galileo, Newton, Tesla, Edison, …).
- **Runner.** `useSwarmRunner` is a dependency-driven scheduler: an agent starts once all its
  dependencies are done, advances one step every `STEP_DUR`, and fans in to its dependents after a
  `HANDOFF_DUR` handoff. There is no precomputed timeline, which is what makes single-agent re-runs
  possible.
- **Chat with a sub-agent.** Each agent's detail view in "Lumi's Computer" has a chat box, enabled
  only once that agent is `done`. Sending a request re-runs that agent and marks everything
  downstream of it `stale`; stale agents re-run automatically once their inputs are fresh again, and
  agents not downstream keep their result. Replies and the adjusted outputs are canned text.
- **Layout.** The chat column is the main view: a compact progress card (per-stage agent rows,
  current step, progress bars) with a button to open "Lumi's Computer", the detail panel. The panel
  is hidden by default, resizable by dragging its left edge (chat keeps a 320px minimum), and stays
  mounted while hidden so its view state survives.

## Super Agent (`SuperAgentPage.tsx`)

Sidebar entry "Super Agent". The page is a chat with Lumi plus a right-hand list of ready-made
Super Agents (6 presets).

- **Create.** The user describes an agent (or picks an example chip); Lumi asks two follow-ups with
  quick-reply chips — data source, then tone — and builds it. `draftAgent` picks name, role and
  skills by keyword; anything else gets a generic spec.
- **Build animation.** `BuildCard` runs a tick timer through 6 phases: a scan beam sweeps a grid
  while the pixel avatar fills in row by row (the `rows` prop of `PixelAvatar`), then name, skills,
  data source/tone and a 3/3 test pass appear. When done the card turns green and the agent is
  prepended to the list with a "MỚI" badge.
- **Chat thử.** Any agent in the list (and the freshly built one) opens a test chat in the main
  column with canned replies; the back arrow returns to the builder.
- `PixelAvatar.tsx` holds the pixel grids and avatar renderer shared with `AgentSwarmView`.
