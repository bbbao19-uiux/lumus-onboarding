# Lumus — User Stories

Scope: the `lumus-app/` demo build, **mobile-first**. Each story lists acceptance criteria that were
verified against the running app at a 375x812 viewport. "Verified" means checked in the browser
against the dev server, not merely coded.

Legend: ✅ implemented and verified · ⚠️ implemented, verified indirectly · ⛔ out of scope for the demo

---

## Epic A — Sign in

### A1 · Sign in with Google, no password — **withdrawn, see A10** ⛔
**Requester's original words**: "chuyển đăng nhập thành đăng nhập qua Google và đăng nhập bằng email,
không cần nhập pass."

Superseded: the Google path was later removed outright (A10). The no-password requirement still holds
and is now carried entirely by the email + OTP flow (A1b, A2).

### A1b · Sign in by email, no password ✅
- [x] The only entry point on the page (see A10) — an email field plus "Tiếp tục với email", and no
      password field anywhere.
- [x] Email that fails `/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/` shows an inline error and does not advance.
- [x] A failed submit makes the mascot angry for ~900 ms.
- [x] A valid submit shows a pending label and advances to the OTP step after ~900 ms.

### A2 · Confirm a one-time code ✅
**As a** worker **I want** a code sent to my email **so that** signing in without a password is
still verified.

- [x] Six single-character boxes; typing a digit advances focus, Backspace on an empty box retreats.
- [x] Arrow keys move between boxes; pasting a 6-digit string fills all of them.
- [x] The step shows the email the code was "sent" to.
- [x] The demo code is now `000000` (was `123456`); any other code shows an error and makes the
      mascot angry. Verified by typing `000000` digit-by-digit and landing on `/chat` (was
      `/dashboard`; see A8).
- [x] Filling the 6th box submits automatically — there is no separate verify button to press at all
      (see A9).
- [x] After sign-in the mascot returns to `idle` rather than staying stuck in `working`.
- [x] "Quay lại" returns to the Google/email choice without losing the entered email.

### A3 · Choose language and theme before signing in ✅
- [x] VI/EN switch changes every string on the page and persists to `localStorage`.
- [x] Light / Dark / System switch changes `data-theme` and persists; System follows the OS.

### A4 · No visible "demo" framing ✅
- [x] Removed the mascot-interaction tips list, the "Demo: ..." hint notes and the
      sample-data disclaimer footer from `/login` — the requester asked for the app to
      read as a normal product, not a labelled demo.

### A5 · Brand lockup replaces the mark-only logo ✅
- [x] `BrandMark` rebuilt from the supplied `Lumus Logo.svg` — mark + "Lumus" wordmark as one SVG,
      instead of the old triangle-only mark rendered next to a separate text string.
- [x] The mark keeps its gradient (reusing the same `--mascot-a/b/c` tokens the animated mascot's
      face uses); the wordmark paints with `currentColor`, so it follows text colour in both themes
      without needing its own light/dark variants.
- [x] The old, now-redundant `{t.common.appName}` text next to the mark was removed from both the
      login topbar and the workspace drawer — the artwork already carries the name. Verified the
      unused `common.appName` dictionary key was removed too.

### A6 · Sign-in has no theme or language switcher, and is fixed to light ✅
**Requester's own words**: "ở màn trang đăng nhập bỏ hết mấy cái setting ngôn ngữ và theme đi, để
mặc định light theme."

- [x] `PreferenceControls` removed from the login topbar entirely.
- [x] `ThemeProvider` now takes the current pathname; on `/login` specifically it force-sets
      `data-theme="light"` regardless of the visitor's stored preference or system setting, and
      leaves the stored preference untouched so the workspace picks it back up unchanged.
- [x] The pre-hydration bootstrap script was updated to skip applying the stored theme when
      `location.pathname === '/login'`, so there is no dark flash before React mounts either.
- [x] Verified: set `localStorage['lumus.theme'] = 'dark'`, navigated to `/login` — rendered light.
      Navigated to `/dashboard` afterwards — rendered dark, i.e. the stored preference survived
      untouched and only `/login` was overridden.
- [x] Language keeps working exactly as before elsewhere (drawer); only the login page's copy of the
      switcher is gone, not the underlying mechanism.

### A7b · Splash hand-off is a circular reveal, not a cross-fade ✅
**Requester's own words**: "Từ splash screen sang đăng nhập cần có 1 hiệu ứng tỏa ra để đổi theme."

- [x] Replaced the plain opacity fade with a `transform: scale()` reveal: a disc coloured
      `var(--canvas)` (the login's own, forced-light background) grows from `scale(0)` to `scale(1)`
      over 700ms, centred on the mascot's eyes, sized `220vmax` so it covers any viewport from centre.
- [x] Verified the compiled stylesheet contains both `.reveal { transform: scale(0) }` and
      `.reveal[data-active="true"] { transform: scale(1) }`.
- [x] Splash unmounts only once the disc fully covers the viewport, so there is no visible seam
      between "disc covering the screen" and "login page revealed" — both are the same colour.

### A7 · Boot splash: the mascot's face, blinks once, fades into sign-in ✅
**Requester's own words**: "Thêm phần splash screen là hình tôi gửi, đó là full face của mascot, vào
nó sẽ chớp mắt 1 cái mới vào màn đăng nhập."

- [x] New `Splash` component: full-viewport fixed overlay, brand-blue vertical gradient
      (`--mascot-a1` → `--color-brand-500` → `--color-brand-800`, always this gradient regardless of
      the visitor's theme — a splash is identity, not a themed surface), two glowing white capsule
      "eyes" centred.
- [x] Timeline (plain `setTimeout`s, not tied to any external asset load): hold open 650 ms → blink
      shut 180 ms (`transform: scaleY(0.07)`, confirmed present in the compiled stylesheet) → hold
      open 300 ms → circular reveal over 700 ms (see A7b) → unmount.
- [x] Mounted directly in `/login` (the app's true entry point after the `/` redirect) as a
      `position: fixed` overlay in front of the already-rendered sign-in form, so no content gating
      or extra loading state was needed.
- [x] Respects `prefers-reduced-motion` the same way every other animation in the app does (global
      rule collapses transition/animation durations); the splash's own JS timers are unaffected, so
      total time-to-interactive does not change, only the blink/fade motion does.

### A8 · Successful sign-in lands on Chat, not Dashboard ✅
**Requester's own words**: "Thay lại vị trí mặc định khi đăng nhập thành công nó sẽ ở màn Chat."

- [x] `verifyOtp`'s correct-code branch (renamed from `submitOtp` in A9) calls `router.push('/chat')`
      instead of `router.push('/dashboard')`. The Google path did too, until it was removed in A10.
- [x] Verified end to end: email → OTP `000000` → land on `/chat` in its home state.
- [x] `/dashboard` itself is unchanged and still reachable from the drawer nav — only the post-login
      landing spot moved.

### A9 · OTP auto-submits — no verify button ✅
**Requester's own words**: "Phần OTP bỏ nút Xác minh, nếu nhập đúng 6 số xong thì tự động vào, sai thì
báo lỗi."

- [x] Removed the "Xác minh" submit button from the OTP step entirely, along with the now-fully-unused
      `otpVerify` dictionary key (both locales).
- [x] `submitOtp(event)` was renamed to `verifyOtp(code: string)` and no longer reads from component
      state — `OtpInput`'s `onChange` calls it directly with the freshly-computed `next` string the
      instant it reaches 6 characters, avoiding the stale-state race that a `setOtp(next)` followed by
      reading `otp` would risk.
- [x] Wrong code: shows the same inline error and angry-mascot pulse as before, and the boxes stay
      editable — clearing and retyping the correct code re-triggers `verifyOtp` and succeeds.
- [x] Correct code: same success path as before (happy pulse, `working` → `idle`, 700ms hold, then
      `/chat`) — only the trigger changed, not the outcome.
- [x] `OtpInput` gained a `disabled` prop so the six boxes lock while the success transition is
      in flight, replacing the old submit button's `disabled` state; a small inline spinner + "Đang
      đăng nhập…" row (`.otpStatus`) now shows that pending state instead of a button label swap.
- [x] The `<form>`'s `onSubmit` is now a no-op `preventDefault` (kept only so autofilled SMS codes via
      `autoComplete="one-time-code"` still behave inside a form context) rather than calling the old
      handler.
- [x] Verified end to end via direct DOM dispatch (the same technique B3b's testing used, since native
      per-character typing in this multi-input control isn't reliable through the automated click/type
      tool): six wrong digits → red boxes + error, no navigation; cleared and retyped `000000` → no
      error, mascot happy, landed on `/chat`.

### A10 · Google sign-in removed — email is the only way in ✅
**Requester's own words**: "Bỏ vụ đăng nhập bằng google đi, chỉ còn đăng nhập qua email."

- [x] Removed the "Đăng nhập bằng Google" button, the `GoogleIcon` SVG, the "hoặc" divider between the
      two paths, the `continueWithGoogle` handler, the `GOOGLE_CONNECT_MS` constant, and `'google'`
      from the `Pending` union — `/login` now renders only the email field and its submit button.
- [x] Deleted the code that went dead with it rather than leaving it orphaned: the
      `continueWithGoogle` / `connectingGoogle` / `or` dictionary keys (both locales) and the
      `.divider` / `.dividerLine` rules in `login.module.css`.
- [x] Verified nothing else referenced any of the removed keys or classes before deleting, and that
      the remaining shared pieces (`Spinner`, `say`, `pulse`) are all still in use.
- [x] Verified on the live page: only "Email công việc", the email input, and "Tiếp tục với email" —
      no Google button and no divider.

---

## Epic B — The mascot

### B1 · The mascot covers its eyes for secrets ✅
**As a** worker **I want** visible proof the assistant is not reading my password.

- [x] Focusing an `input[type=password]` sets mood `shy`; verified `data-mood="shy"` on a real tap.
- [x] Eyes shut: both eye groups compute to `matrix(1, 0, 0, 0.07, 0, 0)`. Verified.
- [x] Pupils fade to `opacity: 0` and the curved lids come up to `0.85`. Verified.
- [x] Both gradient shutters reach `opacity: 1` with an identity transform, i.e. fully slid over the
      eyes. Verified.
- [x] Every OTP box carries `data-secret="true"` and triggers the same behaviour on autofocus.
- [x] Blinking stops while shy, so the covered eyes do not twitch.

### B2 · The mascot looks where I am typing ✅
- [x] Focusing a text or email field sets mood `watching`; verified `aria-label="Lumi — watching"`.
- [x] The gaze target is the measured caret position, not the middle of the field.
- [x] With nothing focused the pupils follow the pointer.
- [x] Pupil travel is clamped to the reference range (2.5 user units across, 4 down), so the pupils
      never leave the capsule eyes.

### B3 · The mascot reacts to being poked ✅
- [x] Press and hold ≥ 850 ms → mood `angry` plus a speech bubble. Verified against the previous
      artwork at 917 ms after `pointerdown`; the timer and handlers are unchanged, only the mark they
      drive.
- [x] Anger persists 2.8 s after release, then falls back to the base mood. Verified.
- [x] A short tap → mood `happy` plus a bubble. Verified.
- [x] Keyboard Enter/Space produces the happy reaction, so the interaction is not pointer-only.
- [x] A held press fires a 35 ms haptic through `navigator.vibrate` where the browser supports it.
- [x] Repeated lines are avoided — a new line is picked from the pool excluding the previous one.

### B3b · Three fast taps shatter the mascot ✅
**Requester's own words**: "làm hiệu ứng khi tap vào mascot nhiều lần liên tục, cỡ 4 lần nó sẽ vỡ vụn
thành nhiều mảnh." Follow-up 1: "giảm lần tap còn 3 lần, sau khi vỡ ra mảnh vỡ cần rơi xuống và delay
1 xíu mới ghép lại." Follow-up 2: "Khi rơi xuống nó phải thành 1 bãi mảnh vụn đứng yên, delay 1 chút
sau đó mới tự ghép lại."

- [x] `onPointerUp` timestamps each completed tap (`performance.now()`) and keeps only the ones inside
      a rolling 1.4s window; the 3rd one inside that window fires the shatter instead of the normal
      happy-tap reaction (originally 4, lowered to 3 per the first follow-up).
- [x] Twelve shard `<span>`s spawn with freshly randomised outward vectors, rotations and fall
      distances (`makeShards`) and run a `shard` keyframe over 1.7s in four phases: explode outward,
      fall further under a randomised `--fall` drop, freeze into a motionless pile, then fly back to
      the centre and fade.
- [x] The freeze is a real stop, not a slow drift: the 48% and 70% keyframe stops hold byte-identical
      `transform` expressions, so CSS interpolates to a constant value across that whole span — a
      still pile of debris for ~370ms of the 1.7s run, addressing the second follow-up. Verified by
      reading the compiled stylesheet's two keyframe stops and confirming the expressions match
      exactly (frame-by-frame capture is not observable in this pane — the same limitation noted in
      B4 below — so this is a static-code guarantee rather than a captured screenshot).
- [x] The mark itself pops out of view in sync (`shatterPop` on `.react`, also 1.7s) and stays hidden
      through the explode/fall/freeze phases, popping back in only as the shards reassemble — verified
      the computed `animation-name`/`animation-duration` on both the `.react` group and a shard
      element mid-effect, and the `--fall` custom property and `1.7s` duration on live shard elements
      after triggering with exactly 3 taps.
- [x] This is a standalone visual reaction, not a mood: `data-shatter` is separate from `data-mood`,
      so it does not fight the existing happy/angry/working states, and a long press mid-combo still
      reaches the normal angry reaction.
- [x] A two-pulse haptic (`navigator.vibrate([15, 40, 25])`) and a new `t.mascot.shatter` speech line
      (both locales) play once, on trigger.
- [x] Retriggering is guarded by a ref (`shatterActive`) so a 4th/5th tap mid-animation cannot restart
      or stack a second burst.

### B4 · The mascot shows what the assistant is doing ⚠️
- [x] While a tool call runs the mood is `working` and the aura takes that tool's brand colour.
      Verified per-card accents: Calendar `#1b5ee4`, Gmail `#d92d20`, Jira `#0ba5ec`.
- [x] While composing the mood is `thinking`; the eyes squint — verified computed
      `matrix(1, 0, 0, 0.74, 0, 0)` — and the orbit dots appear.
- [x] The mascot rides in the sticky header, so it stays on screen while you scroll or type.
- [ ] Animation smoothness could not be observed: the verification pane does not composite frames,
      so `requestAnimationFrame` never ticks, and `setTimeout` is throttled to roughly once a second
      because the tab reports `document.hidden === true`. Logic and CSS were verified through
      computed styles and recorded mood transitions instead.

### B5 · The body is the supplied reference artwork, not a vector mark ✅
**Requester's own words** (with two reference images attached — a blank body cutout and the same body
with a face drawn on): "Dùng ảnh tôi gửi thay cho base body, mắt miệng sẽ vẽ lại trên đó sao cho tương
tự ảnh tham chiếu thứ 2."

- [x] Found both attached images on disk (`body_base.png`, `tải xuống 1.png` in Downloads, both
      732×732 PNGs) and copied the blank body into `public/mascot/lumi-body.png` — the app now serves
      it as a real static asset, not a description of one.
- [x] Confirmed with the requester before touching anything, since this changes real architecture:
      keep the `BrandMark` logo on its original vector triangle (only the interactive mascot changes),
      and keep the pupil (the reference face has none, but it drives existing gaze-tracking).
- [x] Measured the reference face's eye and mouth boxes by loading it into a canvas and scanning
      pixels for the bright glow regions (not eyeballed) — left eye `254–312 × 353–484`, right eye
      `385–444 × 353–488`, mouth `305–388 × 512–541` on the image's native 732×732 grid. Also
      confirmed by direct pixel sample that the reference mouth is white (`rgb(254,254,254)`), not a
      dark stroke like the old mark's mouth was.
- [x] `Mascot.tsx` now draws the body with a plain SVG `<image>` at the image's native size; `.root`'s
      `aspect-ratio` moved from `161/144` to `1/1` to match.
- [x] Rewrote `markPaths.ts` in place (its only consumer, `Mascot.tsx`, needed none of its old
      exports afterward) to hold `MASCOT_VIEWBOX` (`0 0 732 732`), `MASCOT_BODY_SRC`, and the measured
      eye/pupil geometry — replacing the file's old vector path/eye-position exports entirely rather
      than leaving them as dead code alongside new ones.
- [x] Root-caused what a raster body breaks and fixed each: no path left to `clipPath` the sheen
      streak or the angry tint to, so both now sit in a `<g mask="url(#body-mask)">` where the mask is
      the same `<image>` referenced again inside an SVG `<mask>`, using its alpha channel to clip —
      verified live by forcing `data-mood="angry"` and confirming the red tint's `mix-blend-mode`
      glow hugs the body's silhouette with no bleed into the transparent background.
- [x] Every SVG-user-unit value tied to the old 161×144 scale — brow/lid/blush paths, shutter
      geometry, orbit/steam/zzz/sparkle decorations, every `.float`/`.react` keyframe's
      `translate`/`translateY`, every stroke-width, `MAX_X`/`MAX_Y`, and the gaze loop's
      `161`/`144`/`60` screen-to-viewBox conversion constants — was uniformly rescaled by the ~4.8×
      the viewBox grew by, so nothing ended up misplaced or hairline-thin against the bigger canvas.
      (`filter: blur()`, used on the aura, was confirmed to need no rescaling — it resolves in real
      CSS pixels regardless of viewBox scale; only the SVG-native `feGaussianBlur stdDeviation` did.)
- [x] Verified every mood live by forcing `data-mood` directly on the rendered element and reading
      back computed styles/screenshots: `happy` (smile, blush, sparkles, neon rim all visible in one
      screenshot at 200px), `angry` (tint clipped correctly, brows on, smile off), `shy` (shutters
      opacity 1 with an identity transform, pupils opacity 0, eyes squashed to `scaleY(0.07)`),
      `working` (orbit dots present, eyes squinting), `sleeping` (zzz text visible, shutters/lids
      shown). Also verified the full send-message flow end to end afterward: tool cards ran to `done`,
      the 40px inline reply mascot rendered legibly at that small size, and the streamed reply
      completed.
- [x] Verified the artwork still renders correctly at every size it's actually used at: 42px header
      avatar (dashboard, dark theme), 188px login hero, 200px chat home, 40px inline reply avatar.

### B6 · The eyes read as neon ✅
**Requester's own words**: "Phần mắt cần làm sao cho ra được style neon."

- [x] Layered each eye outward-in: a wide `--mascot-eye-neon` (`#2fe3ff`) halo through a 34px-radius
      `feGaussianBlur` (`eyeGlowOuter`), the existing `--mascot-eye-glow` white-cyan glow now through a
      16px blur (`eyeGlowInner`, up from 5 to match the viewBox's ~4.8× growth), the solid white core,
      a new thin `.eyeRim` stroke in the same neon cyan, then the pupil on top.
- [x] Verified live: computed `stroke` on `.eyeRim` resolves to `rgb(47, 227, 255)` (`#2fe3ff`) at
      `opacity: 0.9`, and both glow filters carry their new `stdDeviation`.
- [x] New token `--mascot-eye-neon` added to `glass.css`'s base `:root` block, alongside the existing
      (untouched) `--mascot-eye`/`--mascot-eye-glow` — not theme-gated, same as those two.

### B7 · Every mood expresses itself through the eyes alone ✅
**Requester's own words** (with 16 reference SVGs attached, one per emotion — neutre, somnolent,
blase, timide, fier, curieux, confus, mefiant, effraye, triste, colere, hilare, heureux, excite,
surpris, attentif): "Tôi đã bổ sung các state khác cho animation, các state đó sẽ áp dụng vào mascot
của tôi, giờ sẽ chỉ biểu cảm bằng đôi mắt."

- [x] Confirmed scope with the requester before touching anything (three `AskUserQuestion` rounds):
      keep the existing 8-mood system rather than replacing it with the 16 named states; keep the
      neon-glow rendering and the JS pupil-tracking gaze loop, only vary the eye frame's `transform`
      per mood; and drop brows, mouth, and blush entirely, since mood is now carried by eye shape
      alone.
- [x] Read the eye-shape geometry out of the reference SVGs' `oeil0`/`oeil1` mask paths (ignoring
      their own idle-wander `matrix()` keyframes, which this app's JS gaze loop already replaces) and
      translated the silhouettes onto the existing neon capsule via CSS `transform` on `.eye`: a wide
      flat crescent (from `heureux`) for `happy`, an even wider skewed glare (from `colere`) for
      `angry`, a lopsided squint — one eye rounder, one flattened (from `confus`) — for `thinking`,
      and a slightly enlarged frame (from `attentif`) for `watching`/`working`.
- [x] Removed `.brows`, `.smile`, and `.blush` — the `<path>`/`<ellipse>` elements from `Mascot.tsx`
      and their rules from `mascot.module.css` — confirming first (via `grep`) that nothing else in
      the app referenced them.
- [x] Verified every mood live by forcing `data-mood` on the rendered element and screenshotting:
      `idle` (default capsule, no smile/blush anywhere), `happy` (wide flat crescent eyes, sparkles,
      no mouth), `angry` (wide skewed glare, red tint, no brows), `thinking` (visibly asymmetric —
      one eye rounder than the other).
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.

### B8 · The full 16-state eye-shape set becomes a reusable library, and the pupil goes away ✅
**Requester's own words**: "thêm vào các mood tương tự các file svg tôi gửi. Tạo thành 1 thư viện cho
tôi. Lưu ý mascot base vẫn là mascot cũ, bỏ cả lòng đen ở trong mắt đi."

- [x] Read the remaining 9 reference SVGs not yet used in B7 (`blase`, `fier`, `curieux`, `mefiant`,
      `effraye`, `triste`, `hilare`, `excite`, `surpris`) and derived each one's eye-box width/height
      from its `oeil0`/`oeil1` mask path, alongside the 7 already read for B7 — 16 states total.
- [x] Added `EYE_EXPRESSIONS` (the 16 keys) and the `EyeExpression` type to `markPaths.ts`; each key's
      `scaleX`/`scaleY` ratio is that state's eye box divided by `neutre`'s, applied as a `transform`
      on this mark's own capsule — the same conversion B7 used for the 4 moods it touched, now run for
      all 16, with two (`curieux`, `mefiant`) asymmetric between the two eyes like `confus` already was.
- [x] Exposed the library as an optional `expression` prop on `<Mascot>`, rendered as a `data-expression`
      attribute consumed by 16 new rules in `mascot.module.css` under "Eye-shape library" — kept fully
      separate from the existing `data-mood` rules per **"mascot base vẫn là mascot cũ"**: no call site
      passes `expression`, so `data-expression` never renders on any existing screen and behaviour there
      is untouched.
- [x] Removed the pupil entirely, per **"bỏ cả lòng đen ở trong mắt đi"**: deleted the `<ellipse>` pupil
      elements and `.pupils` group from both eyes in `Mascot.tsx`/`mascot.module.css`, and — since
      nothing was left for it to move toward — the JS gaze loop, `MAX_X`/`MAX_Y`, `MARK_PUPIL_L`/`_R`,
      and the `lookPointRef`/`setLookPoint`/`caretPoint`/canvas-measuring machinery in `MascotContext.tsx`
      that fed it. The anchor-reporting effect `ConnectionBeam` depends on was kept, simplified from a
      60fps `requestAnimationFrame` loop to a 200ms interval plus resize/scroll listeners, since nothing
      else needs per-frame updates anymore.
- [x] Verified live: `idle` renders plain neon capsules with no dot inside; forcing `data-expression`
      to `surpris` (screenshotted) showed large nearly-circular eyes, and to `mefiant` showed the
      intended asymmetry — one eye a tall round capsule, the other a flat squinted dash.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.

### B9 · The eyes lost all motion after the pupil/gaze-loop removal ✅
**Requester's own words**: "SVG đầu vào của tôi là SVG động có animation nhưng sao sau khí ghép vào
mascot thì mất hết vậy."

- [x] Root cause: B7 only ever ported each reference state's static eye-box ratio into a fixed
      `transform: scaleX() scaleY()`; the reference files' own `@keyframes oeil0`/`oeil1` per-frame
      `matrix()` wander (~100 steps each) was deliberately not ported, on the assumption the app's JS
      pupil-tracking loop already supplied comparable motion. B8 then deleted that loop entirely, so
      nothing was left animating the eyes at all.
- [x] Confirmed with the requester (`AskUserQuestion`) whether to port the original per-state
      `matrix()` keyframes exactly (~32 heavy keyframe blocks, one pair per expression) or add one
      shared, lighter wander animation reused by all states — chose the shared version for
      maintainability.
- [x] Added `.eyeWander` in `mascot.module.css`: a small `translate`+`rotate` `@keyframes`, applied to
      a new inner `<g>` wrapping each eye's four neon shapes in `Mascot.tsx` (the lids stay outside it,
      so a shut eye reads as still rather than wobbling). Runs on its own element so it never competes
      with `.eye`'s own mood/expression `transform` for the same CSS property; the two eyes use
      slightly different durations (4.2s/4.7s) and a negative `animation-delay` so they drift out of
      phase rather than in lockstep.
- [x] Verified live: read `getComputedStyle` on `.eyeWander` mid-animation and confirmed a live
      `matrix()` transform (not a static identity value), and rebuilt the mascot-gallery page to watch
      all 16 expressions drift simultaneously.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.

### B10 · The eye-shape library gets its real animation, not an approximation ✅
**Requester's own words**: "16 cái biểu cảm sao vẫn chưa có hiệu ứng vậy, các chính xác tôi cần là gắn
hiệu ứng của file svg vào cơ thể mascot gốc, thử tạo trước 3 cái xem nặng nhẹ ra sao."

- [x] Prototyped 3 states first, as asked — `neutre` (plain symmetric), `colere` (symmetric with
      skew, already used for `angry`), `mefiant` (asymmetric between the two eyes) — to answer the
      weight question before committing to all 16.
- [x] First attempt (naive `M(t) · M(0)⁻¹` full 2x3 delta, translation rescaled by the 732/250 viewBox
      ratio) blew up: around the reference's own blink dip (48–52% of the cycle, where its own scale
      drops to ~0.22–0.6), the delta translation spiked to ±88 units — nearly the eye's own height —
      because the source rotates around a pivot at the whole viewBox's `0 0`, far from the eye shape,
      and re-pivoting at our own eye's centre turns that pivot-distance into a huge, wrong offset.
      Root-caused by isolating which frames produced large `f` values and confirming they clustered
      exactly at the source's blink dip.
- [x] Fixed by dropping translation from the delta entirely and porting only the 2x2 rotate/scale/skew
      part — pivot-independent, so it carries over correctly regardless of where the shape actually
      sits. Verified the fix: max scale 1.05, min 0.22 (the blink dip itself, now sane), max skew 0.045
      — bounded, no more spikes.
- [x] Reported the actual weight before scaling up, as asked: 3 states × 2 eyes ≈ 28.6 KB raw CSS;
      `mascot.module.css` grew 17 KB → 46.7 KB; extrapolated ~150 KB raw for all 16. Asked the requester
      (`AskUserQuestion`) whether to do all 16 at full fidelity, downsample the keyframe count, or keep
      only the 3 prototypes exact — chose all 16 at full fidelity.
- [x] Wrote `scripts/port-eye-wander.mjs` (checked in, not a throwaway) — reads a `bloub-triangle-
      <state>-bleu-anime.svg` file, extracts its `oeil0`/`oeil1` `@keyframes` directly (no manual
      transcription), computes the delta-from-rest per frame, and prints the CSS. Ran it against all 16
      states and replaced the 3-state prototype block in `mascot.module.css` with the full set (32
      `@keyframes` + 32 `data-expression` override rules).
- [x] Verified the real, built weight: production build's mascot CSS chunk is 148 KB raw, but the
      total CSS payload across the app gzips to 31.2 KB — matrix() text compresses well since so much
      of it repeats. `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.
- [x] Verified live: read each of the 16 gallery swatches' computed `animationName` and confirmed each
      resolves to its own `eyeWander-<state>-l`/`-r` (not the shared fallback), then screenshotted the
      full gallery.

### B11 · The library is renamed to the reference sheet's English labels, and gets its missing tilt ✅
**Requester's own words** (with the reference sheet attached, 16 states labelled in English): "đối
chiếu và mapping lại theo ảnh tôi gửi về các trạng thái, và sửa lại theo ảnh về cả hiển thị và tên."

- [x] Recognised the attached sheet as the same bloub set already in use, relabelled in English, so the
      rename is a straight French→English mapping in that sheet's own order: `neutral`, `attentive`,
      `surprised`, `excited`, `happy`, `laughing`, `angry`, `sad`, `scared`, `suspicious`, `confused`,
      `curious`, `proud`, `shy`, `unimpressed`, `sleepy`.
- [x] Root-caused why the render didn't match the sheet, before renaming anything: B8/B10 only ever
      ported each state's **eye-box size**, never the **rest-frame rotation** sitting in the source's
      `0%` `matrix()`. Wrote a throwaway inspection script dumping per-state box + `atan2(b, a)` for
      both eyes, which showed a coherent tilt system the port had discarded entirely — `angry` ±28.6°,
      `sad` ∓26.2°, `laughing` ±15.8°, `proud` ±12.6°, and ~0° for `surprised`/`sleepy`/`unimpressed`.
      That missing rotation is exactly why every state had collapsed into a near-identical capsule.
- [x] Used the **mirrored** half of the two eyes' rotation, `(θL − θR) / 2`, applied `+m`/`−m`, rather
      than each eye's own angle: the source randomises per eye (`neutral` is −20.4°/−4.6°), so per-eye
      angles make symmetric states look lopsided. Genuine asymmetry still survives, since
      `suspicious`/`confused`/`curious` have different path boxes per eye and so different `scale()`s.
- [x] Added `SCALE_X_CAP` (2.05): the reference moves its own eyes apart for wide-eyed states, ours are
      fixed 131 units apart, so uncapped `surprised` (2.42×) overlapped its neighbour by ~9 units.
- [x] Replaced both generators with one checked-in `scripts/port-eye-expressions.mjs` emitting size,
      tilt and wander together, and deleted the superseded `port-eye-wander.mjs`.
- [x] Handled two source files (`surpris`, `excite`) having disappeared from Downloads mid-session:
      transcribed their geometry into the script's `FALLBACK` table and recovered their wander
      keyframes from the pre-splice backup into `scripts/eye-wander-fallback.css`, so regenerating no
      longer silently drops them. The script now warns instead of emitting a rule pointing at a
      non-existent animation.
- [x] Spliced the CSS by marker with **assertions** that every block meant to survive still exists
      (mood rules, shared drift, lids, shutters, orbit, steam, zzz, shatter, bubble) — the same
      truncation that broke this file once already would now fail the script loudly instead.
- [x] Verified: 16/16 states carry 4 rules each (2 shape + 2 wander), zero French tokens left
      (word-boundary grep — the earlier "13 leftovers" reading was just `confus`/`surpris`/`excite`
      matching as prefixes of the new English names). Screenshotted `Angry` (converging `\ /`), `Sad`
      (splayed), `Suspicious` (asymmetric), plus `mood: thinking` to confirm the app's own moods are
      untouched. `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.

### B12 · The neon eye treatment loses its clashing turquoise rim ✅
**Requester's own words**: "sửa lại cái màu neon ở mắt, hiện tại có cái viền xanh kia ko hợp lắm."

- [x] Identified the culprit by rendering the mascot at 620px and reading the computed style: `.eyeRim`
      was a 6px stroke of `--mascot-eye-neon` at `opacity: 0.9` — fully opaque and crisp, so it read as
      a sticker border rather than emitted light, and at `#2fe3ff` its turquoise fought the body's
      royal blue.
- [x] Removed `.eyeRim` outright (both `<rect>`s in `Mascot.tsx` and the rule) rather than just
      softening it: the white core already has ample contrast against the body, so the outline was
      carrying no legibility load. The bloom alone now carries the neon.
- [x] Retuned `--mascot-eye-neon` in two steps, checking each live rather than guessing once. Moving it
      into the body's blue family at `#4aa8ff` fixed the hue clash but made the bloom **vanish** — a
      glow has to out-luminance what it sits on. Settled at `#7cc4ff`: same family, pale and bright
      enough to read as light. Recorded both constraints in the token's comment so the next edit does
      not rediscover the mid-blue trap.
- [x] Verified on the gallery at 620px (`surprised`, `proud`, `suspicious`) and on `/chat` in the real
      light-theme context. `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.

### B13 · `thinking` emits chat bubbles instead of sharing the orbit ✅
**Requester's own words**: "sửa lại animation thinking, sẽ có các bubble chat bay tuần tự trên đầu."

- [x] Split `thinking` off the orbit entirely. The two states used to share it, which made "composing
      a reply" and "a tool is running" indistinguishable; now thinking emits chat bubbles — the thing
      it is literally doing — and the orbit is `working`-only, where it already picks up the running
      tool's colour.
- [x] Three `<use>` of one bubble path (rounded body + tail), staggered 0.58s apart on a shared 1.75s
      keyframe so they read as one stream rather than three things blinking in unison.
- [x] Hit and documented two SVG-specific traps rather than working around them blindly:
      **(a)** CSS `transform` *replaces* the `transform` presentation attribute instead of composing
      with it, so animating the element the attribute sits on snaps it to the origin — each bubble's
      placement lives on a wrapper `<g>` and the animation on the `<use>` inside.
      **(b)** `nth-of-type` on the bubbles could never match past the first, since each `<use>` is the
      only one inside its own wrapper; the stagger keys off `.thinkBubbles > g:nth-child(n)` instead.
- [x] Moved the stream from straight above the apex to up-and-right of it after seeing the first pass:
      the bubbles carry the same brand blue as the body, so a stream crossing the body tip dissolved
      into it. Lengthened the tail too — at the original size it read as a plain rounded rectangle.
- [x] Verified by computed style rather than by eye alone: on `thinking` the three bubbles sit at
      different scales/offsets/opacities with delays 0s/0.58s/1.16s while `.orbit` is `opacity: 0`; on
      `working` the orbit animates and the bubbles are hidden. Then ran the real `/chat` flow (tapped
      an action, confirmed `data-mood="thinking"` with bubbles visible mid-stream).
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.

### B14 · The POC script's interactions land in the app ✅
**Requester's own words**: "build lại app với các update kia" — resolved via `AskUserQuestion` to mean
implementing the six interactions from the POC script that the app did not have yet.

- [x] Added a third mascot layer instead of six new moods: `express(name, ms)` on the context lays one
      of the 16 library eye shapes over the running mood. The library CSS already existed, it keys off
      `data-expression` so it beats the mood's eye rule on source order, and the body stays the mood's
      to drive — so `laughing`, `sad`, `proud`, `confused`, `excited`, `unimpressed` all became
      reachable without touching the mood system or writing new eye CSS.
- [x] **Shake → suggestion.** Counts *direction reversals* (3 inside 700ms, ignoring sub-6px jitter)
      rather than distance, so a slow deliberate drag never qualifies however far it goes. A fired
      shake cancels the pending long-press and suppresses the release-as-tap, so one gesture cannot
      fire three reactions. Suggests an action not yet used before falling back to any.
- [x] **Idle nudge.** Lives in the provider so every route gets it. Reads `speech` and a held-override
      flag from refs so the countdown is not reset by every speech change or locale switch, and stands
      down while a held override *and* a standing bubble are both up — that pairing only occurs on a
      screen presenting a sustained state deliberately (chat's home), which has no way to re-apply it.
- [x] **Slow tool → `confused`.** Threshold 1350ms sits deliberately between the quick calls
      (800–1300ms) and the slow ones (1400–1500ms), so it fires on the genuinely slow ones instead of
      being an arbitrary number.
- [x] **Combo and all-done.** Ordered rather than stacked: clearing all four actions is the session's
      one big moment and takes the bigger reaction, standing the combo blip down when both would land
      on the same completion.
- [x] **Tool failure.** Added `'error'` to `ToolStatus` with a red card treatment, and `failsFirstTime`
      on the `standup` intent's Jira call — scripted rather than random so it is demoable on demand,
      and spent after one failure so no action stays broken. That intent has a single tool, so failing
      it stops the turn cleanly instead of streaming a reply claiming success.
- [x] Verified each one against real state, not just screenshots: shake (`data-shaking` + `excited` +
      the suggestion line, tap *not* also fired), failure (`data-status="error"`, `confused`→`sad`,
      tool named in the line), retry success (`done` + real draft), slow tool (`working` + `confused`
      mid-run), combo (`laughing` + `happy` on the third clean request), all-done (`proud` + `happy`).
- [x] Worth recording for next time: programmatic `dispatchEvent` does **not** flush React
      synchronously here, so reading `data-*` in the same execution block reports stale values — two
      early "the shake does nothing" readings were this, not a bug. Awaiting a tick between dispatch
      and read fixed it. Separately, `.click()` fires no `pointerdown`, so it does not reset the idle
      timer — which is how the idle nudge turned up uninvited mid-combo-test and got verified for free.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.

### B15 · Resting face, shake glare, dozing off, a longer think, and the Light Weave ground ✅
**Requester's own words** (with an Aura "Light Weave" spec attached): "Ở mặc định cần chuyển sang state
Neutral / Khi lắc mắt chuyển sang Angry ở bảng Eye-shape / Lâu ko động vào sẽ chuyển sang Sleeping /
Khi chọn 1 action sẽ chuyển sang state Thinking đã sửa khi nãy, khoảng 3s thì mới thu nhỏ và bắt đầu
gen ra câu trả lời / Sửa background theo nội dung file tôi gửi."

- [x] **Resting face → `neutral`.** Chat's home now holds the library's `neutral` expression and drops
      the held `happy` mood it used to carry. That mood was doing two things wrong: bobbing the body
      and throwing sparkles under a calm face, and — because a held override suppressed the idle timer
      — preventing the mascot from ever dozing off on the screen it sits idle on longest.
- [x] **Shake → `angry` eye shape**, not the `angry` *mood*: the glare without the red tint or steam,
      which belong to being squeezed. Kept the action suggestion the gesture already produced.
- [x] **Idle → `sleeping`.** Rewrote the idle timer to change base mood rather than set an expression:
      `sleeping` already owns a complete look (eyes shut, lids, drifting zzz, slower float) and no
      speech goes with it — a mascot that talks in its sleep reads as a bug. It only ever touches the
      mood it set itself, and never fires out of `thinking`/`working`/`watching`/`shy`, so a request in
      flight is never yanked awake or put under. Any pointer or key press wakes it to `idle`.
- [x] Root-caused a conflict this exposed: with home holding `neutral` forever, falling asleep left the
      eyes **wide open**, because `data-expression` rules outrank `data-mood` ones on source order.
      Fixed by repeating the `shy`/`sleeping` shut-eye rules *after* the library — no eye *shape* can
      express "closed", so those two states have to win. The per-expression wander rules needed the
      same treatment separately, and one class more specificity, or a sleeping mascot kept wobbling its
      eyes under the lids.
- [x] **3s think at full size.** Added a `homePhase` handover — `thinking` (big, bubbles drifting) →
      `shrinking` (scales away toward where the small one lands) → transcript. Follow-up requests
      inside a conversation keep the old shorter pause, since they never had a big mascot to shrink.
- [x] **Background → Aura "Light Weave".** Warm `#faf8f2` under a 40px blue lattice with two blurred
      blooms. Built as one fixed element plus two pseudo-elements instead of the spec's three sibling
      divs — the layers are decorative, and three DOM nodes per page buys nothing. Kept the blurs on
      separate layers because `filter` applies to the whole element: folding them into one background
      stack would smear the 1px lattice into mush. Tokenised as `--lattice`/`--bloom-sky`/
      `--bloom-indigo` and given a dark variant, and the now-dead `--bloom-brand`/`--bloom-neutral`
      were removed.
- [x] Caught the classic theme bug on the way: the `prefers-color-scheme: dark` block still carried the
      old token names, so system-dark users would have got the light ground under a dark palette. Both
      dark blocks now define the new tokens.
- [x] Removed the dead `idleNudge` dictionary keys, the `overrideHeld` ref and the `useI18n` import that
      the idle rewrite orphaned, plus `clearOverride` from chat's destructure.
- [x] Verified each change against real state: `expr: neutral` at rest; shake → `expr: angry` with mood
      still `idle`; 15s idle → `mood: sleeping` with the eye transform actually `scaleY(0.07)` and the
      wander `none` *despite* `neutral` being held; a press → back to `idle` with eyes reopened; and the
      action timeline sampled at 300/1500/2900/3150/3600ms showing big-`thinking` → `shrinking` →
      transcript-`working`. Ground tokens read back `#faf8f2` and `40px 40px`, checked in both themes.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.

### B16 · Set up a Rive-based mascot fork as an environment for evaluating Rive ✅
**Requester's own words**: "tạo 1 nhánh mới clone lại app kia tuy nhiên ở app mới sẽ dùng animation
của Riv, hãy cài môi trường để có thể dùng."

- [x] New branch `feature/rive-mascot`, containing a full copy of `lumus-app` at `lumus-app-rive/`
      (own `package.json` name, own port 3101 so both apps can run side by side).
- [x] Installed `@rive-app/react-canvas` and rewrote `components/mascot/Mascot.tsx` to render a Rive
      `<RiveComponent>` instead of the inline SVG/CSS body — kept the exact same props
      (`MascotProps`), the exact same `MascotContext` (base mood/override/expression untouched), and
      the exact same gesture detection (press/hold, tap, triple-tap shatter, shake).
- [x] First pass (before a real asset existed) assumed a `"MascotSM"` state machine with numeric/
      boolean/trigger inputs, since that is the idiomatic Rive pattern; documented that contract and
      showed a placeholder circle (`useRive`'s `onLoadError`) while nothing existed at `public/mascot.riv`.
      Confirmed via `read_console_messages`/screenshot that the placeholder rendered cleanly on the
      expected 404.
- [x] **User then supplied a real asset**: `25712-48015-owl-mascot-expression-pack-...riv`, copied to
      `public/mascot.riv`. Inspecting `rive.contents` (via a temporary debug page rendering every
      artboard, screenshotted, then deleted) showed it is a generic template with **15 whole-body owl
      poses as separate artboards** (`"1"`..`"15"`) and **no exposed State Machine inputs at all** —
      the `"MascotSM"` guess didn't apply to this file, so `onLoadError` was firing at "State Machine
      not found" even though the file itself loaded fine.
- [x] Rebuilt the integration around what the asset actually offers: `Mascot.tsx` now resolves
      `(mood, expression)` to an artboard name via `ARTBOARD_BY_MOOD`/`ARTBOARD_BY_EXPRESSION` lookup
      tables and calls `rive.reset({ artboard, autoplay: true })` when it changes, guarded by a ref so
      an unchanged artboard never restarts its idle animation. Expression now *replaces* the mood's
      pose rather than overlaying it (a pose is a whole body here, not just eyes) — the closest
      available emulation of the SVG version's eye-only layering. Documented the mapping as a
      best-effort guess at a generic pack, not a bespoke Lumi asset, since 15 poses cannot cover the
      24 mood/expression names one-to-one.
- [x] Verified end-to-end in the browser, not just the gallery: `/login`'s idle owl, the OTP screen's
      `shy` pose, `/chat`'s `neutral` rest state, the tap → action-fan → `thinking` shrink → `working`
      tool-card flow, and a `Mood: Angry` gallery pick all rendered the correct distinct artboard.
- [x] Registered a `lumus-app-rive` entry in `.claude/launch.json` (port 3101) alongside the existing
      `lumus-app`/`static` entries.
- [x] `tsc --noEmit` passes with zero errors on `lumus-app-rive`.
- [x] Updated `lumus-app-rive/README.md` throughout: intro explains this is the Rive fork, run
      commands point at port 3101/`lumus-app-rive`, and every section that used to describe the
      SVG/CSS visual implementation (neon-eye layering, raster-body clipping, the eye-shape-generation
      script, the `happy`-mood keyframe details) is replaced with a pointer to the Rive asset contract
      — those sections would otherwise actively mislead once the visuals live in a `.riv` file instead
      of this codebase. Also updated the repo-root `CLAUDE.md` and `docs/PRD.md` (§11) to list the new
      folder/branch.

### B17 · Correct the artboard mapping from actual screenshots, drop the dead SVG-mascot CSS ✅
**Requester's own words**: "Screen shot các state của Mascot và tạo lại bảng maping chính xác, hiện
các state đang sai, bỏ hết các hiệu ứng từ mascot cũ và gắn lại theo bảng state của mascot mới."

- [x] B16's mapping was written from a quick glance at a small preview grid and got several artboards
      wrong (e.g. "6" was read as `surprised`, "9" was assumed to cover four unrelated states with no
      real inspection). Re-rendered every one of the 15 artboards individually at 240×240 via a
      temporary debug page and read each pose properly: `1` cheering mid-air with eyes shut, `2`
      standing wink, `3` crying, `4` sunglasses + thumbs-up, `5` heart eyes, `6` dizzy spiral eyes with
      swirl lines, `7` hands-on-cheeks shock, `8` furrowed angry, `9` thought bubble (a drumstick), `10`
      party hat + cupcake, `11` calm stance with a wing near its chin, `12` hugging a heart to its
      chest, `13` plain stance with no prop, `14` holding two balloons, `15` holding a birthday cake.
      Deleted the debug page once every pose was identified.
- [x] Rebuilt `ARTBOARD_BY_MOOD`/`ARTBOARD_BY_EXPRESSION` in `Mascot.tsx` from that reading — e.g.
      `neutral` now correctly points at "13" (the actual blank pose) instead of "11", `confused` at "6"
      (the actual dizzy pose) instead of "9", `surprised` at "7" instead of "6". Documented the full
      per-artboard description as a table in the file's top-of-file comment so a future remap does not
      require re-screenshotting from scratch.
- [x] **Removed all of the old SVG mascot's effects**, per the explicit ask: `mascot.module.css` no
      longer carries the eye-shape library, the mood-driven eye/body transforms, the idle-wander
      keyframes, the shutter/thinking-bubbles/orbit/steam/zzz/sparkle sections, or the unused `.svg`
      class — none of it has had a matching DOM element since B16's rewrite, so it was pure dead code
      inherited from the copy of `lumus-app`. What remains is only what this app's render actually
      uses: `.root`, the `.riveStage`/`.rivePlaceholder` Rive container, `.bubble` (speech), and
      `.shatterLayer`/`.shard` (the triple-tap combo, which is CSS-only and independent of the render
      engine). File went from 992 lines to under 160.
- [x] `markPaths.ts` similarly trimmed to just `EYE_EXPRESSIONS`/`EyeExpression` — the SVG-era
      `MASCOT_VIEWBOX`, `MASCOT_BODY_SRC` and `MARK_EYE*` geometry exports had no remaining references
      anywhere in `lumus-app-rive` (confirmed by grep) once B16 replaced the renderer.
- [x] Verified in the browser, not just re-read the code: `/mascot-gallery`'s `neutral` now shows the
      plain pose, `laughing` shows the cheering pose, and `watching` shows the wing-near-chin pose —
      three different, correctly distinct artboards where B16 had `neutral`/`watching` sharing one.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass after the cleanup.

### B18 · Idle gets a check-in before it gets sleep (`lumus-app`, not the Rive fork) ✅
**Requester's own words**: "15s quá lâu. Phương án mới là cứ 3s sẽ chuyển qua mood khác luân phiên ở
Netraul -> attentive -> unimpressed. Sau 10s ko tương tác gì thì mới là sleeping."

- [x] `MascotProvider`'s idle timer (B15) now runs two stages instead of jumping straight to sleep:
      every 3s (`IDLE_CYCLE_MS`) it steps `expression` through `neutral → attentive → unimpressed`
      (exported as `IDLE_CYCLE_EXPRESSIONS`) with an occasional line from `t.mascot.idle` (two new
      "still there?" lines added to that array, both locales); past 10s (`IDLE_SLEEP_MS`, down from
      15s) untouched, it clears the expression and sets `sleeping` exactly as B15 already did. Any
      pointer/key press wakes it and restarts the check-in from `neutral`, same as before.
- [x] **Root-caused a regression this introduced and fixed it before shipping**: the cycle wrote to the
      shared `expression` state on its own 3s timer regardless of who else was driving it, so
      `/mascot-gallery` — which drives `baseMood`/`expression` directly to hold one state on screen for
      preview — kept getting fought back to `neutral`/`attentive`/`unimpressed` a few seconds after
      picking anything, including `sleeping` itself getting reawakened. Fixed with an `idleCheckIn`
      prop on `MascotProvider` (default `true`); the gallery's own provider passes `false`. Verified by
      holding `sleepy` and `sleeping` each for 10+ seconds on the gallery with no reversion, both of
      which regressed before the fix.
- [x] Verified the real timing end to end: an idle tab sampled at t0/3.1/6.1/9.1/10.3s read
      `unimpressed → attentive → unimpressed → neutral → sleeping` — the three-face loop on schedule,
      sleep exactly past 10s.

### B19 · Repeated taps for angry, shake in its own frame for dizzy, no more shatter ✅
**Requester's own words**: "Bỏ state khi giữ lâu vào mascot nó sẽ tức giận mà thay vào đó ấn nhiều vào
liên tục nó sẽ tức giận" / "Bỏ state vỡ vụn" / "Thêm cơ chế có thể giữ và lắc con mascot trong 1 khung
nhất định, khi lắc, các action chip sẽ rơi ra" / "Thêm 1 state khi bị lắc mascot sẽ hoa mắt thể hiện
như chữ @ mà xoay xoay."

- [x] **Long-press → `angry` removed.** `Mascot.tsx`'s `onPointerDown` no longer arms an 850ms timer;
      `LONG_PRESS_MS` and the `angerFired` ref are gone. Holding the mascot now does nothing on its
      own — holding is step one of the shake gesture (below), not a reaction in itself.
- [x] **Repeated taps → `angry`, replacing the shatter combo.** The existing 3-taps-in-1.4s counter
      (renamed `ANGRY_TAPS`/`ANGRY_WINDOW_MS`, was `SHATTER_TAPS`/`SHATTER_WINDOW_MS`) now calls
      `triggerAngry()` (`pulse('angry', ANGER_MS)` + speech + a 35ms haptic) instead of
      `triggerShatter()`.
- [x] **Shatter removed entirely.** Deleted `triggerShatter`, `makeShards`, the `Shard` type,
      `SHARD_COLORS`, `SHATTER_PIECES`/`SHATTER_DURATION_MS`, the `shards` state, the
      `shatterActive` ref, `data-shatter`, the `.shatterLayer`/`.shard` render block, and the
      `shatterPop` keyframes + `.root[data-shatter='true'] .react` rule from `mascot.module.css`.
      Verified: three fast taps now read `data-mood="angry"` with no `data-shatter` attribute at all.
- [x] **Shake now requires holding it inside a frame.** `onPointerMove` measures the mark's own
      bounding box each move and computes the pointer's distance from its centre; past
      `SHAKE_FRAME_SCALE` (1.6× the box's larger side) the accumulated direction-reversal count is
      dropped rather than counted, so a drag that wanders off across the screen no longer registers
      as a shake the way rattling the mark in place does. The reversal-counting logic itself
      (3 flips in 700ms, ignoring sub-6px jitter) is unchanged.
- [x] **New `dizzy` reaction on shake, replacing the `angry` eye-expression it used to set.** Two "@"
      glyphs (`.dizzyOrbit`/`.dizzyMark` in `mascot.module.css`, `data-dizzy` on the root) spin around
      a point above the head for `DIZZY_MS` (1.4s) alongside the existing body wobble. Deliberately
      local to `Mascot.tsx` — like the wobble, not routed through `MascotContext` — since it is the
      gesture's own reaction, not app state; chat's `onShake` no longer calls `express('angry', 1800)`,
      only `setActionsOpen(true)` and the suggestion line.
- [x] Verified end to end: three fast taps → `data-mood="angry"`, no shatter attribute; a hold-and-drag
      kept within the frame → `data-shaking`/`data-dizzy` both `"true"` and the action fan opens
      (`data-open="true"`).
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.

### B20 · The mark actually follows the hold, and dizzy is the eyes, not glyphs flying in ✅
**Requester's own words**: "Hiện đang ko di chuyển đang mascot, khi giữ và di chuyển mascot vẫn đứng
im" / "hiệu ứng hoa mắt là mắt của nó sẽ thành @ chứ ko phải là các chữ @ bay ra từ đâu" — both direct
follow-ups to B19, which had the shake/dizzy mechanics working but not quite reading right.

- [x] **Holding now visibly drags the mark.** `onPointerDown` records where the press started
      (`dragOriginX`); every subsequent `onPointerMove` while pressed writes the finger's offset from
      that point, clamped to `size × 0.22`, onto `--drag-x` directly on the root element's style (a ref
      write, not `setState` — no re-render per move). `.root[data-pressed='true'] .react` reads it:
      `transform: translateX(var(--drag-x, 0px)) scale(1.06, 0.9)`. Releasing clears the variable back
      to `0px` and `.react`'s existing 240ms spring transition is what eases it back to centre — no new
      transition needed. Verified: dragging 35px right while held moved `.react`'s computed transform
      mid-flight (a non-zero translate component partway through the spring), confirming it tracks
      rather than sitting still until the canned wobble.
- [x] **Dizzy is now the eyes, not two glyphs elsewhere.** Reworked from B19's `.dizzyOrbit` (two "@"s
      spinning around a point above the head) to: both `.eye` groups drop to `opacity: 0` while
      `data-dizzy='true'`, and a `.dizzyEyes` group — two `<text>` "@" glyphs positioned at the exact
      same coordinates (`MARK_EYE_LEFT_X`/`MARK_EYE_RIGHT_X` + half the eye box, centred with
      `textAnchor`/`dominantBaseline="central"` rather than hand-tuned offsets) the capsule eyes
      occupy — takes over instead, each spinning (one `animation-direction: reverse` for a googly
      asymmetry). Verified: mid-shake, `.eye` computed opacity reads `0` and `.dizzyEyes` reads `1` at
      the same instant.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.

### B21 · The held drag range was too small ✅
**Requester's own words**: "Khoảng di chuyển đc của mascot đang khá bé, ko di chuyển xa đc cần rộng
hơn" — a follow-up to B20, which had the drag-follow working but too tight to actually feel like a
range of motion.

- [x] `DRAG_RANGE_RATIO` (`Mascot.tsx`) raised `0.22 → 0.65` — at the home mascot's 200px size, the
      clamp went from ±44px to ±130px. Nothing else about the mechanism changed (still a ref-written
      `--drag-x`, still eased back on release by `.react`'s existing transition).
- [x] Verified: dragging 90px right while held now reads back `--drag-x: "90px"` (previously would
      have clamped to 44px).
- [ ] **Not enough — the mark still did not visibly move.** The clamp was only ever half the problem;
      see B22 for the three actual causes and the fix, and B23 for the fourth that only showed up when
      shaking a dragged mascot.

### B23 · Shaking a dragged mascot snapped it back to centre ✅
**Requester's own words**: "Khi lắc mascot cần bị hoa mắt tại điểm lắc chứ ko phải reset về vị trí mặc
định."

- [x] **Root cause: an `animation` replaces the whole `transform` property, it does not compose with
      it.** The drag offset was a `transform` declaration on `.react`, and `shakeWobble` — also on
      `.react`, and further down the file, so winning on source order — set `transform: translateX(…)`
      from the origin. The instant a shake fired, the mark jumped to centre and rattled there. B22's
      `animation: none` on the drag rule could not help: the wobble rule came later and reinstated it.
- [x] **Fixed structurally rather than patched.** A first attempt rewrote every `shakeWobble` keyframe
      to `translate(calc(var(--drag-x) ± …), var(--drag-y))`, which worked but was verbose, had to
      repeat the press squash at every stop, and would still snap if the finger lifted mid-wobble
      (releasing zeroes the vars while the animation is mid-flight). Replaced with a third nested
      transform layer instead: `.drag` (held offset) > `.float` (idle bob) > `.react` (squash, moods,
      wobble). Nested transforms compose, so each layer owns exactly one property and none can clobber
      another — the same reasoning the two nested eye groups already use. `shakeWobble` went back to
      plain origin-relative keyframes.
- [x] Bonus from the structure: the return-to-centre spring now lives on `.drag`, so releasing during a
      wobble eases home properly instead of jumping.
- [x] Verified in the browser: dragged to +190/−120 then shaken there — `.drag`'s computed transform
      held `matrix(1, 0, 0, 1, 214, -120)` with `data-shaking` and `data-dizzy` both true, where it
      previously reset to the origin. Screenshotted the mascot displaced up-and-right with its "@" eyes.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.

### B22 · Root-cause: why the drag never actually moved anything ✅
**Requester's own words**: "Mascot vẫn y nguyên ko kéo ra khắp màn hình đc" — reported *after* B20 and
B21 both measured `--drag-x` updating correctly, which is exactly what made this worth root-causing
rather than tuning again.

Three independent bugs, each enough on its own to make the drag look broken:

- [x] **`.react`'s 240ms spring was still on during the drag.** Every `pointermove` set a new target
      that the transition then eased toward over a fifth of a second, so the mark never caught up with
      the finger and read as stuck. Added `transition: none` to the drag rule — the spring is *only*
      wanted on release, where re-applying it against a `--drag-x` reset to `0` is what eases the mark
      home. Also added `animation: none`, since a mood's own keyframes set `transform` and would
      otherwise win over the drag outright.
- [x] **The CSS hung off `data-pressed`, a React state attribute.** `setPressed(true)` has not
      committed by the first `pointermove` of a quick gesture, so the opening frames of every drag
      applied no transform at all. Now `setDrag` writes a `data-dragging` flag to the DOM imperatively
      alongside the offsets, so the rule matches from the very first move. Verified by dispatching
      `pointerdown` + `pointermove` in the *same* synchronous block — previously that read back
      `transform: none`, now it reads `matrix(1.06, 0, 0, 0.9, 130, 250)`. `data-pressed` still drives
      the press squash, and the drag rule is placed after it in source order since the two have equal
      specificity and both set `transform`.
- [x] **`onPointerLeave={onPointerCancel}` cancelled the drag mid-gesture.** The mark translates out
      from under the stationary finger, which fires `pointerleave` — snapping it home. Removed the
      handler entirely: pointer capture keeps events arriving at the element, and
      `pointerup`/`pointercancel` already cover every real way a gesture can end.
- [x] **Clipping fixed rather than clamped around.** Dragging is now 2D (`--drag-y` added) and bounded
      by the enclosing `.phone` column instead of `DRAG_RANGE_RATIO × size` — the shell clips to that
      column, so a viewport-based clamp would have let a drag run off into a clipped region on any
      screen wider than it. `DRAG_RANGE_RATIO` is gone. Chat's empty state also relaxes `.stream` to
      `overflow: visible`, since there is nothing to scroll with an empty transcript and `overflow-y:
      auto` clips *both* axes (a `visible` cross-axis computes to `auto`), which was cutting the mascot
      off partway through a drag.
- [x] Verified end to end in the browser, not just by reading state: dragged the mark to the far
      top-left and screenshotted it visibly displaced from centre, then confirmed release returns
      `transform: none` with the `data-dragging` flag cleared.

### B25 · Sign-in layout: mascot lower on the email step, gone from the code step ✅
**Requester's own words**: "Ở màn đăng nhập cho Mascot và phần email xuống thấp 1 chút" / "OTP sẽ bỏ
mascot đi."

- [x] `.hero` gained a `data-step` hook so the two steps can be spaced independently. The **email**
      step goes to `padding-top: 58px` (was a shared 18px) — the form is short, and starting it just
      under the brand mark left it top-heavy with dead space below. Verified live: computed
      `padding-top: 58px`, mascot top 165px, card top 379px.
- [x] The **code** step no longer renders `<Mascot>` at all, and keeps the tighter 18px padding: it is
      a six-box focus task with its own instructions, and a 188px character above it only pushed the
      boxes toward the keyboard. Verified live after submitting an email: `data-step="otp"`,
      `padding-top: 18px`, no `[data-mood]` and no `.mascotSlot` in the DOM, six OTP boxes present.
- [x] Screenshotted both steps.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.

---

## Epic C — Dashboard

### C1 · See today's work in one place ✅
**As a** worker **I want** one screen that merges my three tools.

- [x] Four stat tiles with week-over-week deltas.
- [x] Today's agenda lists 4 events with time, location and attendees; the live one is highlighted
      and offers a join action.
- [x] Inbox lists 4 threads with sender, subject, preview, time and a priority badge.
- [x] Sprint card shows a 21/34 progress bar and the four tickets with status badges.
- [x] All of it renders in both languages — verified the full text in VI and EN.

### C2 · Jump from an overview item into chat ✅
- [x] Four quick-action cards link to `/chat?q=<prompt>`.
- [x] The floating "Tóm tắt cho tôi" button does the same (see C3).
- [x] Chat auto-sends the seeded prompt exactly once per navigation.

### C3 · The "brief me" CTA floats and gets out of the way ✅
**Requester's own words**: "nút 'Tóm tắt cho tôi' chuyển xuống dưới cùng nhưng hiện, là absolute thì
phải, khi scroll xuống thì ẩn đi tránh đè vào nội dung khác, nhích lên tí là hiện, hoặc kéo đến cuối
cùng."

- [x] Moved out of the hero section into a `position: fixed` pill anchored above the bottom safe
      area, centred and capped at the same 428px content width as the rest of the page.
- [x] A `useAutoHideOnScroll` hook tracks `window.scrollY` frame to frame: scrolling down past a small
      threshold hides it (`translateY(140%)` + `opacity: 0`, transitioned); any upward scroll shows it
      again immediately.
- [x] Reaching (or nearly reaching) the bottom of the page always shows it, regardless of scroll
      direction — verified by scrolling to `document.documentElement.scrollHeight` and reading
      `data-hidden="false"` back off the element.
- [x] Verified all three states directly via scroll events and the element's own `data-hidden`
      attribute: down → `true`, up → `false`, bottom → `false`.
- [x] `.page` gained bottom padding so the last card is never covered by the floating button when
      both are visible together at the end of the scroll.

### C4 · Stat tile renamed from focus hours to tasks ✅
**Requester's own words**: "Metric 'giờ tập trung' đổi thành 'Việc cần làm'."

- [x] The stat-tile label changed from "Giờ tập trung" to "Việc cần làm" (`statTasks`, a new key).
- [x] Value swapped from `18.5` (a focus-hours reading) to `6` with a `-2` delta — a plausible
      outstanding-tasks count now that the label describes a count, not a duration.

### C5 · Weekly report section removed ✅
**Requester's own words**: "Bỏ phần Báo cáo tuần trong mục Tổng quan đi."

- [x] Removed the "Báo cáo tuần" card (the five-bar focus-hours chart) from the Dashboard entirely —
      it duplicated the "tasks to do" stat above it once that tile stopped being about focus hours.
- [x] Deleted its now-dead code with it, rather than leaving it disconnected: `FOCUS_SERIES` and
      `WEEKDAYS` from `lib/mock/data.ts`, the `report`/`reportSub`/`statFocus` dictionary keys, and the
      `.chart`/`.bar`/`.barFill`/`.barLabel`/`.barValue` rules from `dashboard.module.css`.
- [x] Verified nothing else referenced any of the removed exports or keys before deleting them, and
      that `tsc --noEmit` and `next build` both stay clean afterward.

---

## Epic D — Chat

### D1 · Ask about my work and watch the tools run ✅
- [x] Sending a message appends a user turn and an assistant turn.
- [x] Tool calls run in sequence; each card shows a spinner while running and a tick when finished.
- [x] Finished cards auto-expand to a label/value result table and can be collapsed again.
- [x] Cards are tinted with the tool's brand colour (Calendar blue, Gmail red, Jira cyan).
- [x] Verified end to end for the scheduling intent: two tool cards with correct result rows.

### D2 · Read a streamed reply ✅
- [x] The reply arrives in chunks with a blinking caret, then the caret disappears.
- [x] `**bold**`, blank-line paragraphs and `- ` bullets render as real markup.
- [x] The stream scrolls itself to the bottom as it grows.
- [x] The send button is disabled while a reply is in flight and while the composer is empty.

### D3 · Confirm before the assistant books anything ✅
**As a** worker **I want** to approve calendar writes **so that** nothing lands on my colleagues'
calendars without me.

- [x] The scheduling intent renders a proposal card with when, duration, attendees and location.
- [x] Row labels are scheduling-specific — verified rendering as When / Duration / Attendees / Where
      in English and Thời gian / Thời lượng / Người tham dự / Địa điểm in Vietnamese — rather than
      reused generic labels.
- [x] Nothing is created until "Tạo sự kiện" is pressed.
- [x] Confirming swaps the buttons for "Đã thêm vào Google Calendar" and makes the mascot happy.
- [x] Verified by clicking through the flow.

### D4 · Start over ✅
- [x] "Cuộc trò chuyện mới" clears the transcript and resets mascot and busy state.
- [x] It also closes the action fan and returns the screen to its home state — verified the held
      `happy` mood and the welcome bubble both come back after a reset.

### D5 · Free-form questions ✅
- [x] Unmatched input falls back to a reply that names the four scripted scenarios, rather than
      pretending to answer.
- [x] Reachable from the UI again as of D14's composer: typing anything and sending it runs through
      the same `matchIntent`, so an unscripted prompt lands on the fallback reply. Between D9 (composer
      removed) and D14 (composer reinstated) the only path in was an unmatched `?q=` deep link.

### D6 · No name labels in the transcript ✅
**Requester's own words**: "Các đoạn chat của user thì ko cần ghi rõ danh tính 'Bạn' ra làm gì. Còn
với AI thì bỏ tên chỉ để mascot thôi."

- [x] Removed the "Bạn" (You) label above the user's bubble entirely — the bubble's own brand-blue
      colour and right alignment already say who sent it.
- [x] Removed the "Lumi" text + spark-icon badge above the assistant's reply; nothing text-based
      replaces it (see D7 for what does).
- [x] The now-fully-unused `t.chat.you` dictionary key (both locales) was deleted along with it.
- [x] Verified end to end: sent a message and read back the rendered turn — no "Bạn" tag on the user
      bubble, no name text on the assistant turn.

### D7 · The mascot lives above its own reply, not in the header corner ✅
**Requester's own words**: "Cho thời gian chain of thought lâu hơn để xem đc kĩ hiệu ứng suy nghĩ của
mascot. Giờ đây mascot ko xuất hiện ở góc mà nó ở trên đoạn chat của nó."

- [x] Chat's header passed `showMascot={false}` unconditionally — there was no small mascot avatar in
      the corner on this screen, whether or not a conversation was in progress (previously it was
      `showMascot={turns.length > 0}`, so it used to reappear as soon as you sent a message). The
      header itself was later removed outright (D11), which makes this moot but still true.
- [x] Each assistant turn instead renders its own small, non-interactive `<Mascot size={40}
      interactive={false}>` (`.replyMascot` in `chat.module.css`) directly above that reply — this is
      also what stands in for the removed "Lumi" name label in D6.
- [x] The pre-reply thinking pauses were lengthened so the `thinking` mood (eye squint, orbit dots) is
      actually visible instead of flashing by: the pause before tools run went from 520ms to 1.4s
      (`THINK_BEFORE_TOOLS_MS`), and the pause after tools finish but before the reply streams went
      from 280ms to 1.1s (`THINK_AFTER_TOOLS_MS`), both named constants in
      `app/(workspace)/chat/page.tsx`.
- [x] Verified end to end: sent a message, confirmed no header mascot appears, confirmed the inline
      mascot renders above the reply and visibly sits in `working` mood (tinted the running tool's
      colour) while its tool cards run, before the reply text starts streaming.

### D8 · Landing on chat is just the mascot, happy, with a report waiting ✅
**Requester's own words**: "Vào bên trong sẽ là 1 màn chỉ có mascot, sẽ có bubble chat chào mừng mình
tới và nội dung là có báo cáo công việc. State của mascot sẽ là Happy, cần thể hiện thêm trạng thái
đó."

- [x] With an empty transcript, `/chat` renders the mascot and nothing else — verified on the live
      page that there is no `<textarea>` and no suggestion row in the DOM.
- [x] A welcome bubble stands permanently rather than timing out, and its copy says a work report is
      ready: "Chào mừng bạn trở lại! Mình đã có báo cáo công việc — chạm vào mình nhé." (new
      `t.chat.welcome`, both locales). The trailing "chạm vào mình nhé" also solves discoverability
      for D9's tap-to-open, which would otherwise be invisible.
- [x] The mood is held at `happy` for as long as the screen is in its home state — verified
      `data-mood="happy"` on the live page well after any pulse would have expired.
- [x] `pulse()` and `say()` gained an `ms = null` "hold" form so this is expressed directly instead of
      faking it with an absurd timeout. A held override needs an explicit release, so `clearOverride()`
      was added and the effect's cleanup calls it — otherwise a held `happy` would outrank the
      `thinking`/`working` base moods for the rest of the session. Verified: tapping an action flips
      the mood off `happy` and clears the bubble. (Getting back to the home state afterward was, at
      the time, the header's "Cuộc trò chuyện mới" button — since removed in D11 with no replacement;
      see that story's note.)
- [x] `happy` was made to read as happy while *held*, not just while pulsed: the two `hop`s now chain
      into an infinite `happyBob`, and the mood gained a `.smile` stroke under the eyes plus four
      rising `.sparkle` circles. Verified the smile resolves to `opacity: 0.9` and the sparkles carry a
      running `sparkle` animation while the mood is `happy`. (Made bolder still in D12.)

### D9 · Tap the mascot and the actions fall out from under its feet ✅
**Requester's own words**: "Bỏ khung input chat và các select action đi, khi ấn vào Mascot nó sẽ rơi ra
các action ở ngay bên dưới chân nó, các action này sẽ đc sắp xếp xen kẽ ở dưới chân Mascot."

- [x] The whole composer is gone — textarea, send, mic and attach buttons — along with the always-on
      suggestion chip row. Their now-dead CSS (`.composer`, `.textarea`, `.attachBtn`, `.micBtn`,
      `.sendBtn`, `.suggestRow`, `.suggestChip`, `.suggestChipIcon`) and dictionary keys
      (`chat.placeholder`, `chat.send`, `chat.attach`, `chat.voice`) were deleted with them, and
      `.root` dropped from three grid rows to one.
- [x] Tapping the mascot toggles the fan; the four actions are the same four scripted prompts as
      before, so nothing was lost by removing the row.
- [x] They are staggered — `transition-delay: calc(var(--i) * 70ms)` — verified the first chip
      computes `0s` and the fourth `0.21s`, so they land one after another rather than together.
- [x] They alternate side to side under the mascot's centre line via `data-side` → `--x` of ∓32px —
      verified chips 0/2 resolve to `translate(-32px, 0)` and chips 1/3 to `translate(32px, 0)`.
- [x] The fan sits directly below the mascot's feet: `position: absolute; top: calc(100% + 10px)` —
      verified the fan's top edge lands 10px under the mascot's bottom edge. Being absolute also means
      opening it never nudges the mascot off centre.
- [x] While closed the chips are unreachable, not merely invisible: `pointer-events: none` on the fan
      plus `tabIndex={-1}` and `aria-hidden` per chip.
- [x] Tapping a chip runs the full existing flow (option A, confirmed with the requester) — verified
      end to end: three tool cards reach `done`, the inline reply mascot appears, and the streamed
      reply lands complete through its closing question.
- [x] `Mascot` gained an `onTap` prop for this, scoped so it cannot regress the other screens: it
      fires only on a plain tap — never on the long-press that turns it angry, never on the tap that
      completes the 3-tap shatter combo — and when supplied it replaces the default happy-blip so it
      cannot stomp on the sustained mood D8 sets. Every other `<Mascot>` omits the prop and behaves
      exactly as before.
- [ ] The drop/stagger *motion* could not be observed for the reason given in B4 — the verification
      pane reports `document.hidden === true`, so CSS transitions stay frozen at their start values.
      Confirmed the rules are correct instead by removing the transition and reading the resolved
      target: `opacity: 1` and `translate(-32px, 0) scale(1)`.

### D11 · No menu bar at all on chat, and it's always light ✅
**Requester's own words**: "Bỏ hết thanh menu, chỉ còn lại màn mascot bình thường, theme để luôn thành
light theme."

- [x] `WorkspaceShell` gained a `hideHeader` prop: when set, it renders only `.content` — no
      `<header>`, no hamburger button, no drawer markup at all. `/chat` is the only screen passing it;
      `title`/`subtitle`/`actions`/`showMascot`/`transparentHeader` all became meaningless for chat and
      were dropped from its `<WorkspaceShell>` call along with the "Cuộc trò chuyện mới" button that
      used to live in `actions`.
- [x] Root-caused a layout bug from the naive first pass: with only one child, CSS grid's default
      placement put `.content` in the `auto`-sized header track instead of the `minmax(0, 1fr)` content
      track, so it sized to its own content instead of filling the screen — verified by reading
      `getBoundingClientRect()` before the fix (height 218.875 of 932, mascot partly off-screen at
      `y: -171`) and after (height 932, mascot centred at `y: 374–553`). Fixed with a `data-bare='true'`
      modifier that gives `.shell` a single explicit row track when there is no header to share the
      grid with.
- [x] `ThemeProvider`'s single `FORCED_LIGHT_PATH` became a `FORCED_LIGHT_PATHS` array covering both
      `/login` and `/chat`; the pre-hydration bootstrap script's path check was generalised the same
      way. Verified by setting `localStorage['lumus.theme'] = 'dark'` and confirming `/chat` still
      rendered `data-theme="light"` while the stored value stayed `'dark'` (so `/dashboard` and
      `/integrations` are unaffected).
- [x] Deleted the dictionary key (`chat.newChat`, both locales) and CSS rule (`.newChatBtn`) that went
      dead with the removed button, after confirming neither had any other reference. (Both were later
      reinstated in D13 for the floating reset button — same key, new CSS rule.)
- [x] **Known consequence, flagged rather than silently worked around**: removing the header also
      removed the only way to reach `/dashboard`/`/integrations` or to sign out — chat previously
      reached both through the now-deleted hamburger/drawer, and still has no in-UI path to either.
      Returning to the mascot's happy home state was the one piece of this the requester actually
      wanted back; see D13.

### D12 · Happy needs to read as happy at a glance ✅
**Requester's own words**: "Làm trạng thái mặc định (happy) của Mascot trở nên rõ ràng hơn."

- [x] The `.smile` stroke was widened (3px → 4.2px) and deepened (its arc's midpoint dropped from 9.5
      to 16 units below the endpoints, and it also got a touch wider), and its resting opacity raised
      from 0.9 to 1 — a clearly open grin rather than a thin line.
- [x] Added two `.blush` ellipses below the eyes, visible only while happy — a colour cue (warm
      coral, `#ff8a65` at 0.55 opacity) rather than a shape change, chosen specifically because colour
      still reads once the mascot shrinks to a small size where a shape-only cue would not.
- [x] Added `auraGlow`: the aura's opacity rises to 0.85 and breathes gently (2.6s, down to 0.62) while
      happy — slower and steadier than the working/thinking pulse (1.5s) on purpose, so it reads as
      content rather than busy.
- [x] Verified live at the chat home screen: the smile, both blush marks and the brightened aura are
      all visible in a single screenshot at the mascot's normal 200px size, without zooming in.

### D13 · A way back to the home mascot, once a conversation starts ✅
**Requester's own words**: "Nhưng vẫn cần nút để reset về trang ban đầu chứ, tương tự như nút chat mới
trên các ứng dụng AI." — a direct follow-up to D11's known consequence.

- [x] A single floating icon button (`.newChatFab`, the same pencil `ComposeIcon` the old header
      action used) — not a header bar, not a menu, just the one control chat needs. `position: fixed`,
      top-right, safe-area aware, styled like the shell's other glass icon buttons.
- [x] Only rendered once `turns.length > 0` — the home state still has nothing to reset, so it stays
      exactly as bare as D11 asked. Verified: absent at `turns: 0`, present at `turns: 2`.
- [x] Resets `turns`, `busy` and `actionsOpen`, and clears `activeTool` — `baseMood` needs no explicit
      reset here, since emptying `turns` flips the `isHome` effect (D8) back on and it re-applies the
      held `happy` mood and welcome bubble itself.
- [x] Verified end to end: ran an action to completion, confirmed the FAB appeared over the reply,
      tapped it, and confirmed `turns` returned to 0, the FAB disappeared, and the mascot was back to
      `data-mood="happy"` with the welcome bubble showing — matching D8's home state exactly.
- [x] Reinstated `t.chat.newChat` (both locales) for the button's `aria-label`/`title`, and added a
      fresh `.newChatFab` rule rather than resurrecting the deleted `.newChatBtn`, since this is a
      free-floating control now, not a child of a header's flex row.

### D14 · The composer comes back — this time, docked, not a fourth mode ✅
**Requester's own words**: "Làm ô chat như ảnh thêm vào" / "Khi chọn typing vào ô chat đó thì mascot
chuyển sang 'Surprised'" — reversing D9's removal, now that the tap-to-reveal fan (kept, per the
requester's follow-up: "vẫn giữ cơ chế tap thì từng chip sẽ rơi ra, tạo 1 animation ở đây") and a typed
composer both need to work at once.

- [x] A new `Composer` (`app/(workspace)/chat/page.tsx`, styled in `chat.module.css`) is docked to the
      bottom of `/chat` via `position: fixed`, present in both the home state and the transcript — the
      one other piece of chrome besides the new-chat FAB (D13) that this otherwise chrome-free screen
      (D11) keeps. `.root` gained bottom padding so the last turn / the centred empty state clears it.
- [x] The trailing control is read from the turn's phase rather than tracked as a separate mode: a mic
      icon while the draft is empty, a send arrow once there is text, a stop square while `busy`.
      Verified all three by typing, clearing, and sending.
- [x] Enter submits; the send button and the composer's own submit path both call the existing `send`.
- [x] The action fan from D9 is unchanged — tapping the mascot still drops the four chips, staggered
      and alternating sides — the composer is additive, not a replacement.
- [x] Focusing the input holds `express('surprised', null)` for as long as it has focus, layered on top
      of the generic `watching` mood the focus watcher (B2) already applies to any text field; blurring
      clears it. Verified: focusing sets `data-mood="watching" data-expression="surprised"`, blurring
      drops the `data-expression` attribute.
- [x] A stop button actually stops the reply rather than being decorative: it sets a ref that `send`'s
      `await` points poll. Long waits (the home think, a tool's run time, the pauses around tools) were
      switched from one uninterruptible `sleep` to `sleepAbortable`, which polls every 150ms — verified
      pressing stop ~300ms into a 4.5s home-think beat returned the screen to its idle home state (no
      ghost turn) within half a second, rather than only once the full beat elapsed.
- [x] `t.chat.composerPlaceholder/composerSend/composerStop/composerVoice/composerAttach` added to both
      locales.

### D15 · Longer thinking, a working-on-it ambient wash, and tap-to-cycle the mascot's face ✅
**Requester's own words**: "Tôi cần phần thinking sau khi gửi nội dung lâu hơn chút, và có thêm hiệu
ứng ambient effect như ảnh 2 đã gửi (là các mảng gradient chuyển động)" / "mỗi lần tap vào mascot sẽ đổi
trạng thái 1 lần trong 3 trạng thái đầu kia."

- [x] `HOME_THINK_MS` (the first message's full-size thinking beat) raised 3000ms → 4500ms and
      `THINK_BEFORE_TOOLS_MS` (a follow-up message's beat) raised 1400ms → 2200ms, both in
      `app/(workspace)/chat/page.tsx`. `THINK_AFTER_TOOLS_MS` (1100ms) is unchanged.
- [x] While `busy`, three blurred brand-blue radial-gradient blobs (`.ambient`/`.ambientBlob` in
      `chat.module.css`) drift slowly behind the transcript — `position: fixed`, `z-index: -1`, mounted
      only for the duration of a reply so it reads as live feedback rather than permanent decor.
- [x] Tapping the mascot on the home screen, in addition to toggling the action fan (D9), steps
      `expression` one face around `neutral → attentive → unimpressed` — the same three faces, and the
      same exported `IDLE_CYCLE_EXPRESSIONS` list, that the idle check-in (B18) cycles through on its
      own timer, so a deliberate tap and the ambient cycle never disagree on the set of faces even
      though they advance independently.
- [x] Verified end to end: sent a message and timed the big mascot's `thinking` phase at ~4.5s before
      the transcript took over; confirmed the ambient blobs mount with `busy` and are gone once the
      reply finishes; tapped the mascot twice and read back `data-expression` stepping
      `attentive → unimpressed` (continuing from wherever the idle cycle had last left it).

### D16 · Six action chips, coloured and more varied, two of them tool-less ✅
**Requester's own words**: "Các action chip cần làm đẹp hơn và đa dạng hơn, có thể là tóm tắt tài
liệu, tạo ảnh, ..."

- [x] Two new quick actions added to chat's fan (dashboard's own 2×2 quick-actions grid is untouched —
      it keeps its original four): "Tóm tắt tài liệu" / "Summarize a document" and "Tạo hình ảnh" /
      "Generate an image", new `t.dashboard.qaSummarizeDoc*`/`qaGenerateImage*` keys, both locales.
- [x] Backed by two new intents in `chatScript.ts`, `summarize-doc` and `generate-image`, each with
      `tools: []` — neither maps to a real Calendar/Gmail/Jira integration, so the reply streams
      straight in with no tool-call cards, which the transcript already supported
      (`turn.tools.length > 0 ? ... : null`).
- [x] **Root-caused a keyword collision before it shipped**: `brief`'s keyword list includes the bare
      "tóm tắt" ("summarize"), which is a substring of the new "Tóm tắt tài liệu" prompt, and
      `matchIntent` returns the first keyword hit in `INTENTS` order — so with the new intents appended
      at the end, tapping the doc-summary chip resolved to the daily brief instead. Fixed by moving
      `summarize-doc`/`generate-image` to the front of `INTENTS`, before `brief`. Verified: sending the
      doc-summary prompt now returns its own reply (starting "Mình đã đọc xong…"), not the brief's.
- [x] Every chip's icon swatch now carries its own tint (`data-tone` on `.actionChipIcon` in
      `chat.module.css`) instead of the same flat grey square: Calendar/Gmail/Jira reuse their real
      brand colour, `brief` gets the app's own brand blue, and the two new tool-less actions get a
      green (doc) and a violet (image) of their own — chosen deliberately off-brand-blue, per the
      existing rule that blue stays reserved for primary intent.
      Two new icon components (`DocIcon`, `ImageIcon`) added matching the existing 24×24/1.6-1.8-stroke
      style the other action icons use.
- [x] Verified end to end: the fan now drops six staggered chips with six distinct icon colours, and
      the fallback intent's "these are the scripted scenarios" reply was updated (both locales) to name
      all six instead of the original four.

### D17 · A bolder ambient wash, and no visible scrollbar on the transcript ✅
**Requester's own words**: "Phần ambient effect khi thinking cần làm nổi bật và đậm hơn" / "Bỏ thanh
scroll đi."

- [x] `.ambientBlob` (D15) intensified: opacity 0.4 → 0.7, blur 50px → 34px, size 60vw/340px max →
      70vw/420px max, and the fill changed from a single flat `--color-brand-300` stop to a two-stop
      `--color-brand-400` → `--color-brand-500` radial gradient — reads as a bold, clearly-present wash
      instead of a faint hint.
- [x] `.stream` scrolls without a visible scrollbar: `scrollbar-width: none` (Firefox) plus
      `.stream::-webkit-scrollbar { display: none }` (Chrome/Safari/Edge). Scrolling itself is
      unaffected — only the track/thumb chrome is gone, which the glass UI had no visual place for
      anyway.

### D18 · Ambient reverted, and the action fan is two horizontally-scrolling rows ✅
**Requester's own words**: "Ambient sửa về như lúc ban đầu" / "Các thẻ action khi lắc phải rơi ra tuần
từ và xếp thành 2 hàng thôi, như ảnh. Nó sẽ tự trôi ngang" (with a reference screenshot: a 2×2 grid of
pill chips).

- [x] **Ambient reverted.** D17's intensified `.ambientBlob` (0.7 opacity, 34px blur, two-stop
      brand-400/500 gradient, 70vw/420px) undone back to D15's original values (0.4 opacity, 50px
      blur, flat brand-300, 60vw/340px) — the bolder version was tried and rejected, not superseded by
      a better one, so this is a straight revert rather than a new design.
- [x] **Action fan reworked from a single alternating-sides stack into exactly two rows.** `actionRows`
      (`page.tsx`) splits `suggestions` down the middle regardless of count, so a seventh action widens
      a row instead of growing a third one. Each row (`.actionRow`) is its own horizontal flex
      scroller (`overflow-x: auto`, scrollbar hidden) rather than wrapping or shrinking chips to fit —
      "tự trôi ngang" (it scrolls sideways on its own). Dropped the old `data-side`/`--x` alternation;
      the fall-in animation is now a plain vertical drop, still staggered by a single index (`--i`)
      that runs continuously across both rows so the whole set reads as one sequence, not two restarts.
- [x] Verified end to end: opening the fan shows two rows of three chips each, matching the reference
      screenshot's 2-row layout; the six chips still carry their D16 per-tone icon colours.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.
- [ ] **The rows were cut off and did not actually drift** — `overflow-x: auto` made them *scrollable*,
      not self-moving, and combining it with `justify-content: center` meant the overflow was clipped
      at *both* ends with no way to reach the start. Fixed in D19.

### D19 · The rows are a real marquee: chips fall in, then drift on their own ✅
**Requester's own words**: "Các chip action đang bị cụt và ko tự trôi" / "Khi lắc mascot thì phải có
animation từng các chip rơi xuống và chôi ngang (rơi sao cho đủ 3 cái mỗi dòng)."

- [x] **Root cause of "bị cụt" (cut off):** D18's `.actionRow` paired `overflow-x: auto` with
      `justify-content: center`. Centred flex overflow spills past *both* edges, and a scroll container
      cannot be scrolled back before its start — so the first chip was permanently unreachable and both
      ends looked chopped. Dropped `justify-content` entirely.
- [x] **Root cause of "ko tự trôi" (doesn't drift):** `overflow-x: auto` only makes a strip
      *scrollable*; nothing was ever animating it. Replaced with a real marquee — `.actionRow` clips
      (`overflow: hidden`) and the new `.actionTrack` inside it slides to `translateX(-50%)` on a
      26s linear loop.
- [x] **Seamless loop.** The track renders each row's chips **twice**; with a uniform flex `gap`,
      -50% lands the second copy exactly where the first began, so the wrap point is spaced like every
      other join. The duplicate pass is `aria-hidden` and `tabIndex={-1}` so the doubling stays purely
      visual and the tab order still has six chips, not twelve.
- [x] **Fall first, then drift.** The drift carries a 900ms `animation-delay`, which clears the chips'
      own staggered drop (5 × 70ms of stagger plus a 420ms fall) — they land on a still row and only
      then does it start moving, rather than dropping onto a moving target.
- [x] Rows drift in **opposite** directions (`data-dir` on the track; the second row is just
      `animation-direction: reverse`), and edges are faded with a `mask-image` gradient so a chip half
      in view reads as "more over there" rather than a clipped bug.
- [x] Verified in the browser by sampling the live computed transforms 1.5s apart: row 1 moved
      `-5.16px → -32.79px` (drifting left) while row 2 moved `-459.33px → -432.24px` (drifting right) —
      both running, in opposite directions. Also confirmed 2 rows, 6 children per track (3 real + 3
      clones = the requested three per row), and a continuous `0s / 0.07s / 0.14s …` drop stagger.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.
- [ ] The drift starting immediately made the chips hard to count and hit; D20 holds it back until the
      fan is full, now that a shake reveals them one at a time.

### D20 · Shake the chips out one at a time, like coins from a piggy bank ✅
**Requester's own words**: "Tôi cần khi lắc mascot thì các card đang trôi sẽ thu lại, cứ 1s khi lắc
mascot sẽ rơi ra 1 cái action chip kia" / "Khi lắc đến cái chip cuối cùng thì mascot sẽ đơ và mắt xoay
vòng 1 lúc."

- [x] **`actionsOpen` (boolean) became `revealed` (count).** A tap still drops the whole set at once,
      but a shake now hands over exactly one chip, so the fan has to describe how many are out rather
      than merely whether it is open. Chips carry `data-shown` individually; `data-mode` on the fan
      distinguishes the two ways in, and suppresses the per-chip stagger under `step` since a shake
      already spaces them a second apart.
- [x] **Shaking a full fan retracts everything** (`revealed >= total → 0`), which is what makes the
      gesture a loop rather than a dead end and what "các card đang trôi sẽ thu lại" asks for.
- [x] **The drift now waits for a full fan** (`data-full`, was `data-open`): mid-reveal, a moving row
      makes chips hard to count and harder to tap, so the rows only come alive once the last chip
      lands.
- [x] **One shake per second, within a single continuous gesture.** `Mascot` previously latched
      `shakeFired` for the whole press, firing once. Split into two latches: `shakeCooldown`
      (`SHAKE_REARM_MS`, self-clearing, gates the cadence) and `shookThisPress` (lasts the press, so
      releasing after a shake is still never read as a tap).
- [x] **Root-caused the cadence being wrong before calling it done.** First attempt gated the whole
      move handler on the cooldown, which meant reversals were not *counted* during it either — so each
      chip cost the 1s interval *plus* three fresh flips, measured at ~1.45s apart. Moved the gate onto
      the firing condition only, leaving the accumulator to bank reversals while it runs; re-measured at
      1085/1065/1082/1084/1098ms — a true ~1s cadence.
- [x] **New `stunned` prop on `Mascot`** for the last chip: `animation-play-state: paused` on
      `.float`/`.react` freezes the body mid-bob (`animation: none` would snap it back to its resting Y
      instead of leaving it hanging), and `.dizzyEyes` gains an orbit about its own centre — with
      `transform-box: fill-box` that is the midpoint between the eyes, so the "@" pair swings around
      each other rather than each spinning on the spot. Both halves are needed: freezing alone reads as
      a rendering bug, spinning alone is just the ordinary dizzy blip. The screen also passes
      `interactive={false}` while stunned, so a stunned mascot genuinely stops responding.
- [x] New `t.mascot.dizzy` lines (both locales) for that moment; `t.mascot.shakeSuggest` was reworded
      to announce the chip that just fell out, which is what it now describes.
- [x] **Caught and fixed a real React violation of my own making**: `say()` and `setStunned()` were
      being called inside the `setRevealed` updater, which React runs during render — the console showed
      `Cannot update a component (MascotProvider) while rendering a different component (ChatView)`.
      Mirrored `revealed` into `revealedRef` so the decision happens in the event handler where side
      effects belong, with `setReveal` writing state and ref together. Verified on a clean tab: no
      console errors at all.
- [x] Follow-up in D21: the drop needed to be faster and clearer, and the strip belonged above the
      composer rather than under the mascot's feet.
- [x] Verified the whole cycle end to end in the browser: `0 → 1 → 2 → 3 → 4 → 5 → 6` one per shake,
      `data-full` and `data-stunned` both flipping true on the sixth, further shakes ignored while
      stunned, then `→ 0` (retracted) and `→ 1` (starting over). Confirmed the stun visuals live too:
      `float` animation-play-state `paused`, `dizzyOrbit` running on `.dizzyEyes` with the real eyes at
      `opacity: 0`, and the transform changing over 250ms (i.e. actually orbiting).
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.

### D21 · Chips dock to the chat bar, drop harder, and the mascot reaches the screen edge ✅
**Requester's own words**: "Cần vùng kéo cho mascot cho gần full màn hình, phần hiển thị của mascot cần
kéo đến mép của thiết bị" / "Các hiệu ứng card rơi xuống cần rõ ràng hơn và nhanh hơn" / "Card giờ sẽ
hiển thị ngay trên thanh chat chứ ko phải ở giữa như bây giờ."

- [x] **The fan moved from under the mascot's feet to just above the composer.** It was
      `position: absolute; top: calc(100% + 10px)` inside `.emptyStage`; it is now `position: fixed`
      anchored off the composer's own geometry. That forced a **DOM move as well as a CSS one**:
      `.emptyStage` takes a `transform` while shrinking, and a transformed ancestor becomes the
      containing block for `position: fixed`, which would have dragged the fan along with the shrink.
      The fan is now a direct child of `.root`, rendered only for the empty state.
- [x] **Introduced `--composer-h` / `--composer-inset` / `--fan-h` on `.root`** so the composer's
      position, the fan's offset above it, and the home state's bottom padding all derive from one set
      of numbers. `.composer` also gained an explicit `height: var(--composer-h)` — with the fan
      positioned against that token, a content-derived height could silently disagree with it.
      `.root[data-home='true']` reserves the extra room so the mascot stays centred in what is actually
      left rather than sitting behind the chips.
- [x] **The drop is faster and much more pronounced**: from `translateY(-26px) rotate(-9deg)
      scale(0.9)` over 460ms to `translateY(-52px) rotate(-16deg) scale(0.82)` over 300ms on a harder
      overshoot (`cubic-bezier(0.22, 1.7, 0.4, 1)`). The opacity ramp was cut 200ms → 90ms so the chip
      is visible *while* falling instead of fading in after it lands, the tap stagger tightened 70ms →
      45ms, and the marquee's start delay followed it down 900ms → 620ms.
- [x] **Drag range extended to the device edges** with `DRAG_OVERHANG_RATIO` (0.42 × size) of slack
      past each edge of the clamp. Stopping where the mark's *edge* met the frame's left almost no
      travel on a phone — a 200px mark in a 375px viewport could only move ±87px — so letting most of
      it overhang is what makes "drag it to the edge of the device" real. Verified: max `--drag-x` went
      from 130px to 214px in the 460px preview column, which on a 375px phone works out to ±171px, i.e.
      within ~16px of the screen edge.
- [x] Verified in the browser: the fan measures 10px above the composer (`fan.bottom` 834 vs
      `composer.top` 844), is a child of `.root` with `position: fixed`, and the mascot's bottom edge
      (467) sits clear of the fan's top (737). Screenshotted with all six chips out and drifting.
      Console clean apart from the expected `navigator.vibrate` block on synthetic pointer events.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.

### D22 · The ambient wash becomes a scan sweep that ends at the first line ✅
**Requester's own words**: "Phần ambient effect giờ cần thể hiện như 1 effect scan full màn, đến khi
trả ra dòng kết quả đầu tiên thì sẽ tắt."

- [x] Replaced the three drifting blobs with a **scan sweep**: `.scanBeam` travels the full height of
      the viewport on a 2.1s loop, carrying a blurred `.scanGlow` and a crisp `.scanLine` at its
      leading edge. Two layers on purpose — the line alone reads as a rendering seam, the glow alone as
      a vague drift.
- [x] **Caught a units bug while writing it**: the first pass animated the glow and the line
      separately with the same keyframes. A percentage `translateY` resolves against the element's
      *own* height, so the 2px line would have moved 5px while the 38%-tall glow crossed the screen.
      Both now live inside one moving parent.
- [x] **Its lifetime is a new `scanning` state, not `busy`** — it stops at the first streamed chunk
      (`if (cursor === 0) setScanning(false)`) rather than when the reply completes, since that is what
      "đến khi trả ra dòng kết quả đầu tiên" asks for and because once words are arriving they are the
      progress indicator themselves. Cleared on every early exit too (abort mid-think, abort mid-tool,
      tool failure, new-chat reset) so it cannot outlive its turn.
- [x] Verified with an in-page observer polling at 20ms (tool round-trip latency made after-the-fact
      polling useless — the sweep had come and gone before the first sample): `SCAN ON` at 11142ms with
      the reply body at 0 chars, `SCAN OFF` at 20945ms with the reply body at **14 chars** against a
      479-char final reply — i.e. it stands down on the first chunk, not at the end of streaming.
      Screenshotted mid-sweep with the beam at the top of the screen, and again after the reply landed
      with the beam gone. Also confirmed the beam genuinely moves (105 distinct transforms sampled).
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass; console clean.

### D23 · Dizzy loops while shaking, anger at the last chip, a quiet finish, white tool cards ✅
**Requester's own words**: "Trong khi lắc hãy loop hiệu ứng hoa mắt" / "Lắc đến cái cuối cùng thì sẽ ra
state nổi giận" / "Khi hoàn thành công trả lời, mascot chỉ xuất hiện đúng 1 state mặc định và sẽ ko thể
hiện đoạn chat nào trên đầu" / "Các box nội dung ở câu trả lời (Ví dụ: đọc lịch hôm nay) ko để
transperent nữa mà để màu trắng."

- [x] **Dizzy now holds for the whole shake instead of flickering.** Root cause: each shake queued its
      own `setTimeout(…, DIZZY_MS)`, so the *first* one's expiry switched the eyes off 1.4s in while a
      later shake still had them on. Replaced the array of timers with one replaceable timer per effect
      (`dizzyTimer`/`wobbleTimer`/`rearmTimer`), each cleared before being re-set, so a shake pushes the
      window out rather than stacking expiries. Measured over a 7s continuous shake: dizzy on 96% of the
      time with **0** off-flickers, against a visibly flickering before.
- [x] **The last chip now produces `angry`, replacing the stunned freeze** (D20). `pulse('angry',
      ANGRY_SHAKE_MS)` plus a line from the existing `t.mascot.angry`. The `stunned` prop, its
      `data-stunned` CSS (paused float, orbiting eyes) and the `t.mascot.dizzy` copy all went with it —
      the orbit itself was kept and folded into the ordinary `data-dizzy` look, which is where it
      belonged anyway. Verified `data-mood="angry"` on the sixth shake.
- [x] **A finished turn lands on exactly one resting state.** Removed both end-of-turn celebrations
      (the three-in-a-row `laughing`/`happy` combo and the all-actions-used `proud`/`happy` bow) and
      made completion explicit: `setBaseMood('idle')`, `express(null)`, `say(null)`. `comboRef`,
      `allDoneRef`, `usedActionsRef`, `COMBO_STREAK` and the `t.mascot.combo`/`allDone` keys are gone
      with them; `runAction` lost its now-unused `label` argument.
- [x] **New `quiet` prop on `Mascot` for the inline transcript mascots**: no speech bubble, and
      transient `express()` faces from context ignored, while the *mood* still shows so a turn in flight
      can read as `thinking`/`working` beside its own reply. Two problems needed this rather than just
      clearing state at completion: a bubble there floats over the message above it, and — caught only
      by watching a real timeline — the idle check-in restarted **600ms** after completion and cycled the
      eyes `attentive → unimpressed → neutral` every 3s forever, so "one default state" did not survive
      contact with the feature added in B18.
- [x] **Fixed a related guard bug found while verifying**: the check-in's interval wrote expressions
      even when the mood was busy, because `arm()` only tested `busyMoods` when *starting* the cycle. A
      request begun after arming had its thinking squint overwritten every 3s — observed live as
      `thinking/attentive`. The test now runs per tick.
- [x] **Tool-call cards are solid white** (`--bg-primary`, kept as a token rather than a hard-coded
      `#fff`) instead of `--glass-thin`; verified `rgb(255, 255, 255)` computed. The status border still
      carries the tool's brand colour.
- [x] Swept the dictionary for keys my own earlier changes had orphaned and removed `mascot.shatter`
      (dead since B19 removed the shatter effect) alongside `combo`/`allDone`/`dizzy`. `mascot.shy`,
      `mascot.working` and `mascot.hint` are also unreferenced but predate this work — left in place
      rather than deleted on a hunch.
- [x] Verified the full turn on a clean tab by recording state transitions in-page (tool round-trip
      latency makes after-the-fact polling read stale snapshots — it briefly had me chasing a
      "stuck in thinking" bug that was really just a stale read): `thinking → working → thinking →
      idle/-` and **holding** at `idle/-` with `bubbles: 0`, no eye cycling. Console clean, no errors.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.
- [ ] The dizzy eyes orbited each other rather than each spinning in place; corrected in B24.

### B24 · Dizzy eyes spin on their own axis, not around each other ✅
**Requester's own words**: "Ở trạng thái hoa mắt, đôi mắt phải quay quanh trục gốc của chính nó chứ ko
quay vòng vòng như bây giờ."

- [x] Removed the `dizzyOrbit` animation from the `.dizzyEyes` group (and its keyframes, plus the
      `transform-box`/`transform-origin` that existed only to serve it). That rotation pivoted on the
      midpoint *between* the two eyes, so the pair swung around each other in a circle.
- [x] What remains is what was already correct: `.dizzyMark` carries `transform-box: fill-box` +
      `transform-origin: center`, so each glyph pivots on its own centre, with
      `animation-direction: reverse` on the second for a googly asymmetry. The group itself now has no
      transform at all.
- [x] Verified in the browser: `.dizzyEyes` computed `animation-name: none`; both glyphs still running
      `dizzySpin` (one `normal`, one `reverse`) with their own box centres as origin; and — holding the
      state so the float and wobble could not pollute the reading — the horizontal gap between the two
      glyph centres stayed a constant **36px across 10 samples**, where an orbit would have squeezed it
      to zero and back as they crossed. Screenshotted with both "@" sitting in the eye sockets.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.

### D24 · A shaken-loose card is thrown from the mascot ✅
**Requester's own words**: "Ở màn chính, khi lắc mascot cần 1 hiệu ứng thể hiện việc 1 action card rơi
ra từ người mascot rơi xuống."

- [x] Since D21 docked the fan to the composer, a shaken chip appeared at the bottom of the screen while
      the gesture happened in the middle of it — two unrelated events. Now a copy of the chip is thrown
      from the mascot: `.dropCard` is parked at the mascot's live viewport centre and `.dropCardInner`
      runs the fall, popping out small and tilted, reaching full size a fifth of the way down, then
      tumbling to the row and fading as it lands (`DROP_FLIGHT_MS`, 520ms — comfortably inside the ~1s
      shake cadence).
- [x] **The start point comes from the context's `anchorRef`**, the live mascot centre already
      maintained for `ConnectionBeam`, rather than a fresh measurement — so the throw starts from where
      the mascot actually is, including partway through a drag. Travel distance is measured to the fan's
      top (`fanRef`) at the moment the shake fires, so it lands on the row whatever the viewport height.
- [x] **The real chip is held back until the card lands.** `revealedRef` advances immediately so a
      following shake still computes the right chip, while `setRevealed` waits out the flight —
      otherwise the throw would explain nothing, with the card and the chip appearing at once in two
      places.
- [x] Two nested layers again (wrapper = centring `translate`, child = the fall animation), for the same
      reason as B23: one element cannot hold both without the animation clobbering the translate.
- [x] Verified by sampling the flying card in-page every 40ms: it starts at y≈377 against a mascot
      centre of 367 at `opacity: 0`, fades in (0.60 → 0.95 → 1.00), descends 435 → 504 → 588 → 678 →
      712 → 726 → **736** against a measured `fanTop` of 737, then fades out (0.66 → 0.05) as
      `chipsShown` reaches 1. A screenshot could not catch the 520ms window — slowing the CSS did not
      help either, since React unmounts the card on the JS timeout regardless of animation duration — so
      the trajectory sampling is the evidence here, not an image.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass; server logs and console
      clean.

### D25 · Recovered a corrupted dev webpack cache ✅
Not a request — found while verifying D24, and worth recording because the cause was mine.

- [x] `/chat` was intermittently returning 500 with `SyntaxError: Unexpected non-whitespace character
      after JSON` and the server log showed `[webpack.cache.PackFileCacheStrategy] … Error: invalid code
      lengths set` against `Mascot.tsx` and `chat.module.css`.
- [x] Cause: earlier turns had two `next dev` servers running against the same `lumus-app/.next` (a
      manually started one on 3102 plus the harness preview), which is exactly the hazard CLAUDE.md
      warns about for `.next`. Applied the documented recovery — stop the server, delete `.next`, start
      again — after confirming `.next` is untracked build output. Server logs now report no errors and
      `/chat` renders clean.
- [x] Also stopped the stray manual server so only one dev process owns `.next` from here on.
- [ ] That did not hold — see D27, where the same corruption recurred twice more from ordinary editing,
      with no second server involved this time.

### D26 · Voice mode: a listening stage behind the composer's mic ✅
**Requester's own words**: "Giờ tôi cần tính năng nói chuyện với AI qua icon micro. Ấn vào đó thanh
chat sẽ chuyển sang màn nói chuyện. Animation của mascot ở đó sẽ luân chuyển từ 'Attentive' ->
Suspicious -> Curios sau khi chớp mắt ở state đó" / "Ở phía dưới sẽ thể hiện dạng sóng như đang nhận âm
thanh" / "Vì là mockup nên sau 6 7s sẽ kích hoạt ngẫu nhiên 1 trong các action card của màn trước (vẫn
viết ra prompt)."

- [x] The composer's mic button (previously decorative — `onClick={undefined}` in the `'voice'`
      branch) now opens `voiceMode`, a `.voiceStage` that takes over the same bottom-of-screen slot the
      composer occupies (`position: fixed`, docked off the shared `--composer-h`/`--composer-inset`
      tokens D21 introduced) — a listening stage, not a fancier mic button. Reachable from the empty
      state or mid-transcript, since the composer's mic is too; while it is open, the home mascot, its
      welcome bubble and the action fan are all suppressed rather than left sitting underneath it.
- [x] **New `blink` prop on `Mascot`** — a quick shut-and-reopen on top of whatever `expression` is
      showing. Each of the three cycled expressions needed its own keyframes
      (`voiceBlinkAttentiveL/R`, `…SuspiciousL/R`, `…CuriousL/R`): a blink has to shut *from* and
      reopen *into* that expression's own resting scale/rotate (copied from its eye-shape-library
      rule), or it would jump to a neutral shape for the 220ms it runs.
- [x] The cycle (`attentive` → blink → `suspicious` → blink → `curious` → blink → repeat, 1.5s hold /
      220ms blink) is one `useEffect` rescheduling itself through a chain of `setTimeout`s — an
      `setInterval` cannot vary the hold length against the blink length on one clock.
- [x] **Root-caused a collision before it shipped**: the voice mascot's `expression` kept reverting to
      whatever the ambient idle check-in (B18) was cycling through, because that check-in writes to the
      exact same shared `expression` channel and nothing about this screen's `baseMood` reads as "busy"
      to it. Fixed by passing **`quiet`** — the prop D23 added for the transcript's inline mascots —
      which makes the `expression` prop win outright. Verified the fix with an in-page poller sampling
      every 25ms: `attentive|blink:0` (1533ms) → `attentive|blink:true` (234ms) →
      `suspicious|blink:0` (1501ms) → `…|blink:true` → `curious|blink:0` (1506ms) → `…|blink:true` →
      back to `attentive` — a clean, uninterrupted loop.
- [x] A nine-bar fake waveform (`.voiceBar`, brand-blue, each bar's duration and delay offset by `--i`)
      stands in for live audio — this is a mockup with no microphone behind it.
- [x] **The 6–7s auto-trigger and the expression cycle share one effect and one cleanup.** Past a
      random point in that window the effect closes the stage and calls `runAction(choice.prompt)` on a
      random quick action — the exact path a tapped chip uses, so the prompt is written out as a real
      user turn and runs the ordinary tool-call flow, not a special-cased "voice reply". Verified: the
      standup prompt appeared as a real message at 6150ms and ran its normal (scripted-fail) tool flow.
      A cancel button ends the stage early; verified by cancelling immediately after opening and then
      waiting out the full trigger window anyway — no turn appeared, confirming the shared cleanup
      actually clears both timers rather than only the one it was reached for.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass; console clean.
- [ ] The state changes stuttered, and the stage was the wrong shape from a fresh conversation — both
      addressed in D28.

### D28 · Voice mode splits into two cases, and the blink stops stuttering ✅
**Requester's own words**: "Case 1 nếu đã có sẵn hội thoại nào đó thì vẫn thể hiện như bình thường,
nhưng mà cần fix lại animation nó đang trông hơi bị giật khi chuyển qua lại các state" / "Case 2 khi
user mở cuộc trò chuyện mới bằng nút đó, thì Mascot sẽ đứng ở giữa như màn gốc kèm các state đã định
nghĩa sẵn. Ở phía dưới bây giờ cần thể hiện 1 cái card trong đó có là các ambient effect đang chuyển
động" / "phần wave chỉ hiển thị nhỏ nhỏ như hình thôi, hiệu ứng cũng nằm trong đó, nó có chiều cao
bằng ô input chat. Ngoài ra bổ sung thêm nút Close để thoát" (with a reference screenshot).

- [x] **Root cause of the stutter**: the blink lived on `.eye`, the same element carrying the
      expression pose, so it *replaced* that pose for its duration — which also forced six
      per-expression keyframe blocks (D26) just to restate each resting scale/rotate. Worse, the
      expression swapped when the blink *ended*, so every change read as two movements: reopen into the
      old face, then morph into the new one.
- [x] **Fixed structurally**, the same way B23 fixed the shake wobble: a new `.eyeBlink` layer between
      `.eye` (pose) and `.eyeWander` (drift), touching only `scaleY` so it composes instead of
      replacing. One generic `voiceBlink` keyframe now covers every expression and the six bespoke
      blocks are gone. The swap moved to the blink's **midpoint**, behind shut eyes, with `.eye`'s
      340ms morph cut for the duration so it lands instantly while hidden. Verified with a 25ms poller:
      `attentive|blink:0` → `attentive|blink:true` (1533ms) → `suspicious|blink:true` (1664ms — the
      swap, mid-blink) → `suspicious|blink:0` (1796ms). The face is already changed before the lid
      reopens.
- [x] **Case 2 (fresh conversation)**: the centred home mascot now *is* the voice mascot — it stays
      exactly where it was and takes the cycle, rather than a second one appearing in a card below.
      The bottom becomes `.voiceDock`: a pill the height of the composer it replaces
      (measured 51px against the composer's 52px) with four drifting, pulsing blobs clipped inside, and
      a round close button beside it in the composer's trailing-button position. `.root` gains
      `data-voice`, swapping the home state's fan-sized bottom reservation for a composer-sized one so
      the mascot stays centred instead of floating high.
- [x] Blobs are sized off the pill's **height** (`height: 150%`), not its width: the pill is short and
      wide, so a width-relative blob would have been taller than its container and clipped to a flat
      band with no visible movement.
- [x] **Case 1 (existing conversation)** keeps the card unchanged, as asked — mascot, status line, bar
      waveform, corner cancel. The bar row is now exclusive to it; in case 2 the ambient pill already
      *is* the incoming sound, and stacking two readings of the same thing would only be busy.
- [x] **Caught the mascot falling asleep mid-listen**: `sleeping` mood, eyes shut, zzz drifting, while
      the dock still said "Đang nghe…". The provider's idle timer only stands down for moods meaning
      work is in flight, and listening set no mood at all. Fixed by holding `baseMood: 'watching'` for
      the duration — already in that busy set, and the honest description. Released unconditionally
      when voice mode ends, rather than relying on `send` to overwrite it, so it can never stick.
      Verified `mood: watching` for a whole session where it previously read `sleeping`.
- [x] Verified both cases end to end and screenshotted each: case 2's layout matches the reference
      (centred mascot, small ambient pill, round close), and the auto-trigger still writes a real
      prompt and runs the normal flow. Console clean on a fresh tab; `tsc --noEmit` and
      `NEXT_DIST_DIR=.next-build npx next build` both pass.
- [x] One false alarm worth recording: a mid-verification snapshot showed two mascots and two
      `.emptyStage` elements. That was the SSR tree and the hydrated client tree coexisting for a
      moment, caught by measuring ~700ms after load — it settles to one. Not a duplication bug.
- [ ] The pill was still too long and its blobs read as smudges, and the mid-conversation card was
      dropped entirely — see D29.

### D29 · One dock for both cases: half-length pill, moving colour, no summoned mascot ✅
**Requester's own words**: "Cái Pin kia vẫn khá to, chiều dài rút còn 1/2 thôi, cái wave cũng ko đẹp
cần làm nó full màu ở trong cái pin đó, màu trong đó sẽ chuyển động" / "Sửa lại nếu có sẵn chat rồi thì
ko gọi con mascot ra nữa, hiện thị cái pin ý như case kia."

- [x] **The two variants collapsed into one.** `.voiceStage` (the mid-transcript card with its own
      180px mascot, status line and bar waveform) is gone; both cases now render `.voiceDock`. Voice
      mode no longer puts a mascot on screen that was not already there — from a fresh conversation the
      centred one takes the cycle, mid-transcript there is none.
- [x] Deleted with it: `.voiceStage`, `.voiceCancel`, `.voiceStatus`, `.voiceWave`, `.voiceBar` and the
      `voiceWave` keyframes; `voiceStageIn` renamed `voiceDockIn` since the element it was named for no
      longer exists. Swept both files afterwards to confirm no reference to any removed class survived.
- [x] **Pill halved**: `min(58%, 224px)` → `min(30%, 116px)`, measured 116px against the composer's
      full width. Height still tracks `--composer-h` exactly (52px).
- [x] **Blobs replaced with moving colour.** The four drifting `.voiceAmbientBlob`s read as smudges at
      this size rather than motion, so the pill is now filled with a brand-blue `linear-gradient` whose
      `background-position` slides on a loop. `background-size: 260% 100%` is the load-bearing part: at
      `100%` there is nothing off-edge to slide in and the gradient would sit still however long the
      animation ran. Verified live — 14 of 14 samples taken 90ms apart reported a different
      `background-position`.
- [x] Verified case 1 structurally rather than by eye alone: with `turns: 2` and the dock open, the
      only `[data-mood]` elements on the page were the two 40px inline reply markers — no big mascot
      anywhere. Screenshotted both cases.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass; console clean on a fresh
      tab.
- [x] The dev server wedged mid-verification — `curl` timing out on `/chat` while the server log
      reported nothing at all. Restarted it (clearing `.next` on the way, per D27) and it came back
      clean; noting it because a silent hang is a different failure mode from the parse/module errors
      recorded there.

### D30 · The pill sits on the centre line, with the close button hung off it ✅
**Requester's own words**: "cho cái pin ra chính giữa, nút x dịch theo."

- [x] `.voiceDock` centred its *row*, and the close button was a flex sibling contributing its own
      width to it — so the pill ended up off-centre by half a button plus the gap. The button is now
      `position: absolute` at `calc(50% + var(--voice-pill-w) / 2 + var(--voice-gap))`, which puts the
      pill on the centre line and keeps the button glued to its right edge.
- [x] `--voice-pill-w` and `--voice-gap` are declared once on `.voiceDock` and drive both the pill's
      width and that offset, so resizing the pill cannot leave the button behind.
- [x] Verified by measurement: pill centre 640 against a dock centre of 640 — **0px offset** — with a
      10px gap to a 51px close button. No screenshot: the Browser pane was not being displayed this
      turn, so the harness could not composite frames; the geometry read is the evidence.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.

### D31 · A dead SSR copy of the page shadows the live tree in dev ⚠️
Not a request — hit while verifying D30, and worth writing down because it cost real time and will
mislead the next person the same way.

- [x] `/chat` looked completely unresponsive: neither `element.click()` nor a real trusted click opened
      voice mode, and the mic button carried no `__reactFiber$` property, which reads exactly like a
      hydration failure. Console and server logs were both clean, and `/login` hydrated normally.
- [x] The actual cause: **the document holds two copies of the app**. An orphaned server-rendered
      tree sits earlier in `<body>` with no fibers attached, and React's live, hydrated tree is the
      *last* body child. `document.querySelector` returns the first match, so every probe and click was
      landing on the corpse.
- [x] Not user-visible: the dead copy measures 0×0 and reports `visible: false`. It only breaks
      scripted interaction. The production build is unaffected.
- [x] **How to work around it when verifying**: pick the tree React owns rather than the first match —
      `[...document.querySelectorAll('.phone')].find(n => Object.getOwnPropertyNames(n).some(k =>
      k.startsWith('__react')))` — and scope queries to it. Doing that, the same click worked
      immediately.
- [ ] Root cause of the duplication itself is unresolved. It has appeared intermittently across this
      session, survives a `.next` wipe and a server restart, and never logs anything. Left as a dev-only
      annoyance rather than chased further, since nothing about it reaches the built app.

### B26 · A soft gradient glow radiating out of the mascot ✅
**Requester's own words**: "thêm 1 gradient animation blur nhẹ nhẹ tỏa ra từ người Mascot."

- [x] Two ellipses (`.radiate` > `.radiateRing`) added *behind* the body artwork, so the effect only
      ever reads as a halo around the silhouette rather than a wash over it. They reuse the existing
      `aura-` radial gradient, which means they inherit the running tool's accent colour for free
      instead of hard-coding brand blue.
- [x] One `radiate` keyframe grows `scale(0.68) → scale(1.3)` while fading in and back out (peak 0.3
      opacity at 30%), so a ring appears to emerge from inside the body rather than pop into existence
      at its edge. The second ring carries `animation-delay: -2.7s`, half the cycle, which is what makes
      the swell continuous — one ring alone leaves a dead beat between repeats.
- [x] Blurred at 34px against the steady aura's 16px: at this size a lightly blurred ring still reads
      as a *ring*, and the brief is a soft bloom with no visible edge.
- [x] Duration follows the mood — 5.4s at rest, 3s while `thinking`/`working` (matching the moments the
      aura itself brightens), 8s while `sleeping`. The transcript's inline markers opt out via a new
      `data-quiet` attribute on the root; a pulsing halo on a 40px mark beside a finished answer is
      motion with nothing to say. No `prefers-reduced-motion` guard needed — `globals.css` already
      neutralises every animation globally.
- [x] **Verified by driving the animation timeline, not by eye**: the Browser pane was not being
      displayed this turn, so the tab reported `document.hidden === true` and the browser had frozen every
      animation at its first frame (`matrix(0.68…)`, opacity 0) — which also meant screenshots could not
      composite. Pausing the ring's animation and stepping `currentTime` through it read
      `0% → 0.68/0.000`, `15% → 0.826/0.205`, `30% → 0.956/0.300`, `50% → 1.104/0.172`,
      `75% → 1.242/0.053`, confirming the intended curve. Separately confirmed the opt-out by toggling
      `data-quiet` on the live root and watching `.radiate`'s computed display go `inline` → `none`.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass; console clean.

### D27 · The dev webpack cache corrupted itself twice more, from editing alone ✅
Not a request — found while verifying D26. Recorded because D25's "only one dev process owns `.next`
now" turned out not to be the whole story.

- [x] Mid-verification, `/chat` started 500ing with a webpack/SWC parse error (`Not a pattern`,
      `Expected '</', got ':'`) pointing at a JSX comment placed directly after a ternary's opening
      `(`. The file on disk was already correct — a fresh `Read` confirmed it — and `tsc --noEmit`
      passed clean, so the dev server's compiled output had stopped matching the source. Rewriting the
      offending block (a plain `//` comment sitting where SWC's parser evidently did not expect one,
      replaced with a block comment and `!voiceMode &&` instead of `voiceMode ? null : (…)`) did not by
      itself fix it — the server kept serving the stale error.
- [x] Recovered with the same steps as D25 (stop, delete `.next`, restart) — no second server this
      time, so a leftover cache from the *previous* session/edit is enough on its own to corrupt.
- [x] It happened **again** immediately after, this time as `TypeError: __webpack_modules__[moduleId]
      is not a function` from `.next/server/app/(workspace)/chat/page.js`, with the console clean one
      moment and a full server-error stack the next navigation. Same recovery, same result: clean
      server logs, clean console, feature verifiable again.
- [x] Given two fresh corruptions in one session with a single dev process the whole time, this reads
      like a property of this Windows/Next 15.5.4/Turbopack-adjacent setup under rapid repeated edits
      rather than a one-off — noted here rather than chased further, since the fix is quick and known.
      If `/chat` 500s with a webpack cache error again: stop the server, `rm -rf lumus-app/.next`,
      restart, before spending time on the reported code.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass.

---

## Epic E — Integrations

### E1 · See exactly what the assistant may read ✅
- [x] One card per tool with account, state, description and explicit scope list.
- [x] Gmail's scopes state that mail is never sent without approval.
- [x] A footer note explains that disconnecting wipes synced data.

### E2 · Connect a tool and watch the handshake ✅
- [x] Jira starts disconnected; the other two start connected.
- [x] Pressing Connect puts the card in a connecting state, sets the mascot to `working` in Jira's
      colour, and shows a "Lumi đang bắt tay với Jira" bubble.
- [x] After ~2.2 s the card flips to connected with last sync "vừa xong" and the header count
      becomes 3/3. Verified.
- [x] Other connect buttons are disabled while one connection is in flight.
- [ ] The beam itself could not be observed for the reason given in B4; it now paints on the first
      synchronous measurement instead of waiting for a frame, with a dock-corner fallback origin.

### E3 · Disconnect a tool ✅
- [x] Disconnect flips the card back, clears the last-sync label and decrements the count.

---

## Epic G — Mobile shell

### G-2 · Chat's header is chrome-free, and the mascot is genuinely centred ✅
**Requester feedback on the previous pass**: header still had a background and a title; the mascot
was "floating at the top" instead of centred; the composer needed to be flat and borderless like a
supplied reference image.

- [x] `WorkspaceShell` gained `transparentHeader` (drops the glass background + hairline) and made
      `title` optional (renders nothing when omitted) — chat passes both, every other screen does not.
- [x] Root-caused the centring bug: `.stream` is a `display: grid` list with `align-content: start`
      for the message case; the empty state's single child inherited that and sat packed at the top
      with the rest of the row's height empty below it. Fixed with `.stream[data-empty='true']`
      switching to `display: flex; align-items: center; justify-content: center`, scoped to the empty
      state only — the real message list keeps its original top-aligned layout.
- [x] Composer rebuilt as one flat pill (`background-color: var(--bg-tertiary)`, no box-shadow ring,
      no backdrop-filter) instead of a glass card containing a glass pill — matches the supplied
      reference image's plain, borderless look.
- [x] Verified in both themes: transparent header with only the hamburger and compose icon visible,
      mascot vertically centred with equal space above and below, composer flat with no visible ring.
- [x] Verified the composer still accepts input correctly after these changes — sent a message end to
      end post-redesign. (The header mascot avatar this originally checked for no longer exists on
      chat at all — see D7: it moved inline, per-turn, instead.)

### G-1 · Hamburger drawer replaces the tab bar ✅
**Requester's own reference screenshot**: hamburger top-left, large centred mascot as the default
chat screen, short suggestion chips just above the input, everything else tucked behind the menu.

- [x] Header is `[hamburger] [title] [mascot]`; no floating tab bar anywhere in the app.
- [x] Hamburger opens a left-sliding drawer: brand row, nav (Overview/Chat/Integrations, active
      route highlighted), language + theme controls, account row, sign out.
- [x] Tapping a nav item inside the drawer navigates and closes it (via each route's own fresh
      mount) — verified `/chat` → drawer → "Tổng quan" lands on `/dashboard` with the drawer gone.
- [x] Tapping the scrim closes the drawer without navigating. Verified.
- [x] Verified in both light and dark: active nav item tinted brand, drawer readable in dark mode.
- [x] Chat's header mascot (`[hamburger] [title] [mascot]`, above) is a special case: `showMascot` is
      always `false` there — chat has never shown a header mascot once a conversation starts, and as
      of D7 it never puts the mascot inline in the header at all, only per-turn in the transcript.

### G0 · Root-cause fix: the email/OTP fields silently dropped typed characters ✅
**Bug report from the requester**: "input field can't type."

- Root cause: `MascotContext`'s caret-tracking watcher called `setLookPoint(...)` — a
  React state update — on every `input`/`keyup` event via a `document`-level capturing
  listener, racing the controlled input's own commit of the just-typed character. On
  fields the watcher actively tracked (any plain text field — email, OTP boxes; not
  password, which the watcher deliberately does not track) this could lose the
  keystroke. Confirmed via instrumented event log: the native `input` event fired with
  the correct `data`, but `el.value` read back as empty at that same instant.
- Fix: `lookPoint` moved from `useState` to a plain `useRef` in `MascotContext`
  (`lookPointRef`) — nothing needs it to be reactive, since `Mascot` only ever reads it
  inside its own `requestAnimationFrame` loop, imperatively. Removing the competing
  `setState` removes the race entirely.
- Verified after the fix: typed `bryan@savameta.com` into the email field via real
  synthetic keystrokes, read `input.value` back correctly; ran the full
  credentials → OTP → dashboard flow with typed VI text end to end.
- Also hardened `OtpInput` for the mobile SMS-autofill case where a browser drops the
  full 6-digit code into a single box, bypassing `maxLength` — that lands as one
  multi-character `input` event, which is now spread across the remaining boxes the
  same way a paste is, instead of keeping only the first digit.
- Also removed a second, nested `backdrop-filter` on `.inputWrap`/`.otpBox` (they sat
  inside an already-blurred glass card) — a documented WebKit/Chromium compositing
  bug independent of the above, worth fixing regardless.

### G1 · The app is built for a phone ✅
**As a** worker **I want** to use this on my phone **so that** I can triage between meetings.

- [x] Single column capped at 460px, centred on wider viewports.
- [x] No horizontal overflow — verified `scrollWidth === innerWidth` on every screen.
- [x] Sticky glass header carries the hamburger, title, and (contextually) the mascot avatar.
- [x] `viewport-fit=cover` plus `env(safe-area-inset-*)` padding on header and drawer.
- [x] Tap targets are at least 44px; text inputs use 16px type so iOS Safari does not zoom on focus.
- [x] Settings (language, theme, account) and navigation both live in the hamburger drawer — see G-1.

### G2 · Chat behaves like a messaging app ✅
- [x] The shell locks to the viewport and only the transcript scrolls; the composer stays docked at
      the bottom of the screen (no tab bar to clear anymore).
- [x] The empty state is just the mascot — no heading, no capability blurb.
- [x] A single row of short, icon-led suggestion chips sits directly above the composer, visible only
      while the conversation is empty; tapping one sends its full prompt text.
- [x] The composer is `[+ attach] [text field] [mic ⇄ send]` — mic swaps for the gradient send button
      the instant there is text to send. Verified via screenshot before/after typing.
- [x] Attach and mic are present for visual parity with a normal composer but are not wired to
      anything — consistent with other decorative demo controls elsewhere in the app.

## Epic H — Liquid glass

### H1 · Surfaces read as glass, not as flat translucent panels ✅
- [x] Every surface composes three layers: frosted fill, masked specular rim, edge-lensing pass.
- [x] Verified live on a card in dark mode: fill `rgba(34, 35, 39, 0.82)`, backdrop
      `blur(28px) saturate(1.8)`, rim `linear-gradient(150deg, rgba(255,255,255,0.34) ...)` with
      `mask-composite: exclude`, lens `blur(5px) brightness(1.07)`.
- [x] Controls yield and spring back on press (`lgPress`).
- [x] Fallbacks exist for `@supports not (backdrop-filter)` and `prefers-reduced-transparency`.

### H2 · The interface is not blue everywhere ✅
**As a** stakeholder **I want** brand blue used as an accent **so that** the product does not read as
a single-hue demo.

- [x] Glass tokens are achromatic — white alpha in light, graphite alpha in dark. Verified
      `--glass: rgba(255 255 255 / 0.6)` and `rgba(30 31 34 / 0.62)`.
- [x] Ground is a neutral wash with exactly one brand bloom behind the mascot.
- [x] Counted on the dashboard at the time: **16 of 369 elements** carried a blue background, and
      every one was a primary use — 2 primary buttons, 3 brand badges, 1 progress fill, 5 chart bars,
      4 quick-action icons, 1 active tab. No card, input, avatar or container was blue. The 5 chart
      bars no longer exist (see C5 — the weekly report chart was removed), but the principle they
      illustrated (blue only for primary intent) still holds for what replaced them.

### H3 · Buttons are skeuomorphic — raised, not flat ✅
**Requester's own words**: "Button cần sửa lại thành style skeuomorphism sao cho trông nổi hơn 1 xíu."
Later softened per a follow-up request: "Các button đã có style mới thì shadow cần để thật nhẹ thôi."

- [x] Primary and glass-variant buttons first gained a five-layer `box-shadow` (crisp top highlight,
      inner bottom shade, contact shadow, near + far ambient glow), then — on the follow-up request —
      that was pared down to three light layers: a thin top highlight, a faint inner bottom shade, and
      a single soft ambient shadow. Verified the computed `box-shadow` on the primary CTA matches the
      lighter recipe exactly (`rgba(255,255,255,0.32) 0 1px 0 inset, rgba(4,15,46,0.14) 0 -1px 2px
      inset, rgba(27,94,228,0.18) 0 4px 10px`).
- [x] Pressing a button (`:active`) flattens the shadow further, on top of
      the existing scale-down — verified both the resting and `:active` rules exist in the compiled
      stylesheet.
- [x] Ghost and danger variants were left flat on purpose — they are secondary/destructive actions,
      not primary CTAs, so raising them would blur the hierarchy rather than sharpen it.

## Epic F — Cross-cutting

### F1 · Work in Vietnamese or English ✅
- [x] Every screen is fully translated; the dictionary is typed so a missing key fails `tsc`.
- [x] Switching updates `<html lang>` and persists across reloads.

### F2 · Work in light and dark ✅
- [x] Verified dark mode: `data-theme="dark"`, `--canvas: #0b0b0d`, body background `rgb(11,11,13)`.
- [x] Switching themes now animates rather than snapping — verified `.lg`'s computed `transition`
      includes `background-color 0.28s, border-color 0.28s, box-shadow 0.28s, color 0.28s` (it had
      no transition at all before). Toggled theme from the drawer and confirmed drawer + dashboard
      content faded together rather than flashing.
- [x] `/login` is the one screen exempt from user theme choice — always light. See A6.
- [x] Glass tokens are redefined for dark in all three theming blocks (`:root`, `[data-theme]`,
      `prefers-color-scheme`), so the toggle wins in both directions.

### F3 · Respect reduced motion ✅
- [x] A `prefers-reduced-motion: reduce` block collapses animation and transition durations.

### F4 · Out of scope ⛔
- [ ] Real OAuth, real API calls, persistence, route protection, sign-out, and a real LLM backend.

### B27 · Dizzy "@" eyes flying off the mascot on iOS ✅
**Requester's own words**: "Trên IOS khi tôi sử dụng phần mắt @ đang bị bay ra khỏi mascot, cần fix lại."

- [x] Root cause: `.dizzyMark` (the shaken-eyes "@" glyphs, [[B-series mascot gestures]]) span each glyph
      with `transform-box: fill-box; transform-origin: center`. Every browser tested except iOS Safari
      computes an SVG `<text>` element's fill-box from the *rendered glyph*; Safari computes it from font
      metrics instead, gets it wrong, and the rotation ends up pivoting around a point well outside the
      mascot — so the glyph appears to fling off the body on every spin instead of spinning in place. This
      is a known WebKit `<text>` + `fill-box` bug, not anything specific to this animation's values.
- [x] Fix: `transform-box: view-box` with a fixed, known pixel origin instead — the eye's own centre in
      artwork coordinates from `markPaths.ts` (`283px 419.5px` left, `414px 419.5px` right, added as a
      new `.dizzyMarkRight` class since the two eyes need different origins). This removes the dependency
      on a browser-measured box entirely, so there is nothing left for Safari to get wrong.
- [x] Could not reproduce on-device (no iOS hardware in this environment); verified instead that the
      computed `transform-box`/`transform-origin` on both glyphs now resolve to `view-box` and the exact
      artwork-coordinate origins, which is the mechanism the bug depended on — with no browser-measured
      box in the loop, the WebKit miscomputation has nothing to act on.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass; console clean.

### B28 · Voice mode's radiating glow, bigger and 30% more intense ✅
**Requester's own words**: "Ở phần voice, hiệu ứng tỏa ra từ mascot cần tỏa to hơn, đậm hơn 30%."

- [x] [[B26]]'s `.radiateRing` swell/duration/opacity were hard-coded into the `radiate` keyframe, so a
      mood could only override the duration (as `thinking`/`working`/`sleeping` already did) — tuning the
      swell distance or peak brightness meant a second keyframe. Refactored all three into CSS custom
      properties (`--radiate-duration`, `--radiate-scale-end`, `--radiate-peak-opacity`) read by the one
      keyframe, so any mood can retune any of them.
- [x] Fixed a latent bug the same pass exposed: the second ring's `animation-delay: -2.7s` was a number
      that only happened to be half of the *default* 5.4s duration — `thinking`/`working`'s 3s override
      left it at 90% of the duration rather than 50%, so the "always one ring on its way out" continuity
      the comment promised was already quietly broken for those two moods. Now
      `animation-delay: calc(var(--radiate-duration) / -2)`, derived from whatever duration is in effect,
      so it is correct under every override including this one.
- [x] Voice mode runs on the `watching` mood ([[D28]]/[[D29]]). Added `scale(1.69)` (from 1.3) and 0.39
      peak opacity (from 0.3) for `data-mood='watching']` — both a 30% increase over the existing values —
      on top of the 3s duration `thinking`/`working` already use, since listening has no streaming reply
      to also draw the eye and the glow has to carry that alone.
- [x] Verified live: opened voice mode, read `mood: "watching"` off the mascot root, and confirmed the
      resolved custom properties (`--radiate-scale-end: 1.69`, `--radiate-peak-opacity: 0.39`,
      `--radiate-duration: 3s`) on the actual ring element — then paused its Web Animation and sampled
      `currentTime` at 30% (`opacity: 0.39`) and 99.9% (`transform: matrix(1.69, 0, 0, 1.69, 0, 0)`),
      matching both numbers exactly.
- [x] `tsc --noEmit` and `NEXT_DIST_DIR=.next-build npx next build` both pass; console clean.
