'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRive } from '@rive-app/react-canvas'
import { useI18n } from '@/lib/i18n/I18nProvider'
import { type BaseMood, type Mood, type OverrideMood, useMascot } from './MascotContext'
import type { EyeExpression } from './markPaths'
import styles from './mascot.module.css'

const LONG_PRESS_MS = 850
const ANGER_MS = 2800

/** Tap the mascot this many times in a row, fast enough, and it shatters. */
const SHATTER_TAPS = 3
const SHATTER_WINDOW_MS = 1400
/** Explode → fall → hold → reassemble. Must match the `shard`/`shatterPop` CSS durations. */
const SHATTER_DURATION_MS = 1700
const SHATTER_PIECES = 12

/** Shake: this many direction reversals inside the window, ignoring small jitter. */
const SHAKE_FLIPS = 3
const SHAKE_WINDOW_MS = 700
const SHAKE_MIN_DX = 6

const RIVE_SRC = '/mascot.riv'

/**
 * The body/eyes/idle-motion that used to live in inline SVG + CSS keyframes
 * (see the sibling `lumus-app` for that version) now live in a Rive asset
 * instead. This component keeps the exact same gesture detection and
 * `MascotContext` wiring as the SVG version — only the render target and the
 * "what does a mood look like" question move into `public/mascot.riv`.
 *
 * The supplied asset (an owl "expression pack" template) exposes no usable
 * State Machine inputs — every `stateMachines[].inputs` in `rive.contents` is
 * empty. What it *does* have is one self-contained pose per named artboard
 * (`"1"`..`"15"`, each with its own idle timeline), so the integration here
 * is an **artboard swap** rather than driving inputs: `ARTBOARD_BY_MOOD` /
 * `ARTBOARD_BY_EXPRESSION` below map this app's mood/expression vocabulary
 * onto whichever artboard name looks closest, and `rive.reset({ artboard })`
 * switches the whole pose when the active one changes. `MAIN`/`Artboard` are
 * flattened preview sheets of the whole set (not a single pose) and `bubble`/
 * `airm ata`/`Bintang biantang` are decorative sub-elements (a balloon, the
 * tear squiggle, the sparkle stars) already composed into the numbered poses
 * — none of the five are used directly.
 *
 * Mapping verified by rendering all 15 poses at 240×240 and reading each one
 * (see `docs/USER-STORIES.md` B17 for the screenshots and the per-artboard
 * description this table was built from):
 *
 *   1  cheering mid-air, eyes shut, wide open-mouth laugh
 *   2  standing, one-eye wink + smile
 *   3  crying, both eyes streaming
 *   4  sunglasses + thumbs-up
 *   5  heart eyes
 *   6  dizzy spiral eyes, swirl lines above the head
 *   7  hands on cheeks, eyes wide, mouth open — shocked
 *   8  furrowed red-flushed brow — angry
 *   9  thought bubble (drumstick) — daydreaming
 *   10 party hat, holding a cupcake
 *   11 calm stance, one wing raised near its chin
 *   12 both wings hugging a heart to its chest
 *   13 plain standing pose, wings at its sides, no prop
 *   14 holding two balloons
 *   15 holding a birthday cake — unused below, near-duplicate of 10/14
 *
 * Not a bespoke Lumi asset — 15 poses cannot cover 24 mood/expression names
 * one-to-one, so a few reuse a pose where no closer match exists (noted
 * inline below). Swap in a purpose-built `.riv` and replace these two
 * tables; nothing else changes. Because a pose is a whole body, not just
 * eyes, `expression` here *replaces* the mood's pose rather than overlaying
 * it the way the CSS eye-shape layer did — the closest available emulation
 * of the SVG version's layering.
 */
const ARTBOARD_BY_MOOD: Record<BaseMood | OverrideMood, string> = {
  idle: '2', // wink + smile — a pleasant resting default
  watching: '11', // calm, one wing raised as if paying attention
  shy: '12', // hugging a heart, bashful
  thinking: '9', // thought bubble
  working: '9', // no "busy/typing" pose exists; reuses thinking's bubble
  sleeping: '6', // no dedicated sleep pose; dizzy/dazed is the closest stand-in
  happy: '14', // actively celebrating, distinct from idle's calmer wink
  angry: '8',
}

const ARTBOARD_BY_EXPRESSION: Record<EyeExpression, string> = {
  neutral: '13', // plain stance, no prop — the blankest pose available
  attentive: '11',
  surprised: '7',
  excited: '5',
  happy: '2',
  laughing: '1',
  angry: '8',
  sad: '3',
  scared: '7', // reuses surprised's hands-on-cheeks shock pose
  suspicious: '4', // sunglasses read as guarded/cool
  confused: '6',
  curious: '9', // reuses thinking's thought bubble
  proud: '10',
  shy: '12',
  unimpressed: '4', // reuses suspicious's sunglasses pose
  sleepy: '6', // reuses confused/sleeping's dizzy pose
}

function artboardFor(mood: Mood, expression: EyeExpression | null): string {
  if (expression) return ARTBOARD_BY_EXPRESSION[expression]
  return ARTBOARD_BY_MOOD[mood]
}

type Shard = {
  id: number
  tx: number
  ty: number
  fall: number
  rot: number
  size: number
  delay: number
  color: string
}

const SHARD_COLORS = [
  'var(--mascot-a1)',
  'var(--mascot-a2)',
  'var(--mascot-b1)',
  'var(--mascot-b2)',
  'var(--mascot-c1)',
  'var(--mascot-c2)',
]

/** A burst of shard vectors, fresh and lightly randomised on every trigger. */
function makeShards(count: number): Shard[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.7
    const distance = 30 + Math.random() * 46
    return {
      id: i,
      tx: Math.cos(angle) * distance,
      ty: Math.sin(angle) * distance,
      fall: 46 + Math.random() * 60,
      rot: (Math.random() - 0.5) * 420,
      size: 6 + Math.random() * 7,
      delay: Math.random() * 70,
      color: SHARD_COLORS[i % SHARD_COLORS.length] as string,
    }
  })
}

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
   * Fires on a plain tap — not on the long-press that turns it angry, and not
   * on the tap that completes the shatter combo. Screens that hang UI off the
   * mascot (the home launcher) pass this; everywhere else omits it and keeps
   * the default happy-reaction-only behaviour.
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
}

export function Mascot({
  size = 160,
  interactive = true,
  bubbleAlign = 'right',
  className,
  onTap,
  onShake,
  expression,
}: MascotProps) {
  const { t } = useI18n()
  const {
    mood,
    speech,
    say,
    pulse,
    reportAnchor,
    expression: liveExpression,
  } = useMascot()

  const rootRef = useRef<HTMLDivElement>(null)
  const [assetMissing, setAssetMissing] = useState(false)

  const activeExpression = liveExpression ?? expression ?? null
  const initialArtboard = useRef(artboardFor(mood, activeExpression)).current
  const currentArtboard = useRef(initialArtboard)

  const { rive, RiveComponent } = useRive({
    src: RIVE_SRC,
    artboard: initialArtboard,
    autoplay: true,
    onLoadError: () => setAssetMissing(true),
  })

  useEffect(() => {
    if (!rive) return
    const next = artboardFor(mood, activeExpression)
    if (next === currentArtboard.current) return
    currentArtboard.current = next
    rive.reset({ artboard: next, autoplay: true })
  }, [rive, mood, activeExpression])

  const [pressed, setPressed] = useState(false)
  const pressTimer = useRef<number | null>(null)
  const angerFired = useRef(false)
  const lastLine = useRef<string>('')

  const [shards, setShards] = useState<Shard[] | null>(null)
  const tapTimes = useRef<number[]>([])
  const shatterActive = useRef(false)

  /** Shake detection: direction reversals while dragging across the mascot. */
  const shakeLastX = useRef<number | null>(null)
  const shakeDir = useRef(0)
  const shakeFlips = useRef<number[]>([])
  const shakeFired = useRef(false)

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

  // --- Press interactions ---------------------------------------------------
  const clearPress = useCallback(() => {
    if (pressTimer.current !== null) {
      window.clearTimeout(pressTimer.current)
      pressTimer.current = null
    }
  }, [])

  useEffect(() => clearPress, [clearPress])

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
      angerFired.current = false
      shakeFired.current = false
      shakeLastX.current = event.clientX
      shakeDir.current = 0
      shakeFlips.current = []
      clearPress()
      pressTimer.current = window.setTimeout(() => {
        angerFired.current = true
        pulse('angry', ANGER_MS)
        speak(t.mascot.angry)
        // A held press is the one interaction worth a haptic tick on mobile.
        navigator.vibrate?.(35)
      }, LONG_PRESS_MS)
    },
    [clearPress, interactive, pulse, speak, t.mascot.angry],
  )

  /**
   * Shake = dragging back and forth across the mascot. Counts direction
   * reversals rather than raw distance, so a slow deliberate drag never
   * qualifies however far it goes, and only movements past `SHAKE_MIN_DX`
   * count so a jittery finger holding still cannot trip it either.
   */
  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive || !onShake || shakeFired.current) return
      const lastX = shakeLastX.current
      if (lastX === null) return

      const dx = event.clientX - lastX
      if (Math.abs(dx) < SHAKE_MIN_DX) return
      shakeLastX.current = event.clientX

      const dir = dx > 0 ? 1 : -1
      if (shakeDir.current !== 0 && dir !== shakeDir.current) {
        const now = performance.now()
        shakeFlips.current = [...shakeFlips.current, now].filter(
          (time) => now - time < SHAKE_WINDOW_MS,
        )
        if (shakeFlips.current.length >= SHAKE_FLIPS) {
          shakeFired.current = true
          shakeFlips.current = []
          // A shake is not a tap or a hold — cancel both so the gesture does
          // not also turn the mascot angry or fire the screen's tap handler.
          clearPress()
          navigator.vibrate?.([10, 30, 10])
          onShake()
        }
      }
      shakeDir.current = dir
    },
    [clearPress, interactive, onShake],
  )

  const triggerShatter = useCallback(() => {
    shatterActive.current = true
    setShards(makeShards(SHATTER_PIECES))
    speak(t.mascot.shatter)
    // Two short buzzes read as "impact then rattle" better than one long one.
    navigator.vibrate?.([15, 40, 25])
    window.setTimeout(() => {
      setShards(null)
      shatterActive.current = false
    }, SHATTER_DURATION_MS)
  }, [speak, t.mascot.shatter])

  const onPointerUp = useCallback(() => {
    if (!interactive) return
    setPressed(false)
    clearPress()
    shakeLastX.current = null
    if (angerFired.current) return
    // A shake already spent this gesture; releasing must not also read as a tap.
    if (shakeFired.current) return

    const now = performance.now()
    tapTimes.current = [...tapTimes.current, now].filter((time) => now - time < SHATTER_WINDOW_MS)

    if (tapTimes.current.length >= SHATTER_TAPS && !shatterActive.current) {
      tapTimes.current = []
      triggerShatter()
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
  }, [clearPress, interactive, onTap, pulse, speak, t.mascot.happy, triggerShatter])

  const onPointerCancel = useCallback(() => {
    setPressed(false)
    clearPress()
  }, [clearPress])

  return (
    <div
      ref={rootRef}
      className={[styles.root, className].filter(Boolean).join(' ')}
      style={{ '--mascot-size': `${size}px` } as React.CSSProperties}
      data-interactive={interactive}
      data-pressed={pressed}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onPointerLeave={onPointerCancel}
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
      {speech ? (
        <div className={styles.bubble} data-align={bubbleAlign} role="status">
          {speech}
        </div>
      ) : null}

      <div className={styles.riveStage} aria-hidden="true">
        {assetMissing ? (
          <div className={styles.rivePlaceholder}>
            mascot.riv missing
            <br />
            drop the asset into public/
          </div>
        ) : (
          <RiveComponent />
        )}
      </div>

      {shards ? (
        <div className={styles.shatterLayer} aria-hidden="true">
          {shards.map((shard) => (
            <span
              key={shard.id}
              className={styles.shard}
              style={
                {
                  '--tx': `${shard.tx}px`,
                  '--ty': `${shard.ty}px`,
                  '--fall': `${shard.fall}px`,
                  '--rot': `${shard.rot}deg`,
                  '--shard-delay': `${shard.delay}ms`,
                  width: `${shard.size}px`,
                  height: `${shard.size}px`,
                  background: shard.color,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}
