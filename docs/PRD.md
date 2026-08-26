# Lumus — Product Requirements

> Status: **demo build** (`lumus-app/`), **mobile-first**. Every integration is simulated with
> fixture data; no external API is called and no credential is stored.

## 1. Problem

Knowledge workers keep their working context in three separate places — a calendar, a mailbox and an
issue tracker. Answering "what should I do today?" means opening all three, reconciling them by hand,
and then writing the summary a third time for standup. Existing chat assistants can talk about the
work but cannot see it.

## 2. Product

Lumus is an AI assistant that connects to Calendar, Gmail and Jira, then reports on, researches and
acts on the work it finds there — including booking meetings — through a chat interface comparable to
Claude or ChatGPT.

Its differentiator is **Lumi**, a mascot that makes the assistant's state legible and its handling of
sensitive input visibly trustworthy.

## 3. Goals

| # | Goal | How it is measured in the demo |
|---|---|---|
| G1 | One place to see today's work | Dashboard shows calendar, inbox and sprint side by side |
| G2 | Tool use is visible, never a black box | Every tool call renders a card with its inputs and results |
| G3 | The assistant never acts unilaterally | Meeting creation and mail sending require explicit confirmation |
| G4 | Sensitive input feels safe | Mascot covers its eyes on password and OTP fields |
| G5 | Usable in Vietnamese and English | Full UI copy in both, switchable at runtime |
| G6 | Light and dark are both first-class | Every surface defined in both palettes |
| G7 | Designed for a phone, not shrunk onto one | Bottom tab bar, 44px targets, safe-area insets, single column |

## 4. Non-goals

- Real OAuth, real API traffic, or persistence of any kind.
- A production LLM backend — replies are scripted per intent.
- Mobile-native apps; the demo targets mobile web. On a wide screen the app stays a centred
  phone-width column rather than expanding into a separate desktop layout.
- Team/admin features (SSO provisioning, audit logs, billing).

## 5. Scope — the four screens

### 5.1 Sign in (`/login`)
One entry point, no password anywhere:

- **Continue with email** — the only way in. Email only (regex-validated) → six-box OTP step. There is no separate
  verify button: filling the 6th box submits automatically. The demo code is `000000`; anything else
  shows an inline error and makes the mascot briefly angry, and the boxes stay editable for another
  attempt.
- Failed validation makes the mascot briefly angry; success makes it happy and routes to chat, since
  that is where a returning user most likely wants to pick up.
- **The mascot appears on the email step only.** The code step is a six-box focus task with its own
  instructions, and a 188px character above it only pushed the boxes further down the screen. The email
  step also starts lower down the page than the brand mark alone would suggest — the form is short, and
  hanging it just under the logo left it top-heavy with dead space underneath.
- **No language or theme switcher on this screen** — sign-in is fixed to light regardless of the
  visitor's stored preference or system setting; language still follows whatever the app-wide
  I18nProvider is currently set to, it just has no visible control here. Both controls return once
  inside the workspace (dashboard/chat/integrations), where they act on the real, persisted preference.
- **Boot splash**: before the sign-in form is usable, a full-bleed splash shows the mascot's face up
  close — a brand-blue vertical gradient with two glowing white eyes — blinks once, then hands off to
  the sign-in screen with a circular reveal: a light-coloured disc grows outward from the eyes until
  it covers the viewport, at which point the splash unmounts. The disc's colour already matches the
  (forced-light) sign-in screen underneath, so the "theme swap" from brand-blue to light is the
  reveal itself, not a separate cross-fade. Always brand-blue, independent of theme; a splash is
  identity, not a themed surface.

### 5.2 Dashboard (`/dashboard`)
Read-only overview assembled from all three tools.

- Greeting card with connection status and a high-priority mail count.
- Four week-over-week stat tiles: meetings, **tasks to do**, tickets closed, unread mail.
- Today's agenda (4 events) with the in-progress meeting highlighted and a join action.
- Inbox needing action (4 threads) with per-thread priority.
- Current sprint: progress bar over story points plus the ticket list with status.
- Four quick actions, each of which deep-links into chat with a pre-filled prompt.
- **Floating "brief me" CTA**: `position: fixed` above the bottom safe area rather than inline in the
  hero, so it is reachable from anywhere on the page. Hides on scroll-down, reappears on scroll-up or
  once the page is scrolled to the bottom, so it never sits over content you are trying to read.

### 5.3 Chat (`/chat`)
The assistant surface, and the app's home screen after sign-in.

- **No chrome, except the one control this screen actually needs.** No header, no hamburger, no
  drawer — the sign-out and cross-page nav that normally live there are unreachable from this screen;
  `/dashboard` and `/integrations` still exist and still carry their normal header, just not linked to
  from here anymore. The one exception is a small floating "new chat" icon button, top-right, shown
  only once a conversation is in progress — tapping it clears the transcript and returns to the
  mascot home state below.
- **Always light**, regardless of the visitor's stored theme preference or system setting — there is
  no drawer here to carry a switcher, so the choice is made for the screen rather than left dangling.
  The stored preference itself is untouched, so `/dashboard`/`/integrations` still honour it.
- **Home state is the mascot plus an always-docked composer.** The mascot rests on the library's
  `neutral` face with a standing welcome bubble telling you a work report is waiting; both are *held*,
  not pulsed, for as long as the transcript is empty. The mood underneath stays `idle` on purpose — an
  earlier pass held `happy` here, which bobbed the body and threw sparkles under a calm face, and
  (because a held override suppressed it) stopped the mascot ever dozing off on the screen it sits
  idle on longest. The idle mood itself now runs a check-in: every 3s the eyes step `neutral` →
  `attentive` → `unimpressed` with an occasional "still there?" line, and past 10s untouched the
  mascot genuinely falls asleep.
- **Tapping or shaking the mascot drops the actions out, into a strip just above the composer** — six
  chips in two rows of three, docked to the chat bar rather than floating in the middle of the screen,
  so they read as belonging to the input they feed. Each tips over as it falls and settles upright,
  fast and pronounced enough to be unmistakable. A **tap** drops the whole set at once
  (staggered) and tapping again puts them away; a **shake** hands them over one at a time, about one a
  second, so it reads like shaking coins out of a piggy bank. A shaken-loose card is actually *thrown
  from the mascot*: a copy of the chip pops out of its body, tumbles down the screen and lands on the
  row, and only then does the real chip appear — so the gesture visibly produces the card instead of
  one quietly turning up at the bottom of the screen. Only once every chip is out do the rows
  begin drifting sideways on their own, in opposite directions, with faded edges rather than a hard cut
  — while chips are still coming out the rows stay still, since a moving row is hard to count and
  harder to hit. Shaking a full fan pulls everything back in and the cycle restarts. A tap also steps
  the eyes one face around that same three-face check-in loop.
- **The composer** is a pill input docked to the bottom of the screen in both the home state and the
  transcript. Its trailing control reads the turn's phase: a mic while empty, a send arrow once there
  is a draft, a stop square while a reply is generating — stop cuts the reply off wherever it stands
  rather than waiting for the current beat to finish. Focusing it holds the mascot on the library's
  `surprised` face for as long as it has focus, on top of the generic "watching" reaction any text
  field already gets.
- **Tapping the mic opens a listening screen** in place of the composer: a small pill the height of the
  chat input, filled with brand colour that moves across it to stand for the incoming voice, and a
  round close button beside it. It never puts a mascot on screen of its own — from a fresh conversation
  the centred mascot stays exactly where it is and cycles `attentive → suspicious → curious`, blinking
  between each face and staying visibly awake rather than dozing off as an idle mascot would;
  mid-conversation there is no big mascot and none is summoned. This is a mockup with nothing actually
  listening: after a random 6–7s it ends on its own and hands back one of the six quick actions at
  random, exactly as if it had been heard — the prompt is written out as a real message and runs the
  same tool-call flow a tapped chip would.
- Streaming assistant replies with a live caret. While the assistant is working with nothing yet to
  show, a **full-screen scan sweep** runs behind the page — a band of brand-blue light travelling top
  to bottom on a loop, reading as "Lumi is going through everything". It stops the moment the first
  line of the reply lands, since from there the words themselves report progress. The transcript
  scrolls without a visible scrollbar.
- Every turn is unlabelled: the user's bubble carries no "You" tag, and the assistant's reply carries
  no name — the mascot itself (rendered inline, above the reply) stands in for identity instead of a
  text label.
- **Picking an action or sending a draft thinks out loud at full size first.** The big home mascot
  holds `thinking` for 4.5s — long enough to watch the chat bubbles drift — then shrinks away, and only
  then does the transcript appear. Pushing the turns immediately would swap in the 40px inline mascot
  before anyone saw the bubbles at all. Follow-up requests inside a conversation keep a shorter 2.2s
  pause, and the pause before the reply streams stays 1.1s.
- Sequential tool-call cards (Calendar / Gmail / Jira) showing a spinner while running and an
  expandable result table when finished. The card sits on a solid white surface rather than glass —
  its results are a small table of numbers, and the lattice and blooms read through a translucent
  panel competed with them. Its border still takes the running tool's brand colour.
- Scheduling intent produces a meeting proposal card that must be confirmed before the event is
  "created" — this encodes G3.
- Accepts `?q=<prompt>` to auto-send once, which is how the dashboard quick actions arrive.
- Six scripted intents — brief, schedule, triage, standup, summarize-doc, generate-image — plus a
  fallback that explains the demo. The last two carry no tool calls (neither maps to a real
  Calendar/Gmail/Jira integration) and are matched before `brief` in `INTENTS`, since `brief`'s bare
  "tóm tắt"/"summarize" keyword would otherwise swallow "summarize a document" first.

### 5.4 Integrations (`/integrations`)
Consent and connection management.

- One card per tool: account, connection state, description, and the exact permission scopes.
- Calendar and Gmail start connected; Jira starts disconnected so the connect flow is demonstrable.
- Connecting takes ~2.2s, during which a light beam is drawn from the mascot to the card and the
  mascot switches to that tool's colour.
- Disconnecting is immediate and resets the last-sync label.

## 6. The mascot

Lumi's body is a supplied raster cutout (732×732 PNG), not a vector mark — the face (eyes, shutters,
decorations) is drawn in SVG on top of it, positioned from an eye box measured directly off a second
reference image (its face, at rest) rather than eyeballed. The `BrandMark` logo (topbar/drawer) is a
separate, unrelated vector artwork and was deliberately left as-is — only the interactive mascot
changed.

Each eye reads as neon: a wide pale-blue halo, a tighter glow, then the solid white core — colour and
glow layered outward-in, not just a shape. The halo stays in the body artwork's own blue family but
brighter than it, so it reads as light spilling out of the body; an earlier turquoise version, plus a
crisp opaque rim stroke on top, read instead as a teal sticker border and was dropped. There is no
pupil either; an earlier pass kept one for gaze tracking, but that interaction was removed once mood
moved to eye-shape-only, so there was nothing left drawing a target for it to track.

**Every mood expresses itself through the eyes alone — no brows, mouth, blush, or pupils.** Each mood
is a `transform` (scale, skew, occasionally asymmetric between the two eyes) applied to the same neon
capsule shape, with silhouettes borrowed from a 16-state reference eye-animation set: a wide flat
crescent for `happy`, a wider skewed glare for `angry`, a lopsided squint (one eye rounder, one
flattened) for `thinking`, a slightly enlarged frame for `watching`/`working`. That full 16-state set
is also exposed as a standalone eye-shape library (`EYE_EXPRESSIONS` in `markPaths.ts`) — `neutral`,
`attentive`, `surprised`, `excited`, `happy`, `laughing`, `angry`, `sad`, `scared`, `suspicious`,
`confused`, `curious`, `proud`, `shy`, `unimpressed`, `sleepy` — selectable via an optional
`expression` prop on `<Mascot>`, independent of the 8 behavioural moods above. Each library state is a
`rotate()` **and** a `scale()` plus its own idle-wander animation, all generated from that state's
reference SVG by `scripts/port-eye-expressions.mjs`; the rotation is what gives `angry` its converging
`\ /` and `sad` its splayed `/ \`.

Its state is split in two layers so that app-driven states and user-driven reactions cannot fight
each other:

- **Base mood**, owned by context: `idle`, `watching`, `shy`, `thinking`, `working`, `sleeping`.
- **Override mood**, a reaction that wins while active: `happy`, `angry`. Normally timed; a screen can
  also *hold* one indefinitely and release it explicitly.
- **Expression**, a momentary eye shape from the 16-state library laid over whatever mood is running.
  This is how one-off reactions get their own face without new moods being invented for each.

| Trigger | Behaviour |
|---|---|
| Short tap / Enter / Space | Hops and shows a speech bubble — unless the screen claims the tap for itself, as chat's home state does to open its action fan |
| Held `happy` | Two eager hops, then a permanent gentle bob, a wide flat-crescent eye shape, a brighter steady aura glow, and rising sparkles — so a sustained happy mood reads clearly even at a small size, instead of freezing after the hops |
| At rest (any other mood) | The default neon capsule eye shape, with a slow idle blink |
| 3 short taps within 1.4 s | Turns angry: shakes, eyes glare (wide, skewed), red tint via a clipped colour-blend layer, steam puffs; stays angry 2.8 s. Fires a 35 ms haptic where supported. (There is no press-and-hold path into `angry` any more, and no shatter-into-shards combo — repeated tapping is the one way in.) |
| Held (pressed, not yet shaken) | The mark tracks the finger 1:1 on both axes and can be dragged right out to the edges of the device, most of it overhanging, so it reads as actually being gripped rather than an inert button reacting after the fact. Releasing springs it back to centre |
| Held and shaken (dragged back and forth while still pressed, kept within ~1.6× the mark's own box) | Wobbles **where it is**, not back at centre, and the eyes themselves swap for a pair of "@" glyphs, each spinning in place on its own axis — dizzy, replacing the normal eyes rather than flying in from elsewhere, a local visual reaction not a mood — and **one action chip falls out**. Keeping the shake going hands them over at about one a second, with the dizzy eyes held continuously rather than blinking off between shakes. Straying outside that frame drops the gesture instead of registering a shake from anywhere on screen |
| Shaken until the last chip is out | **Angry** — red tint, steam, rattle: it has been shaken out of everything it had to give. Shaking again afterwards puts every chip back and the cycle restarts |
| Left idle | Every 3 s the eyes step `neutral` → `attentive` → `unimpressed` with an occasional "still there?" line; past 10 s untouched it actually falls asleep — `sleeping` shuts the eyes, draws the lids, drifts zzz and slows the float. Any press wakes it and restarts the check-in. Never fires while a request is in flight |
| A tool call runs long | Looks `confused` mid-run and says so, rather than leaving a silent spinner |
| A tool call fails | `confused`, then `sad`, naming the tool; the card turns red and the turn stops instead of claiming success. Scripted to fail once per session and succeed on retry |
| A reply finishes | Exactly one resting state — plain `idle`, no borrowed expression, no bubble. There is deliberately no celebration: the reply that just arrived is the thing to read |
| Focus a `password` field or any `data-secret="true"` input | Eyes shut to slits, curved lids appear, and two gradient shutters slide inward over the eyes |
| Reveal the password | Field becomes text, so the mascot peeks again |
| Focus a text field | Eyes widen slightly (`watching`) |
| Assistant is reasoning | Eyes squint asymmetrically (one eye rounder, one flattened), chat bubbles drift up off the head one after another, float speeds up |
| A tool call is running | Eyes widen slightly, orbit dots circle the mark, aura and orbit take the tool's brand colour |
| Idle | Slow bob, periodic blink, and a specular streak travelling across the mark |
| Always (except the transcript's inline markers) | A soft blurred glow swells out of the body on a slow loop, so the mark reads as lit from within rather than pasted on. It speeds up while a request is in flight and slows right down while asleep, and takes the running tool's colour along with the aura. Bigger and 30% brighter while listening (voice mode), since there is no streaming reply to also carry that moment |

## 7. Visual system

- **Liquid glass, iOS-flavoured** (`styles/glass.css`, the global `.lg` recipe). Three layers per
  surface: a frosted fill, a 1px specular rim drawn as a masked gradient border, and an edge-lensing
  pass (`backdrop-filter: blur(5px) brightness(1.07)` masked to the rim) which is what makes the
  boundary look refractive rather than merely translucent. Capsule-leaning radii, and a press state
  that yields and springs back.
- **The glass is achromatic.** The material is white or graphite alpha; colour comes from whatever
  sits behind it. This is the rule that keeps the interface from being blue everywhere.
- **Colour policy**: brand blue `#1b5ee4` is reserved for primary intent — the primary button, the
  active tab, focus rings, the live-meeting marker, progress and chart fills, the user's own chat
  bubble, and the mascot. Measured on the dashboard: 16 of 369 elements carry a blue background.
  (The brief said "blue `#9E77ED`"; that hex is violet, so the design system's brand blue was used
  instead — confirmed with the requester.)
- **Theme switching is animated**, not a hard cut: a low-specificity, universal
  `background-color`/`border-color`/`box-shadow`/`color` transition (280ms) in `app/globals.css`
  fades every surface that doesn't already declare its own transition (buttons and a few interactive
  controls already do, and keep winning by specificity — this is a fallback for the rest, chiefly the
  `.lg` glass card recipe, which previously snapped instantly on `data-theme` change).
- **Brand lockup**: `BrandMark` renders the supplied mark-plus-wordmark artwork as one SVG — the
  triangular mark keeps its brand gradient (via the same `--mascot-a/b/c` tokens the animated mascot
  uses), the "Lumus" wordmark paints with `currentColor` so it follows text colour in both themes.
  Used in the login topbar and the workspace drawer; no separate "Lumus" text is rendered alongside it
  anywhere, since the artwork already carries the name.
- **Ground**: the supplied Aura "Light Weave" recipe — a warm off-white backdrop (`#faf8f2`) under a
  40px blue lattice, with two heavily blurred blooms behind it (a wide sky one centred, a cooler
  indigo one low-left). Built as one fixed element plus two pseudo-elements rather than the spec's
  three sibling divs, since the layers are decorative and would otherwise be three nodes every screen
  carries for nothing. The blurs stay on separate layers because `filter` applies to a whole element —
  folding them together would smear the 1px lattice.
- Fallbacks for both `@supports not (backdrop-filter)` and
  `@media (prefers-reduced-transparency: reduce)` swap in opaque surfaces.
- **Theming**: `data-theme="light" | "dark"` on `<html>`, plus `prefers-color-scheme` when the user
  has not chosen. A pre-paint inline script applies the stored choice to avoid a flash.
- **Motion**: honours `prefers-reduced-motion: reduce`.

## 8. Mobile shell

- A single scrolling column capped at 460px, centred on wider viewports.
- Sticky glass header: a hamburger button (left), screen title (centre), and a 42px mascot avatar
  (right). Chat is the one exception — it renders no header at all (see 8.1).
- **No tab bar.** Navigation between Overview / Chat / Integrations, language, theme and account all
  live behind the hamburger, in a single left-sliding drawer — one navigation surface instead of a
  tab bar plus a separate settings sheet. Reaching that drawer from chat is not possible, since chat
  has no hamburger to open it with.
- `viewport-fit=cover`, so the chrome runs under the status bar and home indicator; the drawer and
  header both pad by the matching `env(safe-area-inset-*)`.
- Every tap target is at least 44px (36px for the compact header icon button); text inputs use 16px
  type so iOS Safari does not zoom on focus.
- Chat locks the shell to the viewport and scrolls only the transcript.

### 8.0 Skeuomorphic buttons

Primary and glass-variant buttons are deliberately raised rather than flat, but kept light: a thin
top-edge highlight, a faint inner shade along the bottom for roundness, and one soft ambient shadow —
enough to read as physical and pressable without a heavy 3D bevel. Pressing a button flattens its
shadow further (in addition to the existing scale-down), simulating it being pushed in.

### 8.1 Chat's screen

Deliberately bare, closer to a mascot app than a feature tour — and the one screen in the app with no
header chrome at all:

- No header, no hamburger, no drawer (`WorkspaceShell`'s `hideHeader` prop) — the screen is nothing
  but its own content, full-bleed. Every other screen keeps the normal glass header; this is
  chat-specific, not a global change.
- Always light theme, independent of the visitor's stored preference or system setting — with no
  drawer to carry a theme switcher, leaving it to the stored preference would strand a dark-mode
  visitor with no way back. The preference itself is untouched, so other screens still honour it.
- Home state: no heading, no suggestion row above the fold — just the mascot, large (200px) and truly
  centred in the available space, holding a `happy` mood and a standing welcome bubble that tells you
  a work report is waiting. (The stream's default top-aligned list layout is overridden to
  flex-centre when there is nothing to list yet — otherwise the single centred child still ends up
  packed near the top with empty space below it.) A pill composer stays docked to the bottom
  regardless of state.
- Tapping or shaking the mascot drops six action chips into exactly two rows of three, docked directly
  above the composer — all at once on a tap, one per shake otherwise. Once the last one lands each row
  drifts horizontally on its own rather than sitting still or forming a taller stack. Each chip's icon
  carries its own colour so six read as six different things rather than one grey square repeated.
  Typing a free-form message into the composer and sending it runs through the same `matchIntent`
  scripting as a chip. Either way, the flow is the same — tool cards, then a streamed reply — and a
  stop control on the composer can cut that reply off mid-flight.

## 9. Accessibility

- All interactive controls are real buttons, links or inputs and reachable by keyboard.
- The mascot exposes `role="button"` with a mood-bearing `aria-label`, and responds to Enter/Space.
- Speech bubbles are `role="status"`; tool cards expose `aria-expanded`.
- Focus rings come from the design system's `--focus-ring` token.

## 10. Risks and follow-ups

| Risk | Mitigation / next step |
|---|---|
| `backdrop-filter` is expensive with many stacked panels | Panel count is bounded; fallback exists |
| The composer invites free typing, but replies are scripted | `matchIntent` falls back to a message explaining the demo's limits for anything outside the six scripted intents |
| No auth, so any route is directly reachable | Acceptable for a demo; real build needs middleware |
| Caret measurement is an approximation | Good enough for gaze; would need per-font metrics to be exact |
| Three stacked `backdrop-filter` layers per surface is not free on older phones | Card count per screen is bounded; the reduced-transparency path drops both extra layers |

## 11. Rive mascot experiment

`lumus-app-rive/` (branch `feature/rive-mascot`) is a fork of `lumus-app` that swaps the mascot's
rendering engine from hand-authored inline SVG/CSS to a [Rive](https://rive.app) state machine, to
evaluate whether Rive gives smoother/cheaper motion and an easier hand-off to a motion designer. Scope
is identical to sections 1–9 above — only §6 (The mascot)'s *implementation* changes: `Mascot.tsx`
drives numeric/boolean/trigger inputs on a `public/mascot.riv` asset instead of setting
`data-mood`/`data-expression` attributes for CSS to key off. See the asset contract documented at the
top of `lumus-app-rive/components/mascot/Mascot.tsx`. Not yet decided whether this replaces
`lumus-app`'s mascot or stays a parallel experiment; pending a real `.riv` asset to evaluate against.
