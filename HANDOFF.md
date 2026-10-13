# Handoff — moving work to another Claude Code account

Written 2026-10-13. Same machine, different Claude account. All work is on disk in this repo, so
nothing needs to be exported — read this file, then read `CLAUDE.md` (repo guide + workflow rules).

## Repo state

- Path: `C:\Users\Admin\Documents\Claude`
- Remote: `origin` → https://github.com/bbbao19-uiux/lumus-onboarding.git
- Current branch: `feat/apps-sdk-ui-playground` (local only — not pushed; branches
  `feature/rive-mascot` and `feature/mascot-polish` exist on origin)
- Uncommitted changes (nothing committed yet for the items below):
  - Modified: `.claude/launch.json` (adds `lumi-ai-app` :5173 and `apps-sdk-ui-playground` :5180
    dev servers), `CLAUDE.md`, `AGENTS.md` (repo guide; keep the two in sync, CLAUDE.md is the source)
  - Untracked: `lumi-ai-app/`, `apps-sdk-ui-playground/`, `lumus-app-rive/`, `LINKS.md`,
    `rocket-broadcast.html`, `static-server.cjs`, `.tmp-lan-server.cjs`
- Not committed means not backed up. Commit (and ideally push) before doing anything risky.

## The pieces

| Folder | Status | Notes |
|---|---|---|
| `lumus-app/` | Committed, stable | Next.js 15 mobile AI-assistant demo with the Lumi mascot. Docs: `docs/PRD.md`, `docs/USER-STORIES.md`, `lumus-app/README.md`. Live deploy: https://lumus-mascot.vercel.app/login (see `LINKS.md`). |
| `lumus-app-rive/` | Untracked fork | Same as `lumus-app` but the mascot is a Rive asset (`public/mascot.riv`, driven by swapping artboards). See its README. |
| `lumi-ai-app/` | Untracked, **main active work** | Separate "AI Department" SaaS demo (Vite + React 18 + Tailwind v4 + MUI/Radix), rebuilt from a Figma Make export. All state is in-memory fixtures. Full behaviour is documented in `lumi-ai-app/README.md`. |
| `apps-sdk-ui-playground/` | Untracked | Showcase for `@openai/apps-sdk-ui` v0.2.2. See its README. |
| `*.html`, `design-system/` | Committed | Static Figma-derived pages and colour tokens. |

### lumi-ai-app — what exists now
- Views via state routing in `src/app/App.tsx`: `department`, `ai-chat` (default), `workflow`,
  `super-agent`, `pricing`.
- AI Chat has two modes: **Fast** (`FastTaskView.tsx`, Lumi alone, 3 big steps, work log disappears
  when the answer shows) and **Thinking** (`AgentSwarmView.tsx`, dependency-driven agent swarm, chat
  with finished agents re-runs them plus downstream).
- **Super Agent** (`SuperAgentPage.tsx`): chat to build a custom agent (2 chip questions, then a
  scan-and-assemble animation), 6 preset agents, canned "Chat thử" per agent.
- Everything is simulated with timers and canned text; there is no backend.

## Verification gate (no tests, no ESLint)

```bash
npm --prefix lumi-ai-app run typecheck
npm --prefix lumi-ai-app run build
```

Same pattern for `lumus-app`, `apps-sdk-ui-playground`. For `lumus-app`, never run `next build`
while `next dev` is running — use `NEXT_DIST_DIR=.next-build` (see `CLAUDE.md`).

## What does NOT carry over to the new account

1. **Published Artifacts** belong to the old account and cannot be edited from the new one. The user
   previews `lumi-ai-app` through an Artifact (static `vite build --base=./` snapshot). Rebuild and
   publish a new one from the new account; the URL will be different. After every change the user
   will look at, republish — otherwise they see a stale build.
2. **Conversation history** of the old account's sessions — may not be listed. Use this file instead.
3. **Connectors / plugins** (Figma, Chrome, etc.) — sign in and enable again in the new account.
4. **Memory** lives locally under `C:\Users\Admin\.claude\projects\C--Users-Admin-Documents-Claude\memory\`;
   check in the first session whether it is picked up.

## Working rules to remember (full list in `CLAUDE.md`)

- Present understanding and approach **in Vietnamese** and wait for approval before implementing;
  code, comments, commit messages and committed docs stay in English.
- For UI interaction requests (drag to resize, a button to open/close), confirm which element, edge
  and placement first.
- After changing `lumi-ai-app`, update `lumi-ai-app/README.md` only (not `docs/PRD.md`).
- Do not claim a lint or test pass — none exist.
- Browser pane note: Framer Motion exit animations only advance when the pane paints; hidden pane →
  black screenshots and "stuck" view switches. Take a screenshot to pump frames and read DOM state.

## Open items

None were explicitly recorded as in progress at handoff time. Suggested first steps in the new session:
1. `git status` and commit the untracked apps on `feat/apps-sdk-ui-playground` (ask the user first).
2. Rebuild and republish the `lumi-ai-app` Artifact so the user has a working preview link.
3. Ask the user what to work on next.
