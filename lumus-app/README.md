# Lumus — AI assistant demo

A **mobile** demo of an AI assistant that connects to Calendar, Gmail and Jira to report on work,
research it and book meetings — with **Lumi**, a mascot that reacts to what you are doing.

Everything is fixture data. No external API is called, nothing is persisted, no credential is stored.

Open it at a phone viewport (375x812 is what it was tuned against). On a wider screen the app stays a
centred phone-width column; there is no separate desktop layout by design.

## Run it

```bash
npm --prefix lumus-app install
```

```bash
npm --prefix lumus-app run dev
```

Then open the URL it prints — <http://localhost:3000> unless `PORT` says otherwise. The `dev` script
carries no `-p` flag on purpose, so a harness or a second checkout can assign a free port instead of
colliding; nothing here is tied to a fixed one (no OAuth callback, webhook or CORS origin to match).
`/` redirects to `/login`.

Demo credentials: any email, then OTP `000000`. Email is the only sign-in path.

## Screens

| Route | What it shows |
|---|---|
| `/login` | Boot splash, then email-only sign-in (no password, no Google, no theme/language switcher, forced light) → one-time code step; success lands on `/chat` |
| `/dashboard` | Today's agenda, inbox needing action, sprint progress, floating "brief me" CTA |
| `/chat` | Mascot-only home (resting `neutral` face, standing welcome bubble) plus an always-docked composer; tap the mascot to drop the actions out from under its feet (and step its face one third of the way round the idle check-in loop). Sending — from a chip or the composer — holds the big mascot in `thinking` for 4.5s, then shrinks it away as the transcript takes over with live Calendar/Gmail/Jira tool-call cards; a stop button cuts a reply off wherever it stands |
| `/integrations` | Connect and disconnect tools, with the exact permission scopes |
| `/mascot-gallery` | Dev-only, not linked from the app nav — every eye-shape-library expression and every app mood rendered at once, for previewing the set without triggering each one by hand |

## Try the mascot

Lumi's body is a supplied raster cutout (`public/mascot/lumi-body.png`, 732×732), not a vector path —
the face (eyes, shutters, think-bubble/orbit/steam/zzz/sparkle decorations) is drawn on top of it in
SVG, positioned from an eye box measured directly off a reference face by scanning its pixels for the
glow regions.
The `BrandMark` logo (topbar/drawer) is unrelated and still the original vector triangle — only the
interactive mascot uses the new artwork.

Every mood expresses itself through the eyes alone — there are no brows, mouth, blush, or pupils. Each
mood applies a `transform` (scale/skew, occasionally asymmetric between the two eyes) to the same neon
capsule shape, borrowing its silhouettes from a 16-state reference eye-animation set: a wide flat
crescent for `happy`, an even wider skewed glare for `angry`, a lopsided squint (one eye rounder, one
flattened) for `thinking`, and a slightly enlarged frame for `watching`/`working`. That same reference
set is also exposed as a full eye-shape library — see below.

- **Tap** briefly — it hops and says something.
- **Tap three times fast** (within 1.4s, `ANGRY_TAPS`/`ANGRY_WINDOW_MS`) — it turns properly angry:
  shakes, eyes glare, turns red and steams, buzzes on phones that support `navigator.vibrate`. There
  is no long-press-to-anger and no shatter-into-shards combo anymore — repeated taps is the one way in.
- **Hold and move it** — the mark tracks your finger 1:1 on **both** axes (`--drag-x`/`--drag-y`) and
  can be dragged right out to the edges of the device, most of it overhanging
  (`DRAG_OVERHANG_RATIO`), then springs back the moment you let go.
- **Hold and shake it, inside its own frame** — drag back and forth while still pressed. It wobbles
  *where it is* rather than snapping back to centre, its eyes swap for a pair of spinning "@" glyphs
  (dizzy, `data-dizzy`, self-contained to the gesture rather than routed through mood/expression), and
  **one action chip falls out**. Keep shaking and they keep coming, about one a second
  (`SHAKE_REARM_MS`), with the dizzy eyes held for the whole time rather than blinking off between
  shakes. Detection counts *direction reversals* (3 inside 700ms, ignoring sub-6px jitter) **while the
  pointer stays within `SHAKE_FRAME_SCALE` (1.6×) of the mark's own box** — straying past that frame
  drops whatever reversal count was building, so a drag that wanders off across the screen never
  registers as a shake the way rattling it in place does.
- **Shake it empty** — the shake that produces the *last* chip loses it its temper: `angry`, with the
  red tint, steam and rattle. Shake it again afterwards and every chip goes back in, ready to be
  shaken out from the start.
- **Leave it alone** — it checks in: the eyes step through `neutral` → `attentive` → `unimpressed`
  every 3s with an occasional "still there?" line, then, past 10s untouched, actually falls asleep —
  `sleeping` shuts the eyes, draws the lids and drifts zzz, and the float slows. Any pointer or key
  press wakes it back to `idle` and restarts the check-in from `neutral`. Falling asleep is a mood
  change rather than an expression, and neither the check-in nor the sleep ever fires out of
  `thinking`/`working`/`watching`/`shy` — those mean something is in flight.
- **Focus an OTP box** — the eyes shut and two shutters slide over them; any field with
  `type="password"` or `data-secret="true"` triggers this (the login flow has no password field
  anymore, but the OTP boxes carry `data-secret`).
- **Focus a text field** — the eyes widen slightly (`watching`).
- **Send a chat message** — the eyes squint asymmetrically and chat bubbles drift up off the head one
  after another (`thinking`); once a tool actually runs, the bubbles give way to orbiting dots and the
  aura takes that tool's brand colour (`working`).
- **At rest** — chat's home holds the library's `neutral` face; elsewhere the eyes keep their default
  capsule shape and blink on a slow idle loop. No smile, blush, or pupil at rest or during `happy` —
  the eye shape alone carries the mood.

### Reactions to the work itself

Chat's own flow drives two more reactions, both borrowing a face from the eye-shape library through
`express()` rather than minting new moods (see below):

| When | Reaction |
|---|---|
| A tool call runs past 1350ms | `confused` plus "this is slower than I expected" — the slow calls (1400–1500ms) trip it, the quick ones (800–1300ms) do not, so a spinner never stalls silently |
| A tool call fails | `confused`, then `sad` a beat later, naming the tool that went quiet; the card turns red and the turn stops rather than streaming a reply that claims success |

There used to be two celebrations on top of these — a `laughing`/`happy` combo after three clean
requests in a row, and a `proud`/`happy` bow once every quick action had been used. Both are gone: a
**finished turn now lands on exactly one resting state**, plain `idle` with no borrowed expression and
no bubble. A reply that has just arrived is the thing to read, and a mascot reacting over the top of
it only competes with it.

The failure is scripted, not random: `failsFirstTime` on the `standup` intent's Jira call fails once
per session and succeeds on retry, so the reaction is demoable on demand without leaving an action
permanently broken. That intent has a single tool, so failing it stops the turn cleanly.

### The eye-shape library

`markPaths.ts` exports `EYE_EXPRESSIONS`, sixteen named states matching a reference eye-animation set,
in that sheet's own order: `neutral`, `attentive`, `surprised`, `excited`, `happy`, `laughing`, `angry`,
`sad`, `scared`, `suspicious`, `confused`, `curious`, `proud`, `shy`, `unimpressed`, `sleepy`.
`<Mascot expression="surprised">` renders that state's eye shape instead of the mood-driven one via a
`data-expression` attribute — the corresponding rules live in `mascot.module.css` under "Eye-shape
library". The prop and the context's `express()` both feed that attribute; chat's home holds `neutral`
through it, and the work reactions below borrow a face for a moment. Everywhere it is unset, the
mood-driven eye shapes (above) apply unchanged.

One ordering rule matters: `shy` and `sleeping` shut the eyes, and no eye *shape* can express
"closed", so those two mood rules are repeated after the library to win on source order. Without that,
chat's held `neutral` kept the eyes wide open right through the idle-sleep state.

`happy`, `angry` and `shy` appear in both this list and the mood list. They stay distinct because
moods render as `data-mood` and expressions as `data-expression`, and nothing sets both — but the two
are unrelated looks, so don't read one as an alias for the other.

Each state is **two** numbers per eye, both generated from its reference SVG by
`scripts/port-eye-expressions.mjs` (see [below](#eye-shape-and-wander-are-generated-not-eyeballed)):
a `scale()` for size and a `rotate()` for tilt. The rotation is what makes `angry` converge into `\ /`
and `sad` splay into `/ \`; an earlier pass shipped only the scale, which flattened all sixteen into
near-identical capsules.

## Commands

```bash
npm --prefix lumus-app run typecheck
```

```bash
npm --prefix lumus-app run build
```

Do not run `build` while `dev` is running — they share `.next`, and the production build overwrites
the chunks the dev server is holding, which makes every route return 500 until `.next` is deleted.
`next.config.ts` reads `NEXT_DIST_DIR`, so a build alongside a live dev server goes elsewhere:

```bash
cd lumus-app && NEXT_DIST_DIR=.next-build npx next build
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

The two steps are laid out differently, keyed off `data-step` on `.hero`. The **email** step carries
the mascot and starts 58px down the page — the form is short, and hanging it just under the brand mark
left it top-heavy with dead space below. The **code** step drops the mascot entirely and keeps the
tighter 18px padding: it is a six-box focus task with its own instructions, and a 188px character above
it only pushed the boxes toward the keyboard for nothing.

## Architecture

Next.js 15 App Router, React 19, TypeScript strict (with `noUncheckedIndexedAccess`), CSS Modules.
No UI framework or CSS framework — colours come from the repo's generated design-system tokens.

```
lumus-app/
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

Three layers, so app state, user reactions and one-off faces cannot fight:

- **base mood** — `idle`, `watching`, `shy`, `thinking`, `working`, `sleeping`
- **override mood** — `happy`, `angry`, timed, wins while active
- **expression** — `express(name, ms)` puts one of the 16 library eye shapes on top for a moment,
  independent of mood. This is how a one-off reaction gets its own face (`confused` for a stalled
  call, `sad` for a failed tool) without minting a whole new mood: the library's CSS already exists, it
  keys off `data-expression` so it beats the mood's own eye rule on source order, and the body — bob,
  tint, sparkles — is still the mood's to drive. A live `express()` also outranks the static
  `expression` prop, since the prop is a screen's fixed choice and this is a reaction happening now.

`MascotProvider` owns a document-level `focusin`/`focusout` watcher. A `password` input or any
`data-secret="true"` input sets `shy`; any other text field sets `watching`. `Mascot` reports its own
viewport centre on a 200ms interval (plus resize/scroll) so `ConnectionBeam` can draw from it.

The provider also owns the idle check-in/sleep cycle, so every route gets it rather than each screen
wiring its own: every 3s idle it steps `expression` through `neutral` → `attentive` → `unimpressed`
(exported as `IDLE_CYCLE_EXPRESSIONS`, so a screen that wants to nudge the same loop by hand — chat's
mascot tap — advances through the same three faces) with an occasional line from `t.mascot.idle`, then
past 10s untouched sets `sleeping`. A screen that drives `baseMood`/`expression` directly to hold one
state on screen — the mascot gallery — passes `idleCheckIn={false}` to opt out, since the cycle would
otherwise fight whatever it set.

Tapping the mascot three times in a row within 1.4s (`ANGRY_TAPS`/`ANGRY_WINDOW_MS` in `Mascot.tsx`'s
`onPointerUp`, independent of mood) turns it angry — `pulse('angry', ANGER_MS)`. There used to be two
separate paths into `angry` (a ~850ms long-press, and repeated taps triggering an unrelated shatter
combo instead); both were retired in favour of this one. Holding it no longer turns it angry by
itself — instead every `onPointerMove` while pressed writes `--drag-x`/`--drag-y` (the finger's offset
from where the press started) and a `data-dragging` flag straight onto the root element via a ref, and
`.drag` picks them up. Four details make it feel like a grip rather than a button:

- **The drag gets its own transform layer.** `.drag` wraps `.float` (idle bob) which wraps `.react`
  (press squash, every mood animation, the shake wobble) — three nested groups, one property each.
  Nested transforms *compose*; competing declarations on one element do not, since an `animation`
  replaces the whole `transform` property rather than adding to it. With the offset on `.react`
  alongside the wobble, shaking a dragged mascot yanked it back to centre and rattled it there — the
  same class of collision the two nested eye groups exist to avoid.
- **`transition: none` while dragging.** `.drag` carries a spring for the return, and leaving it on
  during the drag made the mark lag a fifth of a second behind the finger — the single reason an
  earlier pass read as "it doesn't move at all". The spring returns on release, and re-applying it
  against a `--drag-x` reset to `0` is exactly what eases the mark home, so no separate return
  animation exists — and because it lives on its own layer, that return works even if a wobble is
  still running on `.react`.
- **The flag is written imperatively, not via state.** `setPressed` has not committed by the first
  `pointermove` of a quick gesture, so a `data-pressed`-driven selector dropped the opening frames of
  every drag. (`data-pressed` still drives the press squash on `.react`.)
- **No `onPointerLeave` handler.** The mark translates out from under the finger as it is dragged; a
  leave firing mid-gesture cancelled the drag and snapped it home. Pointer capture keeps events
  arriving, and `pointerup`/`pointercancel` cover every real way a gesture ends.

Travel is clamped to the enclosing `.phone` column rather than the window, because the shell clips to
that column — clamping to the viewport would let a drag run off into a clipped region on any screen
wider than the column. On a phone the two are the same thing. The clamp then adds
`DRAG_OVERHANG_RATIO × size` (0.42) of deliberate slack past each edge: stopping where the mark's
*edge* meets the screen's leaves almost no travel at all on a phone — a 200px mark in a 375px viewport
could only move ±87px — so letting most of it overhang is what makes "drag it to the edge of the
device" actually possible. Chat's empty state also relaxes `.stream` to `overflow: visible` (there is
nothing to scroll with an empty transcript, and `overflow-y: auto` clips *both* axes) so the mascot is
not cut off partway through a drag.

A shake **repeats within one gesture** rather than firing once: `SHAKE_REARM_MS` (1s) gates how often
`onShake` may fire, and two separate latches keep that honest — `shakeCooldown` clears itself on a
timer, while `shookThisPress` lasts the whole press so releasing after a shake is never also read as a
tap. The cooldown gates *firing* and not counting: reversals keep banking while it runs, so a gesture
that never stops shaking trips the next shake the instant it lifts. Gating the count instead cost an
extra three flips (~400ms) per chip on top of the interval, which showed up as a measured ~1.45s
cadence where 1s was wanted.

Shaking swaps the eyes for a `dizzy` reaction: both `.eye` groups drop to `opacity: 0` and a sibling
`.dizzyEyes` group — two "@" `<text>` glyphs placed at the exact same coordinates the capsule eyes sit
at — takes over, alongside the existing `shakeWobble` body rattle. The glyphs replace the eyes rather
than floating near the head, on purpose.

Each glyph spins **on its own axis and stays put**: `transform-box: view-box` plus a fixed
`transform-origin` — the eye's own centre in artwork coordinates (`283px 419.5px` left, `414px 419.5px`
right, from `markPaths.ts`) — puts the pivot exactly where the glyph sits, and one of the two runs
`animation-direction: reverse` for a googly asymmetry. The group itself carries no transform. An earlier
pass also rotated `.dizzyEyes` as a whole, which — its origin being the midpoint *between* the eyes —
swung the pair around each other in a circle instead. Legible, but not what "each eye spinning" means.

`view-box` rather than `fill-box` is load-bearing, not a style choice: `fill-box` on an SVG `<text>`
worked in every browser tested except iOS Safari, where it computes the box from font metrics instead
of the rendered glyph and gets it badly wrong — the rotation's centre lands well outside the mascot, so
the glyph appears to fly off the body on every spin instead of spinning in place. Anchoring to a known
point in the artwork's own coordinate space sidesteps the bug rather than working around it, since
nothing is asking a browser to measure a box in the first place.

It is deliberately local to `Mascot.tsx` rather than a mood or expression — like the wobble, it belongs
to the gesture, not app state, so nothing else in the app can accidentally trigger or clear it.

Because shakes now repeat, the dizzy window is **pushed out** on each one rather than queueing its own
expiry: one replaceable timer per effect (`dizzyTimer`/`wobbleTimer`/`rearmTimer`). Stacking a fresh
`setTimeout` per shake meant the *first* one's expiry switched the eyes off while a later shake still
had them on, so the effect flickered instead of holding for as long as the shaking lasted.

The shake that empties the mascot of its last chip sets `angry` (a plain `pulse`), so running it dry
has a consequence rather than just stopping.

The `happy` mood is built to survive being *held*, not just pulsed, and to read as happy at a glance
rather than only up close: two eager `hop`s on arrival, then an infinite `happyBob` starting at 1.2s
so a sustained happy mascot keeps moving instead of freezing; the wide-crescent eye shape (not a
separate mouth or cheek colour, so it survives shrinking to a small size); a brighter `auraGlow` on
the aura, slower and steadier than the working/thinking pulse so it reads as content rather than busy;
and four rising `.sparkle` circles — all exist only in this mood.

### The radiating glow

Underneath everything, a soft bloom swells out of the body on a slow loop (`.radiate`/`.radiateRing`),
so the mark reads as lit from within rather than pasted onto the page. Two ellipses share one `radiate`
keyframe, the second offset by half a cycle so the swell is continuous rather than leaving a dead beat
between repeats. They sit *behind* the artwork, so the effect only ever shows as a halo around the
silhouette, and they reuse the same `aura-` gradient the steady aura does, which means they pick up the
running tool's accent colour for free.

The keyframe grows from `scale(0.68)` while fading in and back out, so each ring appears to emerge from
inside the body rather than pop into existence at its edge. It is blurred far harder than the aura —
34px against 16px — because at this size a lightly blurred ring still reads as a *ring*, and the point
is a soft bloom with no visible edge.

Duration, how far the swell reaches and how bright it peaks are all CSS custom properties
(`--radiate-duration`, `--radiate-scale-end`, `--radiate-peak-opacity`) rather than baked into the
keyframe, so a mood can retune any of them without redefining the animation — and, just as importantly,
the second ring's `animation-delay: calc(var(--radiate-duration) / -2)` derives from whatever duration
is in effect, so the half-cycle offset that keeps the swell continuous stays correct under every mood's
override instead of only being right for the one duration it was tuned against.

Defaults are 5.4s / `scale(1.3)` / 0.3 peak opacity. `thinking`/`working` cut the duration to 3s, the
same moments the aura itself brightens, so a request in flight reads from across the screen. `sleeping`
stretches it to 8s. Voice mode (`watching`) gets its own tuning on top of the 3s duration — `scale(1.69)`
and 0.39 peak opacity, a third further out and 30% brighter than everywhere else — because listening has
no streaming reply to also draw the eye, so the glow is the only sign anything is happening and has to
carry that alone. The transcript's inline markers opt out entirely via `data-quiet` — a pulsing halo on
a 40px mark beside a finished answer is motion with nothing to say.

### The body is a raster image, not a path

`markPaths.ts` exports `MASCOT_VIEWBOX` (`0 0 732 732`, matching the artwork's native pixel size) and
`MASCOT_BODY_SRC` (`/mascot/lumi-body.png`), plus the measured eye geometry and the `EYE_EXPRESSIONS`
library — nothing else, since there is no body path left to describe. `Mascot.tsx` draws the body with
a plain SVG `<image>` at `x="0" y="0" width="732" height="732"`, then layers the face on top the same
way it always did.

Two consequences of switching from vector paths to a raster cutout:

- **No path to clip the sheen streak or the angry tint to.** Both now sit inside a `<g mask="url(#body-mask-…)">`,
  where the mask is the same `<image>` referenced a second time inside an SVG `<mask>` — its alpha
  channel (0 outside the shape, however translucent) does the clipping that `clipPath` used to do
  against the vector paths. `mix-blend-mode: color` on `.tint` still gives the angry red its texture,
  and it still respects the artwork's own shading (a `mask` also multiplies in luminance, letting a
  little more or less tint through with the art's highlights and shadow) rather than flattening it.
- **Every raw SVG-user-unit value inherited from the old 161×144 mark had to move to the new scale.**
  Eye geometry came from directly measuring the reference face's pixels (scanning for its bright glow
  regions, not eyeballed); everything else — lid paths, shutter geometry, the orbit/steam/zzz/sparkle
  decorations, every `translateY`/`translate` keyframe on `.float`/`.react`, and every stroke-width —
  was uniformly scaled by the same ~4.8× the viewBox grew by. (Plain CSS `filter: blur()`, like the
  aura's, is the one exception — it resolves in real CSS pixels regardless of viewBox scale, so it did
  *not* need rescaling; only the SVG-native `feGaussianBlur stdDeviation` values did.)

### Neon eyes

Each eye is layered outward-in: a wide `--mascot-eye-neon` (`#7cc4ff`) halo through a 34px-radius blur
(`eyeGlowOuter`), a tighter `--mascot-eye-glow` glow through a 16px blur (`eyeGlowInner`), then the
solid white `--mascot-eye` core.

Two things are deliberately *absent*:

- **No rim stroke.** One used to sit on top at 6px of the neon colour, fully opaque. A crisp outline
  reads as a sticker border rather than emitted light, and at the old turquoise it fought the body's
  royal blue outright.
- **No pupil.** An earlier pass kept one for gaze-tracking, but that interaction (and the
  `lookPointRef`/caret-measuring machinery behind it) went away once mood moved to eye-shape-only, so
  nothing was left drawing a target for a pupil to track.

The halo colour has to satisfy two constraints at once, which is why it is a pale blue rather than a
punchy one: the hue stays inside the body artwork's own family (`--mascot-a1`..`--mascot-c2` run
`#48dbfd`..`#001cf8`), *and* its luminance has to sit clearly above the body's or the bloom just
dissolves into it — a mid-blue like `#4aa8ff` disappears completely.

Those three shapes sit inside their own inner `.eyeWander` group, independent of `.eye`'s own
mood/expression transform, so a continuous idle wobble can run without fighting it for the same CSS
property.

### Eye-shape and wander are generated, not eyeballed

`scripts/port-eye-expressions.mjs` emits the whole "Eye-shape library" and "Exact-ported idle wander"
sections of `mascot.module.css` from the reference SVGs. Run it and paste the output over those two
blocks:

```bash
node scripts/port-eye-expressions.mjs <path-to-reference-svgs>
```

Three things come out of each source file, and dropping any one of them was a real regression at some
point:

- **Size** — the eye `<path>`'s bounding box (these are capsules, so the arc/line endpoints give the
  box exactly), divided by `neutral`'s, becomes the `scale()`. Our own capsule is close to `neutral`'s
  aspect ratio (58×133 = 0.436 vs 18.6×41.2 = 0.451), so the ratio transfers cleanly.
- **Tilt** — the rest-frame (`0%`) `matrix()`'s rotation, as the *mirrored* half
  `(θleft − θright) / 2` applied `+m`/`−m`. The source randomises each eye slightly, so the mirrored
  half is the intentional signal; taking it per-eye instead makes symmetric states look lopsided.
  Genuine asymmetry (`suspicious`, `confused`, `curious`) survives anyway, because those states' two
  eyes have different path boxes and so get different `scale()`s.
- **Wander** — the state's own `oeil0`/`oeil1` `@keyframes` (a `matrix()` per frame, ~90 steps) as a
  delta relative to its own rest frame, keeping only the 2×2 rotate/scale/skew part. The source's
  translate values are mostly an artifact of rotating about a pivot at its viewBox's `0 0`, far from
  the eye, which becomes a large wrong offset once re-pivoted at our own eye's centre. Timing
  (2.967s, linear, alternate) is copied from source.

Two caveats worth knowing:

- `SCALE_X_CAP` (2.05) exists because the reference moves its own eyes further apart for wide-eyed
  states while ours sit at fixed x centres 131 units apart. Uncapped, `surprised` (2.42×) overlaps its
  neighbour. The three widest states share the cap and stay distinguishable by height.
- `bloub-triangle-surpris` and `-excite` are no longer on disk. Their geometry is transcribed in the
  script's `FALLBACK` table and their keyframes sit in `scripts/eye-wander-fallback.css`, recovered
  from a run made while the files existed. Restore the two SVGs and both become dead code; the script
  warns rather than silently dropping a state if data for one goes missing entirely.

These animations key off `data-expression`, which only renders when a screen passes the `expression`
prop (the gallery does). The app's own 8 moods drive `.eye` through `data-mood` and never set
`data-expression`, so they keep running the lighter, hand-authored shared `eyeWander` keyframe.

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

`/chat` carries no header chrome at all — no title bar, no hamburger, no drawer. Losing the hamburger
means the drawer's sign-out and cross-page nav are unreachable from here; `/dashboard` and
`/integrations` still exist and still carry their normal header, just not linked to from chat anymore.
The one piece of chrome it does keep is the composer — see below.

The one exception is `.newChatFab`: a single floating glass icon button, `position: fixed` top-right,
rendered only once `turns.length > 0` (the home state has nothing to reset, so it stays exactly as
bare otherwise). It resets `turns`/`busy`/`revealed`/`activeTool` — not `baseMood`, since emptying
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

`.actionFan` holds six action chips, laid out in exactly **two rows of three** — `actionRows` in
`page.tsx` splits `suggestions` down the middle regardless of how many there are, so a seventh action
grows a row wider rather than adding a third row. It is docked just above the composer rather than
hanging off the mascot's feet, so the chips read as belonging to the input they feed. That is why it is
a child of `.root` and not of `.emptyStage`: it is `position: fixed`, and `.emptyStage` takes a
`transform` while shrinking, which would make it the containing block and drag the fan along with it.
`.root` carries `--composer-h`/`--composer-inset`/`--fan-h` so the composer, the fan and the home
state's bottom padding are all positioned off the same numbers instead of three sets of magic values.

How many chips are *out* is a count (`revealed`), not an open/closed flag, because the two ways of
getting them out differ:

- **Tapping** drops the whole set at once, staggered (`--i` × 45ms under `data-mode="all"`), and
  tapping again puts them all back.
- **Shaking** hands them over one at a time, one per shake — so roughly one a second while a shake is
  held. There is no stagger in this mode (`data-mode="step"`): the shake already spaces them out, and a
  delay would only lag each chip behind the shake that produced it. Shaking while every chip is
  already out pulls them all back in instead, which is what makes the gesture a loop rather than a dead
  end, and the last chip to fall makes the mascot [angry](#try-the-mascot).

A shaken-loose chip is **thrown from the mascot** rather than simply appearing. `.dropCard` is parked at
the mascot's live viewport centre — read from the context's `anchorRef`, the same anchor
`ConnectionBeam` uses, so it works even partway through a drag — and `.dropCardInner` runs the fall,
travelling `--drop-dy` (measured from that anchor to the fan's top when the shake fires) over
`DROP_FLIGHT_MS`. Two layers again: the wrapper owns the centring `translate`, the child owns the
animation, so the two never compete for `transform`. The *real* chip is deliberately held back until the
flight lands — `revealedRef` moves immediately so the next shake still computes the right chip, while
the visible count waits — otherwise the card and the chip would appear in two unrelated places at once
and the throw would explain nothing.

Chips are individually `data-shown`, and each drops from 52px up, tipped over 16°, landing upright in
300ms on an overshooting curve — deliberately fast and pronounced, since the drop *is* the gesture's
feedback. The opacity leads the transform (90ms against 300ms) so the chip is already visible while it
is still falling, rather than fading in once it has landed.

Each row is also a **marquee**, but only once the fan is *full* (`data-full`) — while chips are still
being shaken out one at a time a moving row would make them hard to count and harder to hit, so the
rows only come alive after the last one lands. `.actionRow` clips and fades its edges (a `mask-image`
gradient, so a chip half in view reads as "more over there" instead of a clipped bug), and the
`.actionTrack` inside holds the row's chips **twice** and slides to `translateX(-50%)` on a loop. Two
copies plus a uniform flex `gap` is what makes the seam invisible — -50% lands the second copy exactly
where the first began. The two rows drift in opposite directions (`data-dir`, the second just
`animation-direction: reverse`), and the drift is delayed 620ms so it starts only once every chip has
finished dropping in.

Unshown chips are `tabIndex={-1}` plus `pointer-events: none`. Each chip's icon swatch
carries its own tint (`data-tone` in `chat.module.css`) — Calendar/Gmail/Jira reuse their real brand
colour, the two tool-less actions (below) get their own — so six chips read as six different things at
a glance rather than the same grey square repeated. Tapping a chip runs the same scripted flow as
before — tool cards (if the intent has any), then the streamed reply. A mascot tap also steps
`expression` one face around `IDLE_CYCLE_EXPRESSIONS` (`neutral` → `attentive` → `unimpressed`) via
`express()`, independent of — and layered on top of — whatever the ambient idle check-in is doing.

One trap worth naming, since it is easy to reintroduce: a shake has to both decide the next count
*and* speak about the chip it produced, and doing that inside a `setRevealed` updater means calling
into the mascot context while React is rendering (`Cannot update a component while rendering a
different component`). `revealed` is therefore mirrored into `revealedRef` and the decision is made in
the event handler, with `setReveal` writing both so they cannot drift apart.

Two of the six have no tool calls at all — `summarize-doc` and `generate-image` in `chatScript.ts`,
`tools: []` — since neither maps to a real Calendar/Gmail/Jira integration; the reply streams straight
in. They are also checked *before* `brief` in `INTENTS`, because `brief` matches on the bare keyword
"tóm tắt" ("summarize"), which is a substring of "Tóm tắt tài liệu" ("summarize a document") —
`matchIntent` takes the first keyword hit in array order, so the more specific intents need to go
first or the doc-summary chip would always resolve to the daily brief instead.

The tap hook is `Mascot`'s `onTap` prop: it fires only on a plain tap, never on the tap that completes
the 3-tap angry combo, and when supplied it *replaces* the default happy-blip-plus-bubble so a screen
holding a sustained mood does not get stomped on.

Chat turns carry no name labels at all: the user's bubble has no "You" tag, and the assistant's reply
has no "Lumi" text — a small non-interactive `<Mascot>` (`.replyMascot` in `chat.module.css`) sits
above the reply instead, so the mascot's current mood (thinking bubbles, working orbit, tool colour) is
the identity marker, not text.

Those inline mascots pass **`quiet`**: no speech bubble, and transient `express()` faces from context
are ignored so only the *mood* shows through. A bubble there floats over the message above it, and the
idle check-in cycling its eyes every three seconds beside a finished answer is movement with nothing to
say — but the mood still has to land, or a turn in flight could not read as `thinking`/`working` next to
its own reply. That combination is what makes a completed turn settle on exactly one resting state.

The pre-reply "thinking" pauses (`THINK_BEFORE_TOOLS_MS`,
`THINK_AFTER_TOOLS_MS` in `app/(workspace)/chat/page.tsx`) are held at 2.2s and 1.1s (4.5s for
`HOME_THINK_MS`, the first message's beat at full mascot size) specifically so that mood is visible
rather than flashing by. Across that whole wait a **scan sweep** (`.scan` in `chat.module.css`) runs
behind the screen: a band of brand-blue light travelling top to bottom on a loop, a blurred `.scanGlow`
with a crisp `.scanLine` at its leading edge — the line alone reads as a rendering seam, the glow alone
as a vague drift.

Its lifetime is `scanning`, deliberately narrower than `busy`: it starts when the request is sent and
stops at the **first streamed chunk** of the reply (`if (cursor === 0) setScanning(false)`), not when
the reply finishes. That stretch is precisely the one with nothing to show; once words are arriving,
they and their caret are the progress indicator and a sweep behind them just competes for attention.
Every early exit (abort, tool failure, reset) clears it too, so it cannot outlive the turn.

One mechanical note: both layers live inside a single moving `.scanBeam` rather than each carrying the
animation. A percentage `translateY` resolves against the element's *own* height, so giving the same
keyframes to a 2px line and a 38%-tall glow would move them wildly different distances.

`.stream` scrolls the transcript without a visible scrollbar (`scrollbar-width: none` plus a
`::-webkit-scrollbar { display: none }` rule) — the glass UI has no chrome for a native scrollbar and
one cutting across it would read as a foreign control.

### The composer

A pill-shaped input is docked to the bottom of `/chat` in both the empty state and the transcript
(`Composer` in `page.tsx`, styled in `chat.module.css`) — the one piece of chrome besides the
new-chat FAB that this otherwise chrome-free screen keeps. Its trailing button reads the turn's phase
rather than being a separately-tracked mode: a mic while the draft is empty, a send arrow once there
is text, and a stop square while `busy` — pressing stop sets a ref that every `await` point inside
`send()` polls in ~150ms hops, so the reply is cut off (and the assistant bubble finalised with
whatever text had streamed so far) within a beat rather than only once the current wait happens to
finish. Focusing the field holds `express('surprised', null)` for as long as it has focus — layered on
top of the generic `watching` mood the focus watcher already applies to any text field — and blurring
clears it.

### Voice mode

Tapping the mic (the trailing button while the draft is empty) opens `voiceMode` — not a fancier mic
button, a listening screen that replaces the composer. It is **one shape in both cases**: `.voiceDock`,
a short pill of moving colour standing for the incoming voice, sitting on the screen's centre line with
a round close button hung off its right edge.

The close button is `position: absolute`, offset by `calc(50% + var(--voice-pill-w) / 2 +
var(--voice-gap))`, rather than a second flex child. As a flex sibling it contributed its own width to
the centred row, which left the *pill* off-centre by half a button; taking it out of the flow puts the
pill on the centre line and lets the button follow it. `--voice-pill-w` is declared once on `.voiceDock`
and used for both the pill's width and that offset, so the two cannot drift apart.
It never brings a mascot of its own — from a fresh conversation the centred one is already there and
takes the cycle; mid-transcript there simply is none, and putting one on screen just to listen made the
moment busier than it deserved.

The pill fills with a brand-blue `linear-gradient` sized to `260% 100%` and slides its
`background-position` on a loop. The width matters: `background-size: 100%` leaves nothing off-edge to
slide in, so the gradient would sit still however long the animation ran. An earlier pass floated a few
blurred blobs over a pale background instead; at this size they read as smudges rather than motion, so
the colour itself moves now.

`.root` gets `data-voice` while listening, which trades the home state's fan-sized bottom reservation
for a composer-sized one; without it the centred mascot floats high with dead space beneath. The dock
is a child of `.root`, `position: fixed`, docked off the same `--composer-*` tokens the composer uses.

The centred mascot — the one already on screen from a fresh conversation — cycles
`attentive → suspicious → curious` forever, holding each for `VOICE_HOLD_MS` (1.5s) and blinking
(`VOICE_BLINK_MS`) between them, driven by one `useEffect` that reschedules itself via a chain of
`setTimeout`s (an interval cannot vary the hold against the blink duration). Mid-transcript that state
drives nothing, since there is no mascot to show it; the cycle is left running anyway rather than
conditionally split, because the same effect owns the auto-trigger and a few unread state writes over a
6-second window cost nothing worth the extra branch. Two details make it behave:

- It passes **`quiet`** to `<Mascot>` — the same prop the transcript's inline mascots use — and that is
  load-bearing, not incidental: without it the ambient idle check-in (B18), also just an `expression`
  write on the same shared context, overwrites whichever of the three this just set, on its own 3s
  schedule.
- It sets `baseMood` to **`watching`** for the duration. That is not decoration either: the provider's
  idle timer only stands down for moods that mean work is in flight, and listening otherwise sets no
  mood at all — so on `idle` the mascot dozed off mid-listen, eyes shut and zzz drifting, while the
  dock below it still read "Đang nghe…". `watching` is in that busy set and is the honest description
  besides. The cycle's expression still wins over it, since the eye-shape library's rules come after
  the mood ones.

**The blink is its own nested layer.** `.eyeBlink` sits between `.eye` (the pose) and `.eyeWander` (the
drift) and only ever touches `scaleY`, so it composes with whatever pose is underneath. The first pass
put the blink on `.eye` itself, which forced per-expression keyframes (each restating that
expression's resting scale/rotate) and produced a visible stutter: the eye reopened into the *old*
expression and only then morphed into the new one — two movements back to back. With the blink on its
own layer the screen can swap the expression at the blink's **midpoint**, behind shut eyes
(`.eye`'s 340ms morph is also cut for the duration, so the swap is instant while hidden), and the lid
opens straight into the new pose as one continuous movement.

This is a mockup with nothing actually listening. The same effect also starts a second timer, for a
random point between `VOICE_TRIGGER_MIN_MS`/`MAX_MS` (6–7s), that ends the stage and hands back one of
the six quick actions at random — `runAction(choice.prompt)`, the exact path a tapped chip uses, so the
prompt is written out as a real user turn and runs the ordinary tool-call flow. Both timers — the cycle
and the trigger — are cleared by one cleanup function on cancel or unmount, which matters more than it
looks: without it, cancelling mid-cycle would leave a stray `setTimeout` free to flip the mascot's face,
or fire the action, on a screen that is no longer showing either. Verified by cancelling immediately
after opening and then waiting out the full trigger window afterward — no turn appeared.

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
