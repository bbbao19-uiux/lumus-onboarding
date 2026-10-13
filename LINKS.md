# Lumus Mascot Project Links

## Repositories

### Main Monorepo (lumus-onboarding)
- **Repository**: https://github.com/bbbao19-uiux/lumus-onboarding
- **Branch (mascot work)**: https://github.com/bbbao19-uiux/lumus-onboarding/tree/feature/rive-mascot
- **Branch (new work)**: https://github.com/bbbao19-uiux/lumus-onboarding/tree/feature/mascot-polish
- **Latest commit**: https://github.com/bbbao19-uiux/lumus-onboarding/commit/b8e71c9

### Deploy Repository (Lumus-Mascot)
- **Repository**: https://github.com/bbbao19-uiux/Lumus-Mascot
- **Live app**: https://lumus-mascot.vercel.app/login

## Key Directories

### App Structure
- **Main app**: `lumus-app/` (Next.js 15, React 19, TypeScript strict, CSS Modules)
- **Mascot component**: `lumus-app/components/mascot/`
  - `Mascot.tsx` — SVG mascot with mood/expression states
  - `mascot.module.css` — animations (radiate, dizzy, blink, etc)
  - `MascotContext.tsx` — mood/expression state management
  - `markPaths.ts` — eye geometry and expressions library
- **Chat (voice mode)**: `lumus-app/app/(workspace)/chat/`
  - `page.tsx` — voice mode orchestration
  - `chat.module.css` — voice dock, pill, composer styling
- **Dashboard**: `lumus-app/app/(workspace)/dashboard/`
- **Login**: `lumus-app/app/login/`

## Build & Dev Commands

```bash
npm --prefix lumus-app run typecheck    # Type check
npm --prefix lumus-app run build        # Production build
npm --prefix lumus-app run dev          # Dev server (port 3100)
```

Production build alternative (separate .next dir):
```bash
cd lumus-app && NEXT_DIST_DIR=.next-build npx next build
```

## Documentation

- **Product requirements**: `docs/PRD.md`
- **User stories**: `docs/USER-STORIES.md`
- **Architecture & conventions**: `lumus-app/README.md`
- **Repo guide**: `CLAUDE.md` (source of truth), `AGENTS.md` (synced copy)

## Recent Work Summary

### mascot features (feature/rive-mascot)
- Voice mode: tapping mic opens listening screen with cycling mascot expressions (attentive → suspicious → curious)
- Radiating glow: soft bloom swelling out of mascot body, bigger & 30% brighter in voice mode
- Dizzy eyes (@): shaken hard enough, eyes become spinning "@" glyphs
- Splash screen: intro sequence on fresh load
- iOS Safari fix: dizzy eyes no longer fly off (transform-box: view-box with fixed artwork-coordinate origins)
- Next.js upgrade: 15.5.24 (CVE-2025-66478)

### Latest commits
- `b8e71c9` — Mascot: voice mode, radiating glow, and an iOS Safari fix for the dizzy eyes
- `3251ecb` — Upgrade Next.js to 15.5.24
- `c401972` — Lumus Mascot: initial deploy repo

## Notes

- All data is fixture data (no real API calls or persistence)
- Glass UI is achromatic; brand blue only used for primary intent (buttons, active tabs, mascot)
- Mobile-first: 460px max width, no desktop layout
- Bilingual: Vietnamese + English (Vietnamese is source of truth for UI copy)
