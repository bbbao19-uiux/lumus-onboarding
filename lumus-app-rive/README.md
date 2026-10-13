# Lumus — AI assistant demo (Rive mascot variant)

A **mobile** demo of an AI assistant that connects to Calendar, Gmail and Jira to report on work,
research it and book meetings — with **Lumi**, a mascot that reacts to what you are doing.

This is a fork of `lumus-app` on the `feature/rive-mascot` branch: everything is identical (routes,
i18n, mock data, glass UI) except the mascot's rendering engine. In `lumus-app` the body/eyes/idle
motion are hand-authored inline SVG driven by CSS keyframes; here it's a [Rive](https://rive.app)
asset (`public/mascot.riv`) instead. The asset currently in place is a generic owl "expression pack"
template with 15 whole-body poses as separate artboards and no exposed State Machine inputs, so
`Mascot.tsx` drives it by **swapping which artboard is loaded** (`rive.reset({ artboard })`) rather
than setting numeric inputs — see the `ARTBOARD_BY_MOOD`/`ARTBOARD_BY_EXPRESSION` tables and the
comment above them at the top of
[`components/mascot/Mascot.tsx`](components/mascot/Mascot.tsx) for the current mapping and how to
replace it. If `public/mascot.riv` is ever missing entirely, the mascot renders as a dashed
placeholder circle instead of crashing.

Everything is fixture data. No external API is called, nothing is persisted, no credential is stored.

Open it at a phone viewport (375x812 is what it was tuned against). On a wider screen the app stays a
centred phone-width column; there is no separate desktop layout by design.

## Run it

```bash
npm --prefix lumus-app-rive install
```

```bash
npm --prefix lumus-app-rive run dev
```

Then open <http://localhost:3101>. `/` redirects to `/login`. (This fork's `dev` script still pins
3101 so it can run side by side with `lumus-app`, whose own script now leaves the port to `PORT`.)

Demo credentials: any email, then OTP `000000`. Email is the only sign-in path.

## Screens

| Route | What it shows |
|---|---|
| `/login` | Boot splash, then email-only sign-in (no password, no Google, no theme/language switcher, forced light) → one-time code step; success lands on `/chat` |
| `/dashboard` | Today's agenda, inbox needing action, sprint progress, floating "brief me" CTA |
| `/chat` | Mascot-only home (resting `neutral` face, standing welcome bubble); tap it to drop the actions out from under its feet. Picking one holds the big mascot in `thinking` for 3s, then shrinks it away as the transcript takes over with live Calendar/Gmail/Jira tool-call cards |
| `/integrations` | Connect and disconnect tools, with the exact permission scopes |
| `/mascot-gallery` | Dev-only, not linked from the app nav — every eye-shape-library expression and every app mood rendered at once, for previewing the set without triggering each one by hand |

## Try the mascot

The visuals below (what each mood/expression *looks like*) are entirely up to whichever artboard
`ARTBOARD_BY_MOOD`/`ARTBOARD_BY_EXPRESSION` in `Mascot.tsx` points at — this app only decides *which*
pose to show and reacts to gestures. With the owl pack currently in `public/mascot.riv`, "look" means
one of its 15 full-body poses (waving, crying, sunglasses, heart-eyes, and so on) swapping in whole,
not an eyes-only overlay. The `BrandMark` logo (topbar/drawer) is unrelated and still the original
vector triangle regardless of mascot engine.

- **Press and hold** for about a second — fires the `angry` override mood (`pulse('angry', 2800)`),
  which swaps to the angry-owl artboard, and buzzes on phones that support `navigator.vibrate`.
- **Tap** briefly — fires the `happy` override mood and says something (unless the screen supplies
  `onTap`, in which case that runs instead).
- **Tap three times fast** (within 1.4s) — the CSS shard-explosion overlay plays (unchanged from
  `lumus-app`, this part is not Rive at all).
- **Shake it** — drag back and forth across it. Swaps to the `angry` expression's artboard and hands
  back one of the quick actions you have not used yet. Detection counts *direction reversals* (3
  inside 700ms, ignoring sub-6px jitter), so a slow deliberate drag never qualifies however far it
  travels; a shake also cancels the pending tap and long-press so one gesture cannot fire three
  reactions.
- **Leave it alone for 15s** — the base mood becomes `sleeping`. Any pointer or key press wakes it back
  to `idle`. It never fires out of `thinking`/`working`/`watching`/`shy` — those mean something is in
  flight.
- **Focus an OTP box** — base mood becomes `shy`; any field with `type="password"` or
  `data-secret="true"` triggers this (the login flow has no password field anymore, but the OTP boxes
  carry `data-secret`).
- **Focus a text field** — base mood becomes `watching`.
- **Send a chat message** — base mood becomes `thinking`, then `working` once a tool actually runs.
- **At rest** — chat's home holds the `neutral` expression; elsewhere the base mood stays `idle`.

### Reactions to the work itself

Chat's own flow drives four more reactions, all of them borrowing a face from the eye-shape library
through `express()` rather than minting new moods (see below):

| When | Reaction |
|---|---|
| A tool call runs past 1350ms | `confused` plus "this is slower than I expected" — the slow calls (1400–1500ms) trip it, the quick ones (800–1300ms) do not, so a spinner never stalls silently |
| Three requests in a row, nothing failing | `laughing` + `happy` — a bigger beat than the per-request blip, so being on a roll reads differently from finishing one thing |
| A tool call fails | `confused`, then `sad` a beat later, naming the tool that went quiet; the card turns red and the turn stops rather than streaming a reply that claims success |
| All four quick actions used | `proud` + `happy` — the session's one big celebration, which is why it outranks the combo blip when both would land at once |

The failure is scripted, not random: `failsFirstTime` on the `standup` intent's Jira call fails once
per session and succeeds on retry, so the reaction is demoable on demand without leaving an action
permanently broken. That intent has a single tool, so failing it stops the turn cleanly.

### The eye-shape library

`markPaths.ts` still exports `EYE_EXPRESSIONS`, the same sixteen named states as `lumus-app`
(`neutral`, `attentive`, `surprised`, `excited`, `happy`, `laughing`, `angry`, `sad`, `scared`,
`suspicious`, `confused`, `curious`, `proud`, `shy`, `unimpressed`, `sleepy`) — `MascotContext` and
every screen still call `express('surprised')` etc. exactly as before. The difference is only in how
that choice reaches the render: `Mascot.tsx` looks it up in `ARTBOARD_BY_EXPRESSION` and calls
`rive.reset({ artboard })` instead of setting a `data-expression` attribute for CSS to key off. Every
export that only made sense for the old SVG body (`MASCOT_VIEWBOX`, `MASCOT_BODY_SRC`, the `MARK_EYE*`
geometry) has been deleted from `markPaths.ts` — nothing in this app referenced them any more.

`mascot.module.css` was trimmed the same way: it used to be a straight copy of `lumus-app`'s file with
~1000 lines of eye-shape-library rules, mood-driven eye/body transforms, idle-wander keyframes, and
shutter/orbit/steam/zzz/sparkle sections, none of which had a matching DOM element left to style. All
of that is deleted; what remains is only what this app's render actually uses — `.root`, the
`.riveStage`/`.rivePlaceholder` Rive container, `.bubble` (speech), and `.shatterLayer`/`.shard` (the
triple-tap combo, CSS-only and independent of the render engine).

## Commands

```bash
npm --prefix lumus-app-rive run typecheck
```

```bash
npm --prefix lumus-app-rive run build
```

Do not run `build` while `dev` is running — they share `.next`, and the production build overwrites
the chunks the dev server is holding, which makes every route return 500 until `.next` is deleted.
`next.config.ts` reads `NEXT_DIST_DIR`, so a build alongside a live dev server goes elsewhere:

```bash
cd lumus-app-rive && NEXT_DIST_DIR=.next-build npx next build
```

## Boot splash and forced-light sign-in

`/login` shows a full-bleed `Splash` (`components/shell/Splash.tsx`) before the sign-in form is
usable: a fixed brand-blue gradient with two glowing eyes that blink once (`setTimeout`-driven, not
tied to any asset load), always the same regardless of theme. It hands off to the sign-in screen with
a circular reveal — a light-coloured disc grows outward from the eyes to cover the viewport
(`.reveal[data-active='true']` in `splash.module.css`) — rather than a cross-fade, so the growing disc
itself performs the theme swap. The sign-in screen itself is also always light — `ThemeProvider`
force-sets `data-theme="light"` specifically on `/login`
without touching the stored preference, and the pre-hydration bootstrap script skips applying the
stored theme on that route too, so there's no dark flash before React mounts. Theme and language
controls are not shown on `/login` at all; both return once inside the workspace.

## Architecture

Next.js 15 App Router, React 19, TypeScript strict (with `noUncheckedIndexedAccess`), CSS Modules.
No UI framework or CSS framework — colours come from the repo's generated design-system tokens.

```
lumus-app-rive/
├── app/
│   ├── layout.tsx                    neutral ground + providers + pre-paint theme script
│   ├── globals.css                   token imports, resets, ground, phone column, reduced-motion
│   ├── page.tsx                      redirect → /login
│   ├── login/                        page, OTP input, styles
│   └── (workspace)/
│       ├── layout.tsx
│       ├── dashboard/
│       ├── chat/                     page, RichText, ToolCallCard
│       └── integrations/
├── components/
│   ├── glass/                        GlassCard, GlassButton, GlassField, Segmented, Badge
│   ├── mascot/                       MascotContext, Mascot, ConnectionBeam
│   └── shell/                        Providers, WorkspaceShell (header + nav drawer),
│                                     PreferenceControls
├── lib/
│   ├── i18n/                         typed vi/en dictionary + provider
│   ├── theme/                        light/dark/system provider + bootstrap script
│   ├── mock/                         fixture data and the scripted chat intents
│   └── tools.tsx                     tool registry, brand accents, icons
└── styles/
    ├── tokens.colors.css             copied from ../design-system/colors.css
    └── glass.css                     liquid-glass + mascot tokens, per theme
```

### Mascot state model

`MascotContext` is untouched from `lumus-app` — three layers, so app state, user reactions and
one-off faces cannot fight:

- **base mood** — `idle`, `watching`, `shy`, `thinking`, `working`, `sleeping`
- **override mood** — `happy`, `angry`, timed, wins while active
- **expression** — `express(name, ms)` puts one of the 16 library eye shapes on top for a moment,
  independent of mood — the mechanism for a one-off reaction (`laughing` for a combo, `sad` for a
  failed tool) getting its own face without minting a whole new mood.

Only `Mascot.tsx`'s render differs: instead of setting `data-mood`/`data-expression` attributes for
CSS to key off, it resolves `(mood, expression)` to an artboard name — expression wins when set, mood
otherwise — and calls `rive.reset({ artboard })` when that name changes. See `ARTBOARD_BY_MOOD`/
`ARTBOARD_BY_EXPRESSION` and the comment above them at the top of that file.

`MascotProvider` owns a document-level `focusin`/`focusout` watcher. A `password` input or any
`data-secret="true"` input sets `shy`; any other text field sets `watching`. `Mascot` reports its own
viewport centre on a 200ms interval (plus resize/scroll) so `ConnectionBeam` can draw from it.

The provider also owns the 15s idle nudge, so every route gets it rather than each screen wiring its
own. It reads `speech` and the held-override flag from refs so the countdown is not reset by every
speech change or locale switch, and it stands down entirely while a held override *and* a standing
bubble are both up — that pairing only happens on a screen presenting a sustained state deliberately.

Tapping the mascot three times in a row within 1.4s (`Mascot.tsx`'s `onPointerUp`, independent of
mood) plays the same CSS shard overlay as `lumus-app` over 1.7s: twelve colour-cycled shard `<span>`s
explode outward, fall under a randomised `--fall` drop, freeze into a motionless pile for a beat, then
fly back to the centre and fade — randomised `--tx`/`--ty`/`--rot`/`--fall` per shard, generated fresh
on each trigger — purely a local visual reaction, not a mood; a long press still separately triggers
`angry`. Unlike `lumus-app`, the mascot itself does not pop out of view underneath the shards — there
is no `.react` wrapper to hide anymore and the current asset exposes no trigger to hide itself either,
so the owl stays fully visible underneath the shard overlay.

What each mood/expression looks like — a raised body, neon eye layering, the exact silhouette per
eye-shape state, idle wander — used to be documented in depth here because it was all hand-authored
SVG/CSS in this file's history. All of that is now the `.riv` asset's responsibility instead; see
`lumus-app/README.md` on `main` if you want the CSS/SVG version of that write-up as reference, or open
`public/mascot.riv` in the Rive editor once it exists here. This app's `Mascot.tsx` only ever talks to
the state machine through the numbered/boolean/trigger inputs listed in its top-of-file contract.

### Liquid glass

One recipe, `.lg` in `styles/glass.css`, used everywhere. Each surface is three layers:

1. **fill** — `backdrop-filter: blur(28px) saturate(180%)` over an achromatic alpha colour
2. **`::before`** — a 1px specular rim, drawn as a gradient border masked with `mask-composite`
3. **`::after`** — edge lensing: `backdrop-filter: blur(5px) brightness(1.07)` masked to the rim,
   which is what makes the boundary look refractive instead of merely see-through

Modifiers: `lgChrome` (thicker mix for headers and the tab bar), `lgThin`, `lgThick`, `lgPress`.
There are fallbacks for `@supports not (backdrop-filter)` and `prefers-reduced-transparency`.

**The glass carries no hue.** White alpha in light, graphite alpha in dark. Brand blue `#1b5ee4` is
reserved for primary intent: the primary button, active tab, focus ring, live-meeting marker,
progress and chart fills, the user's own chat bubble, and the mascot. If you find yourself reaching
for blue on a container, reach for `--bg-tertiary` instead.

### Mobile shell

`WorkspaceShell` gives every workspace screen a sticky glass header — hamburger, title, mascot avatar
(pass `showMascot={false}` to hide the avatar; pass `transparentHeader` to drop the background and
hairline for a screen where the header should float over the page; `title` is optional and renders
nothing when omitted; pass `hideHeader` to skip the header — and with it the hamburger/drawer —
entirely, for a screen meant to carry no chrome at all) and a single left-sliding nav drawer behind
the hamburger. There is no tab bar: the drawer holds navigation (Overview/Chat/Integrations),
language + theme, account and sign-out. Pass `fill` for screens that scroll internally — chat uses it
so only the transcript moves. Inputs use 16px type so iOS Safari does not zoom on focus.

`hideHeader` renders only `.content`, so `.shell` also needs `data-bare='true'` to override its
`grid-template-rows` to a single `minmax(0, 1fr)` track — otherwise the lone child falls into the
`auto`-sized header track by CSS grid's default placement and never fills the viewport. Chat is the
only screen using it, and passes no `title`/`actions`/`showMascot` either, since none of those props
mean anything without a header to render them in.

Chat's mascot centring relies on `.stream[data-empty='true']` switching from the message list's
`grid`/`align-content:start` to `flex` centring; if you ever see a centred child stuck near the top of
a scroll container again, this "top-aligned parent, centred single child" mismatch is the first thing
to check.

### Chat's home stage

`/chat` carries no chrome at all — no header, no hamburger, no drawer, and with an empty transcript
also no composer, no text input, no always-on suggestion row. It is **only** the mascot. Losing the
hamburger means the drawer's sign-out and cross-page nav are unreachable from here; `/dashboard` and
`/integrations` still exist and still carry their normal header, just not linked to from chat anymore.

The one exception is `.newChatFab`: a single floating glass icon button, `position: fixed` top-right,
rendered only once `turns.length > 0` (the home state has nothing to reset, so it stays exactly as
bare otherwise). It resets `turns`/`busy`/`actionsOpen`/`activeTool` — not `baseMood`, since emptying
`turns` alone flips the home-stage effect back on and it re-applies `happy` and the welcome bubble
itself. It is deliberately one button, not a returning header: chat still has no title bar, no
hamburger, no drawer.

Because there is no drawer to carry a theme switcher, `/chat` joins `/login` in `ThemeProvider`'s
`FORCED_LIGHT_PATHS` — always light regardless of the visitor's stored preference or system setting,
without touching that stored preference, so `/dashboard`/`/integrations` still honour it unchanged.

The home stage holds two things for as long as the transcript stays empty, via the `ms = null` "hold"
form of `pulse`/`say`: the `happy` mood and a standing welcome bubble (`t.chat.welcome`) that tells you
a work report is waiting. A held override needs an explicit release, so the same effect's cleanup
calls `clearOverride()` — otherwise `happy` would outrank the `thinking`/`working` base moods once a
conversation starts.

Tapping the mascot toggles `.actionFan`: four action chips drop out from under its feet, staggered
(`--i` × 70ms) and alternating left/right of its centre line (`--x` of ∓32px via `data-side`). The fan
is `position: absolute` under the mascot so opening it never nudges the mascot off centre, and its
chips are `tabIndex={-1}` plus `pointer-events: none` while closed. Tapping a chip runs the same
scripted flow as before — tool cards, then the streamed reply.

The tap hook is `Mascot`'s `onTap` prop: it fires only on a plain tap, never on the long-press that
turns it angry or the tap completing the 3-tap shatter combo, and when supplied it *replaces* the
default happy-blip-plus-bubble so a screen holding a sustained mood does not get stomped on.

Chat turns carry no name labels at all: the user's bubble has no "You" tag, and the assistant's reply
has no "Lumi" text — a small non-interactive `<Mascot>` (`.replyMascot` in `chat.module.css`) sits
above the reply instead, so the mascot's current mood (thinking bubbles, working orbit, tool colour) is
the identity marker, not text. The pre-reply "thinking" pauses (`THINK_BEFORE_TOOLS_MS`,
`THINK_AFTER_TOOLS_MS` in `app/(workspace)/chat/page.tsx`) are held at 1.4s and 1.1s specifically so
that mood is visible rather than flashing by.

### Theming

`styles/glass.css` follows the same three-block pattern as the generated colour tokens: bare `:root`
defines light, `:root[data-theme="dark"]` and `@media (prefers-color-scheme: dark)` +
`:root:not([data-theme="light"])` redefine only what changes. `lib/theme/themeBootstrapScript` runs
before paint so the first frame is already correct.

### Adding a chat intent

Append to `INTENTS` in `lib/mock/chatScript.ts`: keywords per locale, the tool runs to play, the
reply text in both languages, and optionally a `proposal` to render a confirmation card. Keys in
`lib/i18n/dictionary.ts` are typed from the Vietnamese source, so a missing English key fails `tsc`.

## Design notes

- Inputs, OTP boxes and the chat composer are fully pill/circle-shaped, and the
  primary CTA is a gradient glass button (`linear-gradient` + `backdrop-filter`)
  rather than a flat fill. There is no "this is a demo" copy anywhere in the UI.
- Primary and glass buttons are skeuomorphic, not flat, but kept light: a thin
  top highlight, a faint inner bottom shade, and one soft ambient shadow in
  `components/glass/glass.module.css` read as gently raised without a heavy 3D
  bevel, and a matching `:active` rule flattens it further for a pressed-in
  feel. Ghost and danger variants stay flat on purpose — they're
  secondary/destructive, not primary CTAs.
- The dashboard's "brief me" CTA (`.briefFabWrap` in `dashboard.module.css`) is
  `position: fixed` at the bottom of the screen, not inline. `useAutoHideOnScroll`
  in `app/(workspace)/dashboard/page.tsx` hides it on scroll-down, and reveals it
  again on any scroll-up or once the page is scrolled near the bottom.
- `.inputWrap`/`.otpBox` intentionally do NOT carry their own `backdrop-filter` even
  though they look frosted — they inherit the blur from the glass card behind them.
  A second, nested `backdrop-filter` is a real WebKit/Chromium compositing bug and
  is not just a style choice; do not add one back.
## Known limits

- Replies are scripted per intent; unmatched input hits a fallback that says so.
- No auth guard — routes are directly reachable by design.
- Deliberate deviation from the brief: the brief asked for "blue `#9E77ED`", but that hex is violet.
  The design system's brand blue `#1b5ee4` is used as the primary colour.
- No desktop layout. Wide viewports get the phone column centred, not a rearranged UI.
