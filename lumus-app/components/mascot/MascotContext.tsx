'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import type { ToolKey } from '@/lib/tools'
import { useI18n } from '@/lib/i18n/I18nProvider'
import type { EyeExpression } from './markPaths'

/** How long Lumi goes untouched before dozing off. */
const IDLE_SLEEP_MS = 10000
/** While idle and not yet asleep, how often the check-in face changes. */
const IDLE_CYCLE_MS = 3000
/**
 * The faces Lumi cycles through while checking whether anyone's still there.
 * Exported so a screen that wants to nudge the same cycle by hand (a mascot
 * tap, say) advances through the same three faces rather than a second list.
 */
export const IDLE_CYCLE_EXPRESSIONS: readonly EyeExpression[] = [
  'neutral',
  'attentive',
  'unimpressed',
]

/**
 * Moods split into two layers:
 *  - base:     driven by what the app is doing (idle, watching a field, working)
 *  - override: a short-lived reaction (happy, angry) that wins while it lasts
 */
export const BASE_MOODS = ['idle', 'watching', 'shy', 'thinking', 'working', 'sleeping'] as const
export const OVERRIDE_MOODS = ['happy', 'angry'] as const

export type BaseMood = (typeof BASE_MOODS)[number]
export type OverrideMood = (typeof OVERRIDE_MOODS)[number]
export type Mood = BaseMood | OverrideMood

export type LookPoint = { x: number; y: number }

type MascotValue = {
  mood: Mood
  baseMood: BaseMood
  setBaseMood: (mood: BaseMood) => void
  /**
   * Show a reaction for `ms`, then fall back to the base mood. Pass `null` to
   * hold the reaction until something else changes it — used by screens whose
   * whole point is a sustained mood, rather than a blip on interaction.
   */
  pulse: (mood: OverrideMood, ms?: number | null) => void
  /** Drop the reaction now and fall back to the base mood — the release valve for a held `pulse`. */
  clearOverride: () => void
  /**
   * A transient eye shape from the 16-state library, layered over whatever
   * mood is running. This is the cheap way to give a one-off reaction its own
   * face (`laughing` for a combo, `confused` when a tool stalls) without
   * minting a whole new mood: the library's CSS already exists, and because
   * it keys off `data-expression` it wins over the mood's own eye rule on
   * source order while leaving the body — bob, tint, sparkles — to the mood.
   */
  expression: EyeExpression | null
  /** Show one library expression for `ms`; `null` holds it until cleared. */
  express: (expression: EyeExpression | null, ms?: number | null) => void
  activeTool: ToolKey | null
  setActiveTool: (tool: ToolKey | null) => void
  speech: string | null
  /** Show a speech bubble for `ms`; `null` keeps it up until replaced or cleared. */
  say: (line: string | null, ms?: number | null) => void
  /** Live viewport centre of the rendered mascot — used to draw connection beams. */
  anchorRef: React.RefObject<LookPoint | null>
  reportAnchor: (point: LookPoint | null) => void
}

const MascotContext = createContext<MascotValue | null>(null)

const SECRET_TYPES = new Set(['password'])

function isSecretField(el: Element): boolean {
  if (!(el instanceof HTMLInputElement)) return false
  if (SECRET_TYPES.has(el.type)) return true
  return el.dataset['secret'] === 'true'
}

function isTextField(el: Element): el is HTMLInputElement | HTMLTextAreaElement {
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement
}

export function MascotProvider({
  children,
  /**
   * Off for previews that drive `baseMood`/`expression` directly to hold one
   * state on screen (the mascot gallery) — the check-in cycle below writes to
   * the same `expression` state every few seconds and would fight a state
   * the caller means to keep fixed.
   */
  idleCheckIn = true,
}: {
  children: ReactNode
  idleCheckIn?: boolean
}) {
  const { t } = useI18n()
  const [baseMood, setBaseMoodState] = useState<BaseMood>('idle')
  const [override, setOverride] = useState<OverrideMood | null>(null)
  const [activeTool, setActiveTool] = useState<ToolKey | null>(null)
  const [speech, setSpeech] = useState<string | null>(null)
  const [expression, setExpression] = useState<EyeExpression | null>(null)

  const anchorRef = useRef<LookPoint | null>(null)
  const overrideTimer = useRef<number | null>(null)
  const speechTimer = useRef<number | null>(null)
  const expressionTimer = useRef<number | null>(null)
  /** Base mood the focus watcher owns, so app-driven moods are not clobbered. */
  const focusOwned = useRef(false)
  /**
   * The current base mood mirrored into a ref, so the idle timer can read it
   * without the effect re-arming — and so resetting the countdown — every time
   * the mood changes.
   */
  const baseMoodRef = useRef<BaseMood>(baseMood)
  baseMoodRef.current = baseMood
  /** True only while the idle timer is the reason the mascot is `sleeping`. */
  const asleepRef = useRef(false)
  /** Moods that mean work is in flight; never doze off out of one of these. */
  const busyMoodsRef = useRef<ReadonlySet<BaseMood>>(
    new Set<BaseMood>(['thinking', 'working', 'watching', 'shy']),
  )

  const setBaseMood = useCallback((mood: BaseMood) => {
    focusOwned.current = false
    setBaseMoodState(mood)
  }, [])

  const pulse = useCallback((mood: OverrideMood, ms: number | null = 1600) => {
    if (overrideTimer.current !== null) window.clearTimeout(overrideTimer.current)
    overrideTimer.current = null
    setOverride(mood)
    if (ms === null) return
    overrideTimer.current = window.setTimeout(() => {
      setOverride(null)
      overrideTimer.current = null
    }, ms)
  }, [])

  const clearOverride = useCallback(() => {
    if (overrideTimer.current !== null) window.clearTimeout(overrideTimer.current)
    overrideTimer.current = null
    setOverride(null)
  }, [])

  const express = useCallback((next: EyeExpression | null, ms: number | null = 1600) => {
    if (expressionTimer.current !== null) window.clearTimeout(expressionTimer.current)
    expressionTimer.current = null
    setExpression(next)
    if (next === null || ms === null) return
    expressionTimer.current = window.setTimeout(() => {
      setExpression(null)
      expressionTimer.current = null
    }, ms)
  }, [])

  const say = useCallback((line: string | null, ms: number | null = 2200) => {
    if (speechTimer.current !== null) window.clearTimeout(speechTimer.current)
    speechTimer.current = null
    setSpeech(line)
    if (line === null || ms === null) return
    speechTimer.current = window.setTimeout(() => {
      setSpeech(null)
      speechTimer.current = null
    }, ms)
  }, [])

  const reportAnchor = useCallback((point: LookPoint | null) => {
    anchorRef.current = point
  }, [])

  useEffect(
    () => () => {
      if (overrideTimer.current !== null) window.clearTimeout(overrideTimer.current)
      if (speechTimer.current !== null) window.clearTimeout(speechTimer.current)
      if (expressionTimer.current !== null) window.clearTimeout(expressionTimer.current)
    },
    [],
  )

  // --- Focus watcher: the mascot reacts to whatever field you are in ---------
  useEffect(() => {
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return

      if (isSecretField(target)) {
        focusOwned.current = true
        setBaseMoodState('shy')
        return
      }

      if (isTextField(target)) {
        focusOwned.current = true
        setBaseMoodState('watching')
        return
      }

      if (focusOwned.current) {
        focusOwned.current = false
        setBaseMoodState('idle')
      }
    }

    const onFocusOut = () => {
      // Let the next focusin (if any) win before falling back to idle.
      window.setTimeout(() => {
        const active = document.activeElement
        if (active && (isSecretField(active) || isTextField(active))) return
        if (!focusOwned.current) return
        focusOwned.current = false
        setBaseMoodState('idle')
      }, 0)
    }

    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('focusout', onFocusOut)

    return () => {
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('focusout', onFocusOut)
    }
  }, [])

  // --- Idle: Lumi checks in, then dozes off when left alone ------------------
  // Registered from the provider rather than a screen so every route gets it.
  // While idle Lumi cycles through a few "still there?" faces every few
  // seconds with an occasional line, then — genuinely unanswered — falls
  // asleep. Falling asleep is a base-mood change, not an expression:
  // `sleeping` already owns a whole look (eyes shut, lids, drifting zzz,
  // slower float), so the cycling expression is cleared first.
  //
  // Only ever touches the mood/expression it set itself, so a screen that is
  // mid-request (`thinking`/`working`) is never yanked awake or put under.
  useEffect(() => {
    if (!idleCheckIn) return

    let sleepTimer = 0
    let cycleTimer = 0
    let cycleIndex = 0

    const stopCycle = () => {
      window.clearInterval(cycleTimer)
      cycleTimer = 0
    }

    const wake = () => {
      stopCycle()
      setExpression(null)
      if (!asleepRef.current) return
      asleepRef.current = false
      setBaseMoodState('idle')
    }

    const startCycle = () => {
      cycleIndex = 0
      setExpression(IDLE_CYCLE_EXPRESSIONS[0] ?? null)
      say(t.mascot.idle[Math.floor(Math.random() * t.mascot.idle.length)] ?? null)
      cycleTimer = window.setInterval(() => {
        // Re-checked every tick, not only when the cycle is armed: a request
        // started *after* arming would otherwise keep having its thinking
        // squint overwritten by a check-in face every few seconds.
        if (busyMoodsRef.current.has(baseMoodRef.current)) return
        cycleIndex = (cycleIndex + 1) % IDLE_CYCLE_EXPRESSIONS.length
        setExpression(IDLE_CYCLE_EXPRESSIONS[cycleIndex] ?? null)
      }, IDLE_CYCLE_MS)
    }

    const arm = () => {
      window.clearTimeout(sleepTimer)
      stopCycle()
      if (busyMoodsRef.current.has(baseMoodRef.current)) return

      startCycle()
      sleepTimer = window.setTimeout(() => {
        if (busyMoodsRef.current.has(baseMoodRef.current)) return
        stopCycle()
        setExpression(null)
        asleepRef.current = true
        setBaseMoodState('sleeping')
      }, IDLE_SLEEP_MS)
    }

    const onActivity = () => {
      wake()
      arm()
    }

    arm()
    document.addEventListener('pointerdown', onActivity)
    document.addEventListener('keydown', onActivity)

    return () => {
      window.clearTimeout(sleepTimer)
      stopCycle()
      document.removeEventListener('pointerdown', onActivity)
      document.removeEventListener('keydown', onActivity)
    }
  }, [idleCheckIn, say, t.mascot.idle])

  const value = useMemo<MascotValue>(
    () => ({
      mood: override ?? baseMood,
      baseMood,
      setBaseMood,
      pulse,
      clearOverride,
      expression,
      express,
      activeTool,
      setActiveTool,
      speech,
      say,
      anchorRef,
      reportAnchor,
    }),
    [
      override,
      baseMood,
      setBaseMood,
      pulse,
      clearOverride,
      expression,
      express,
      activeTool,
      speech,
      say,
      reportAnchor,
    ],
  )

  return <MascotContext.Provider value={value}>{children}</MascotContext.Provider>
}

export function useMascot(): MascotValue {
  const ctx = useContext(MascotContext)
  if (!ctx) throw new Error('useMascot must be used inside <MascotProvider>')
  return ctx
}
