'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useI18n } from '@/lib/i18n/I18nProvider'
import { TOOLS } from '@/lib/tools'
import { useMascot } from './MascotContext'
import {
  MARK_EYE,
  MARK_EYE_LEFT_X,
  MARK_EYE_RIGHT_X,
  MASCOT_BODY_SRC,
  MASCOT_VIEWBOX,
  type EyeExpression,
} from './markPaths'
import styles from './mascot.module.css'

const ANGER_MS = 2800

/** Tap the mascot this many times in a row, fast enough, and it gets angry. */
const ANGRY_TAPS = 3
const ANGRY_WINDOW_MS = 1400

/** Shake: this many direction reversals inside the window, ignoring small jitter. */
const SHAKE_FLIPS = 3
const SHAKE_WINDOW_MS = 700
const SHAKE_MIN_DX = 6
const SHAKE_WOBBLE_MS = 520
/**
 * Shake only counts while the pointer stays inside a frame around the mark —
 * this many times its own bounding box, measured from its centre. Straying
 * outside (a drag that wanders off across the screen rather than rattling
 * the mark in place) drops whatever reversal count was building instead of
 * letting a wide swipe register as a shake from anywhere.
 */
const SHAKE_FRAME_SCALE = 1.6
/** How long the eyes stay swapped for "@"s after a shake fires. */
const DIZZY_MS = 1400
/**
 * Minimum gap between two shakes of one continuous gesture. Keeping shaking
 * therefore fires `onShake` about once a second — the flip accumulator is
 * deliberately *not* cleared when one fires, so an ongoing shake already has
 * its reversals banked and trips the next one the instant this expires.
 */
const SHAKE_REARM_MS = 1000

/**
 * How far past the edge a held drag may push the mark, as a share of its own
 * size. Without this the clamp stops when the mark's *edge* meets the screen's,
 * which on a phone leaves barely any travel at all — a 200px mark in a 375px
 * viewport could only move ±87px. Letting most of it overhang means it can be
 * dragged right to the edges of the device, which is the point.
 */
const DRAG_OVERHANG_RATIO = 0.42

function pick<T>(list: readonly T[], previous?: T): T {
  const pool =
    list.length > 1 && previous !== undefined ? list.filter((item) => item !== previous) : list
  return pool[Math.floor(Math.random() * pool.length)] ?? (list[0] as T)
}

export type MascotProps = {
  size?: number
  interactive?: boolean
  bubbleAlign?: 'right' | 'center'
  className?: string
  /**
   * Fires on a plain tap — not on the tap that completes the angry combo
   * (three fast taps in a row). Screens that hang UI off the mascot (the
   * home launcher) pass this; everywhere else omits it and keeps the default
   * happy-reaction-only behaviour.
   */
  onTap?: () => void
  /**
   * Fires when the mascot is shaken — dragged back and forth across it a few
   * times in quick succession. Screens use it to hand back a suggestion; when
   * omitted the gesture is simply not detected.
   */
  onShake?: () => void
  /**
   * Overrides the mood-driven eye shape with one of the 16 named expressions
   * from the eye-shape library (see `EYE_EXPRESSIONS` in `markPaths.ts`).
   * Omit to keep the normal mood-driven look; a transient `express()` from
   * context takes precedence over this, since that is a live reaction while
   * this is a fixed choice by the screen.
   */
  expression?: EyeExpression
  /**
   * Plays a quick shut-and-reopen on top of whatever `expression` is showing,
   * for a screen that is driving the eye shape itself frame by frame (the
   * voice-mode cycle) and wants a blink between states rather than a hard
   * cut. Each of the three expressions that use it has its own keyframes,
   * since a generic blink would need to know that expression's own resting
   * scale/rotate to shut from and reopen into.
   */
  blink?: boolean
  /**
   * Renders as a still identity marker rather than the live character: no
   * speech bubble, and transient expressions from context are ignored so only
   * the mood shows through. For the small inline mascots in a transcript — a
   * bubble there floats over the message above it, and the idle check-in
   * cycling its eyes every few seconds beside a finished answer is movement
   * with nothing to say. The mood is deliberately still honoured, so a turn in
   * flight can still read as `thinking`/`working` next to its own reply.
   */
  quiet?: boolean
}

export function Mascot({
  size = 160,
  interactive = true,
  bubbleAlign = 'right',
  className,
  onTap,
  onShake,
  expression,
  blink = false,
  quiet = false,
}: MascotProps) {
  const { t } = useI18n()
  const {
    mood,
    activeTool,
    speech,
    say,
    pulse,
    reportAnchor,
    expression: liveExpression,
  } = useMascot()

  const uid = useId().replace(/:/g, '')
  const rootRef = useRef<HTMLDivElement>(null)

  const [pressed, setPressed] = useState(false)
  const lastLine = useRef<string>('')

  /** Repeated taps in a row, fast enough, turn the mascot angry (see `ANGRY_TAPS`). */
  const tapTimes = useRef<number[]>([])

  /** Shake detection: direction reversals while dragging across the mascot, only while inside its frame. */
  const [shaking, setShaking] = useState(false)
  const [dizzy, setDizzy] = useState(false)
  const shakeLastX = useRef<number | null>(null)
  const shakeDir = useRef(0)
  const shakeFlips = useRef<number[]>([])
  /**
   * Two separate latches, because a shake now repeats within one gesture:
   * `shakeCooldown` gates the ~1/second cadence and clears itself, while
   * `shookThisPress` lasts the whole press so releasing after a shake is
   * never also read as a tap.
   */
  const shakeCooldown = useRef(false)
  const shookThisPress = useRef(false)
  /**
   * One timer per effect, replaced rather than stacked. Shakes now repeat
   * within a gesture, and a fresh `setTimeout` per shake meant the *first*
   * one's expiry switched the dizzy eyes off while a later shake still had
   * them on — the effect flickered instead of holding for as long as the
   * shaking lasted.
   */
  const dizzyTimer = useRef<number | null>(null)
  const wobbleTimer = useRef<number | null>(null)
  const rearmTimer = useRef<number | null>(null)

  useEffect(
    () => () => {
      for (const timer of [dizzyTimer, wobbleTimer, rearmTimer]) {
        if (timer.current !== null) window.clearTimeout(timer.current)
      }
    },
    [],
  )

  /**
   * A held drag: where the finger started, and how far the mark may travel
   * from its resting place before it would leave the viewport. Measured once
   * per press rather than per move — the mark's own rect is mid-transform
   * while dragging, so re-measuring would feed the clamp its own output.
   */
  const dragOrigin = useRef<{ x: number; y: number } | null>(null)
  const dragBounds = useRef({ left: 0, right: 0, top: 0, bottom: 0 })

  /**
   * Both the offsets and the flag that switches the CSS on are written to the
   * DOM directly rather than through state. `setPressed` would not have
   * committed by the first `pointermove` of a fast gesture, so a state-driven
   * selector would drop the opening frames of every drag — and re-rendering
   * per move is pointless work besides.
   */
  const setDrag = useCallback((x: number, y: number, dragging: boolean) => {
    const el = rootRef.current
    if (!el) return
    el.style.setProperty('--drag-x', `${x}px`)
    el.style.setProperty('--drag-y', `${y}px`)
    if (dragging) el.dataset['dragging'] = 'true'
    else delete el.dataset['dragging']
  }, [])

  // --- Anchor reporting -------------------------------------------------------
  // Live viewport centre, so ConnectionBeam can draw from it; no per-frame
  // work is needed since nothing else tracks the pointer anymore.
  useEffect(() => {
    const measure = () => {
      const el = rootRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      reportAnchor({ x: rect.left + rect.width / 2, y: rect.top + rect.height * 0.55 })
    }

    measure()
    const interval = window.setInterval(measure, 200)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)

    return () => {
      window.clearInterval(interval)
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
      reportAnchor(null)
    }
  }, [reportAnchor])

  const speak = useCallback(
    (lines: readonly string[]) => {
      const line = pick(lines, lastLine.current)
      lastLine.current = line
      say(line)
    },
    [say],
  )

  const onPointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive) return
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // Synthetic or already-released pointers cannot be captured; harmless.
      }
      setPressed(true)
      shookThisPress.current = false
      shakeLastX.current = event.clientX
      shakeDir.current = 0
      shakeFlips.current = []

      dragOrigin.current = { x: event.clientX, y: event.clientY }
      // How far it can travel before any edge of the mark passes the edge of
      // what can actually show it. That is the phone column, not the viewport:
      // the shell clips to `.phone`, so clamping to the window would let a
      // drag run off into a clipped region on any screen wider than the
      // column. On a real phone the two are the same thing.
      const rect = event.currentTarget.getBoundingClientRect()
      const frame =
        event.currentTarget.closest('.phone')?.getBoundingClientRect() ??
        new DOMRect(0, 0, window.innerWidth, window.innerHeight)
      const overhang = size * DRAG_OVERHANG_RATIO
      dragBounds.current = {
        left: frame.left - rect.left - overhang,
        right: frame.right - rect.right + overhang,
        top: frame.top - rect.top - overhang,
        bottom: frame.bottom - rect.bottom + overhang,
      }
      setDrag(0, 0, true)
    },
    [interactive, setDrag, size],
  )

  /**
   * Shake = dragging back and forth across the mascot, held inside a frame
   * around it (`SHAKE_FRAME_SCALE`). Counts direction reversals rather than
   * raw distance, so a slow deliberate drag never qualifies however far it
   * goes, and only movements past `SHAKE_MIN_DX` count so a jittery finger
   * holding still cannot trip it either. Straying outside the frame — a
   * drag that wanders off rather than rattling the mark in place — drops
   * whatever reversal count was building.
   */
  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive) return

      // Follow the finger while held, 1:1 on both axes, clamped only by the
      // viewport edges — separate from shake detection below (which only
      // cares about direction reversals), this is purely the tactile "I'm
      // actually holding it" feedback.
      const origin = dragOrigin.current
      if (origin) {
        const bounds = dragBounds.current
        setDrag(
          Math.max(bounds.left, Math.min(bounds.right, event.clientX - origin.x)),
          Math.max(bounds.top, Math.min(bounds.bottom, event.clientY - origin.y)),
          true,
        )
      }

      if (!onShake) return
      const lastX = shakeLastX.current
      if (lastX === null) return

      const el = rootRef.current
      if (el) {
        const rect = el.getBoundingClientRect()
        const maxDist = Math.max(rect.width, rect.height) * SHAKE_FRAME_SCALE
        const dist = Math.hypot(
          event.clientX - (rect.left + rect.width / 2),
          event.clientY - (rect.top + rect.height / 2),
        )
        if (dist > maxDist) {
          shakeDir.current = 0
          shakeFlips.current = []
          shakeLastX.current = event.clientX
          return
        }
      }

      const dx = event.clientX - lastX
      if (Math.abs(dx) < SHAKE_MIN_DX) return
      shakeLastX.current = event.clientX

      const dir = dx > 0 ? 1 : -1
      if (shakeDir.current !== 0 && dir !== shakeDir.current) {
        const now = performance.now()
        shakeFlips.current = [...shakeFlips.current, now].filter(
          (time) => now - time < SHAKE_WINDOW_MS,
        )
        // The cooldown gates *firing*, not counting — reversals keep banking
        // while it runs, so a gesture that never stops shaking trips the next
        // shake the instant it lifts. Gating the count instead cost an extra
        // 3 flips (~400ms) per chip on top of the interval.
        if (shakeFlips.current.length >= SHAKE_FLIPS && !shakeCooldown.current) {
          shookThisPress.current = true
          // The accumulator is deliberately left alone, for the same reason.
          shakeCooldown.current = true
          if (rearmTimer.current !== null) window.clearTimeout(rearmTimer.current)
          rearmTimer.current = window.setTimeout(() => {
            shakeCooldown.current = false
          }, SHAKE_REARM_MS)

          setShaking(true)
          if (wobbleTimer.current !== null) window.clearTimeout(wobbleTimer.current)
          wobbleTimer.current = window.setTimeout(() => setShaking(false), SHAKE_WOBBLE_MS)

          // Each shake pushes the dizzy window out rather than queueing its own
          // expiry, so the eyes keep spinning for as long as the shaking goes on
          // and settle a beat after it stops.
          setDizzy(true)
          if (dizzyTimer.current !== null) window.clearTimeout(dizzyTimer.current)
          dizzyTimer.current = window.setTimeout(() => setDizzy(false), DIZZY_MS)

          navigator.vibrate?.([10, 30, 10])
          onShake()
        }
      }
      shakeDir.current = dir
    },
    [interactive, onShake, setDrag],
  )

  const triggerAngry = useCallback(() => {
    pulse('angry', ANGER_MS)
    speak(t.mascot.angry)
    navigator.vibrate?.(35)
  }, [pulse, speak, t.mascot.angry])

  const onPointerUp = useCallback(() => {
    if (!interactive) return
    setPressed(false)
    shakeLastX.current = null
    dragOrigin.current = null
    setDrag(0, 0, false)
    // A shake already spent this gesture; releasing must not also read as a tap.
    if (shookThisPress.current) return

    const now = performance.now()
    tapTimes.current = [...tapTimes.current, now].filter((time) => now - time < ANGRY_WINDOW_MS)

    if (tapTimes.current.length >= ANGRY_TAPS) {
      tapTimes.current = []
      triggerAngry()
      return
    }

    // A screen that owns the tap also owns the mood and the bubble — firing the
    // default happy blip here would stomp on a sustained mood it set on purpose.
    if (onTap) {
      onTap()
      return
    }

    pulse('happy', 1500)
    speak(t.mascot.happy)
  }, [interactive, onTap, pulse, setDrag, speak, t.mascot.happy, triggerAngry])

  const onPointerCancel = useCallback(() => {
    setPressed(false)
    dragOrigin.current = null
    setDrag(0, 0, false)
  }, [setDrag])

  const accent = activeTool ? TOOLS[activeTool].accent : undefined

  return (
    <div
      ref={rootRef}
      className={[styles.root, className].filter(Boolean).join(' ')}
      style={
        {
          '--mascot-size': `${size}px`,
          ...(accent ? { '--tool-accent': accent } : {}),
        } as React.CSSProperties
      }
      data-mood={mood}
      data-expression={quiet ? expression : liveExpression ?? expression}
      data-pressed={pressed}
      data-interactive={interactive}
      data-shaking={shaking || undefined}
      data-dizzy={dizzy || undefined}
      data-blinking={blink || undefined}
      data-quiet={quiet || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      // No `onPointerLeave`: the mark translates out from under the finger
      // while being dragged, and a leave firing mid-gesture would cancel the
      // drag and snap it home. Pointer capture keeps the events coming here,
      // and up/cancel already cover every way a gesture can end.
      onPointerCancel={onPointerCancel}
      role={interactive ? 'button' : 'img'}
      tabIndex={interactive ? 0 : undefined}
      aria-label={`${t.mascot.name} — ${mood}`}
      onKeyDown={(event) => {
        if (!interactive) return
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          if (onTap) {
            onTap()
            return
          }
          pulse('happy', 1500)
          speak(t.mascot.happy)
        }
      }}
    >
      {speech && !quiet ? (
        <div className={styles.bubble} data-align={bubbleAlign} role="status">
          {speech}
        </div>
      ) : null}

      <svg className={styles.svg} viewBox={MASCOT_VIEWBOX} fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={`aura-${uid}`} cx="50%" cy="55%" r="52%">
            <stop offset="0%" stopColor="var(--tool-accent, var(--mascot-c2))" stopOpacity="0.85" />
            <stop offset="100%" stopColor="var(--tool-accent, var(--mascot-c2))" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={`sheen-${uid}`} x1="0" y1="0" x2="1" y2="0.6">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>

          {/* One speech-bubble outline, reused by the three drifting `thinking`
              bubbles below. Rounded body plus a tail at the bottom-left, so it
              reads as a chat bubble rather than a blob at small sizes. */}
          <path
            id={`thinkBubble-${uid}`}
            d="M16 0 H54 A16 16 0 0 1 70 16 V35 A16 16 0 0 1 54 51 H34 L8 72 L18 51 H16 A16 16 0 0 1 0 35 V16 A16 16 0 0 1 16 0 Z"
          />

          <filter id={`eyeGlowInner-${uid}`} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="16" />
          </filter>
          <filter id={`eyeGlowOuter-${uid}`} x="-160%" y="-160%" width="420%" height="420%">
            <feGaussianBlur stdDeviation="34" />
          </filter>

          {/* Confines the sheen streak and the angry tint to the body art's own
              silhouette — a raster cutout has no path to clip to, so this masks
              by the image's alpha channel instead. */}
          <mask id={`body-mask-${uid}`} maskUnits="userSpaceOnUse" x="0" y="0" width="732" height="732">
            <image href={MASCOT_BODY_SRC} x="0" y="0" width="732" height="732" />
          </mask>
        </defs>

        {/* Three nested transform layers, one property each, so none of them
            can clobber another: `.drag` carries the held-drag offset, `.float`
            the idle bob, `.react` the press squash and every mood animation. */}
        <g className={styles.drag}>
          <g className={styles.float}>
            <g className={styles.react}>
            {/* A soft glow swelling outward from the body on a slow loop —
                the mark reads as lit from within rather than pasted on. Two
                rings on one keyframe, offset by half its duration, so the
                swell is continuous instead of a single pulse with a gap after
                it. Behind the artwork, so it only ever shows as a halo around
                the silhouette. Reuses the aura gradient, which means it also
                picks up the running tool's colour for free. */}
            <g className={styles.radiate}>
              <ellipse
                className={styles.radiateRing}
                cx="366"
                cy="366"
                rx="330"
                ry="326"
                fill={`url(#aura-${uid})`}
              />
              <ellipse
                className={styles.radiateRing}
                cx="366"
                cy="366"
                rx="330"
                ry="326"
                fill={`url(#aura-${uid})`}
              />
            </g>

            <ellipse
              className={styles.aura}
              cx="366"
              cy="366"
              rx="370"
              ry="365"
              fill={`url(#aura-${uid})`}
            />

            {/* Body — the supplied reference artwork, not a vector path. */}
            <image href={MASCOT_BODY_SRC} x="0" y="0" width="732" height="732" />

            <g mask={`url(#body-mask-${uid})`}>
              <g transform="rotate(18 366 366)">
                <rect
                  className={styles.sheen}
                  x="278"
                  y="-144"
                  width="211"
                  height="1008"
                  fill={`url(#sheen-${uid})`}
                />
              </g>
              <rect className={styles.tint} x="0" y="0" width="732" height="732" fill="#f04438" />
            </g>

            {/* Eyes — capsule shaped, layered for a neon glow: a wide saturated
                halo, a tighter white-cyan glow, the solid white core, and a
                thin bright rim. Three nested groups, one transform each, so
                none can clobber another: `.eye` carries the mood/expression
                pose, `.eyeBlink` the shut-and-reopen, `.eyeWander` the
                continuous idle drift. */}
            <g className={styles.eye}>
              <g className={styles.eyeBlink}>
              <g className={styles.eyeWander}>
                <rect
                  x={MARK_EYE_LEFT_X}
                  y={MARK_EYE.y}
                  width={MARK_EYE.w}
                  height={MARK_EYE.h}
                  rx={MARK_EYE.r}
                  fill="var(--mascot-eye-neon)"
                  filter={`url(#eyeGlowOuter-${uid})`}
                />
                <rect
                  x={MARK_EYE_LEFT_X}
                  y={MARK_EYE.y}
                  width={MARK_EYE.w}
                  height={MARK_EYE.h}
                  rx={MARK_EYE.r}
                  fill="var(--mascot-eye-glow)"
                  filter={`url(#eyeGlowInner-${uid})`}
                />
                <rect
                  x={MARK_EYE_LEFT_X}
                  y={MARK_EYE.y}
                  width={MARK_EYE.w}
                  height={MARK_EYE.h}
                  rx={MARK_EYE.r}
                  fill="var(--mascot-eye)"
                />
              </g>
              </g>
              <path className={styles.lids} d="M259 420 Q283 442 307 420" />
            </g>

            <g className={`${styles.eye} ${styles.eyeRight}`}>
              <g className={styles.eyeBlink}>
              <g className={styles.eyeWander}>
                <rect
                  x={MARK_EYE_RIGHT_X}
                  y={MARK_EYE.y}
                  width={MARK_EYE.w}
                  height={MARK_EYE.h}
                  rx={MARK_EYE.r}
                  fill="var(--mascot-eye-neon)"
                  filter={`url(#eyeGlowOuter-${uid})`}
                />
                <rect
                  x={MARK_EYE_RIGHT_X}
                  y={MARK_EYE.y}
                  width={MARK_EYE.w}
                  height={MARK_EYE.h}
                  rx={MARK_EYE.r}
                  fill="var(--mascot-eye-glow)"
                  filter={`url(#eyeGlowInner-${uid})`}
                />
                <rect
                  x={MARK_EYE_RIGHT_X}
                  y={MARK_EYE.y}
                  width={MARK_EYE.w}
                  height={MARK_EYE.h}
                  rx={MARK_EYE.r}
                  fill="var(--mascot-eye)"
                />
              </g>
              </g>
              <path className={styles.lids} d="M390 420 Q414 442 438 420" />
            </g>

            {/* Shutters slide in over the eyes on secret fields */}
            <rect
              className={`${styles.shutter} ${styles.shutterLeft}`}
              x="232"
              y="393"
              width="102"
              height="54"
              rx="27"
              fill="#5ca6fb"
              stroke="rgba(255,255,255,0.55)"
              strokeWidth="4"
            />
            <rect
              className={`${styles.shutter} ${styles.shutterRight}`}
              x="363"
              y="393"
              width="102"
              height="54"
              rx="27"
              fill="#5ca6fb"
              stroke="rgba(255,255,255,0.55)"
              strokeWidth="4"
            />

            {/* Thinking: chat bubbles drifting up off the head, one after
                another. Anchored up and to the right of the apex rather than
                straight above it — the bubbles carry the same brand blue as
                the body, so a stream crossing the body tip would vanish into
                it.

                Each `<g>` holds the placement as an SVG attribute and the
                `<use>` inside carries the CSS animation: CSS `transform`
                *replaces* the presentation attribute rather than composing
                with it, so animating the element the attribute sits on would
                snap it back to the origin. */}
            <g className={styles.thinkBubbles}>
              <g transform="translate(398 58)">
                <use className={styles.thinkBubble} href={`#thinkBubble-${uid}`} />
              </g>
              <g transform="translate(424 50)">
                <use className={styles.thinkBubble} href={`#thinkBubble-${uid}`} />
              </g>
              <g transform="translate(450 42)">
                <use className={styles.thinkBubble} href={`#thinkBubble-${uid}`} />
              </g>
            </g>

            {/* Working orbit */}
            <g className={styles.orbit}>
              <circle className={styles.orbitDot} cx="366" cy="-20" r="22" />
              <circle className={styles.orbitDot} cx="366" cy="762" r="14" opacity="0.5" />
            </g>

            {/* Anger steam */}
            <circle className={styles.steam} cx="221" cy="250" r="21" />
            <circle className={styles.steam} cx="576" cy="163" r="25" />
            <circle className={styles.steam} cx="394" cy="86" r="19" />

            {/* Happy sparkles, rising around the mark */}
            <circle className={styles.sparkle} cx="182" cy="422" r="17" />
            <circle className={styles.sparkle} cx="624" cy="346" r="20" />
            <circle className={styles.sparkle} cx="269" cy="163" r="14" />
            <circle className={styles.sparkle} cx="557" cy="106" r="16" />

            {/* Sleep */}
            <text className={styles.zzz} x="566" y="250">
              z
            </text>
            <text className={styles.zzz} x="624" y="182">
              z
            </text>

            {/* Dizzy: shaken hard enough — the eyes themselves become
                spinning "@" glyphs, replacing (not floating over) the normal
                capsule eyes for as long as it lasts. A local, self-contained
                reaction (like the shake wobble above), not routed through
                the mood/expression context, since it belongs to the gesture
                rather than the app's state. `stunned` reuses the same two
                glyphs and additionally swings the pair around the face,
                which is why the group is one `<g>` and not two loose texts. */}
            <g className={styles.dizzyEyes}>
              <text
                className={styles.dizzyMark}
                x={MARK_EYE_LEFT_X + MARK_EYE.w / 2}
                y={MARK_EYE.y + MARK_EYE.h / 2}
                textAnchor="middle"
                dominantBaseline="central"
              >
                @
              </text>
              <text
                className={`${styles.dizzyMark} ${styles.dizzyMarkRight}`}
                x={MARK_EYE_RIGHT_X + MARK_EYE.w / 2}
                y={MARK_EYE.y + MARK_EYE.h / 2}
                textAnchor="middle"
                dominantBaseline="central"
              >
                @
              </text>
            </g>
            </g>
          </g>
        </g>
      </svg>
    </div>
  )
}
