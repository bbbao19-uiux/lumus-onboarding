'use client'

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useSearchParams } from 'next/navigation'
import { GlassButton } from '@/components/glass/Glass'
import { WorkspaceShell } from '@/components/shell/WorkspaceShell'
import { Mascot } from '@/components/mascot/Mascot'
import { IDLE_CYCLE_EXPRESSIONS, useMascot } from '@/components/mascot/MascotContext'
import { useI18n } from '@/lib/i18n/I18nProvider'
import { CalendarIcon, GmailIcon, JiraIcon, TOOLS } from '@/lib/tools'
import { localize } from '@/lib/mock/data'
import { matchIntent, type MeetingProposal, type ToolRun } from '@/lib/mock/chatScript'
import { RichText } from './RichText'
import { ToolCallCard, type ToolStatus } from './ToolCallCard'
import styles from './chat.module.css'

type UserTurn = { id: string; role: 'user'; text: string }

type AssistantTurn = {
  id: string
  role: 'assistant'
  tools: Array<{ run: ToolRun; status: ToolStatus }>
  text: string
  streaming: boolean
  proposal?: MeetingProposal
  eventCreated: boolean
}

type Turn = UserTurn | AssistantTurn

const STREAM_CHUNK = 7
const STREAM_TICK_MS = 16
/** Held long enough to actually see the mascot's thinking squint and bubbles. */
const THINK_BEFORE_TOOLS_MS = 2200
const THINK_AFTER_TOOLS_MS = 1100

/**
 * How long the big home-screen mascot stays in `thinking` before the transcript
 * takes over. The point is to actually watch the chat bubbles drift for a beat
 * rather than have the mascot shrink away the instant an action is tapped.
 */
const HOME_THINK_MS = 4500
/** The shrink-away that bridges the big mascot and the transcript's small one. */
const HOME_SHRINK_MS = 280

/**
 * A tool still running after this long gets an "this is taking a while" beat
 * from the mascot. Sits above the quick calls (800–1300ms) and below the slow
 * ones (1400–1500ms), so it fires on the genuinely slow ones only.
 */
const SLOW_TOOL_MS = 1350

/** How long the mascot stays angry after being shaken out of its last action. */
const ANGRY_SHAKE_MS = 2800

/**
 * How long a shaken-loose card takes to fall from the mascot down into the
 * fan. Comfortably inside the ~1s shake cadence, so one lands before the next
 * shake sets another off.
 */
const DROP_FLIGHT_MS = 520

/** The eye-shape library states voice mode cycles through, in order, forever. */
const VOICE_EXPRESSIONS = ['attentive', 'suspicious', 'curious'] as const
/** How long each face in the voice cycle is held before it blinks and moves on. */
const VOICE_HOLD_MS = 1500
/** Must match the `voiceBlink` keyframes' duration in `mascot.module.css`. */
const VOICE_BLINK_MS = 260
/**
 * This is a mockup with nothing actually listening: after a random pause in
 * this range, voice mode ends on its own and hands back one of the quick
 * actions, exactly as if it had been heard.
 */
const VOICE_TRIGGER_MIN_MS = 6000
const VOICE_TRIGGER_MAX_MS = 7000

const pickLine = (lines: readonly string[]) =>
  lines[Math.floor(Math.random() * lines.length)] ?? ''

function SparkIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" aria-hidden="true">
      <path
        d="M12 3.5c1.3 3.1 2 3.8 5.1 5.1-3.1 1.3-3.8 2-5.1 5.1-1.3-3.1-2-3.8-5.1-5.1 3.1-1.3 3.8-2 5.1-5.1Z"
        fill="currentColor"
      />
      <circle cx="17" cy="17" r="2.2" fill="currentColor" opacity="0.65" />
    </svg>
  )
}

function DocIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true">
      <path
        d="M6.5 3.5h7.4L18.5 8v11a1.5 1.5 0 0 1-1.5 1.5H6.5A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1.5-1.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M13.6 3.6V8h4.6" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M8 12.5h8M8 16h5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function ImageIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true">
      <rect x="3" y="4.5" width="18" height="15" rx="3" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="8.3" cy="9.3" r="1.6" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M4 17.5 9 12l3.2 3.2L16 11l4 4.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function ComposeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M13.6 6.4l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <rect x="9" y="2.5" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true">
      <path
        d="M5 12h13M13 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function StopIcon() {
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="4" fill="currentColor" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true">
      <path
        d="M6 6l12 12M18 6 6 18"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  )
}

/**
 * The always-on text composer, docked to the bottom of the screen in both the
 * home state and the transcript. Its trailing button reads the turn's phase —
 * mic while empty, send once there is a draft, stop while a reply is running —
 * rather than being a fourth, separately-tracked mode.
 */
function Composer({
  value,
  onChange,
  onSubmit,
  busy,
  onStop,
  onFocus,
  onBlur,
  onVoice,
}: {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  busy: boolean
  onStop: () => void
  onFocus: () => void
  onBlur: () => void
  onVoice: () => void
}) {
  const { t } = useI18n()
  const trailing = busy ? 'stop' : value.trim() ? 'send' : 'voice'

  return (
    <div className={`${styles.composer} lg lgThick`}>
      <button type="button" className={`${styles.composerIcon} lgPress`} aria-label={t.chat.composerAttach}>
        <PlusIcon />
      </button>
      <input
        className={styles.composerInput}
        value={value}
        placeholder={t.chat.composerPlaceholder}
        onChange={(event) => onChange(event.target.value)}
        onFocus={onFocus}
        onBlur={onBlur}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return
          event.preventDefault()
          onSubmit()
        }}
      />
      <button
        type="button"
        className={`${styles.composerIcon} lgPress`}
        data-variant={trailing}
        aria-label={
          trailing === 'stop' ? t.chat.composerStop : trailing === 'send' ? t.chat.composerSend : t.chat.composerVoice
        }
        onClick={trailing === 'stop' ? onStop : trailing === 'send' ? onSubmit : onVoice}
      >
        {trailing === 'stop' ? <StopIcon /> : trailing === 'send' ? <SendIcon /> : <MicIcon />}
      </button>
    </div>
  )
}

function ChatView() {
  const { t, locale } = useI18n()
  const { setBaseMood, setActiveTool, pulse, say, express, anchorRef } = useMascot()
  const searchParams = useSearchParams()

  const [turns, setTurns] = useState<Turn[]>([])
  const [busy, setBusy] = useState(false)
  /**
   * How many of the action chips are out, rather than a plain open/closed
   * flag: a tap still shows the lot at once, but a shake hands them over one
   * at a time, so the fan needs to describe a count and not a boolean.
   */
  const [revealed, setRevealed] = useState(0)
  /**
   * `all` for a tap (everything drops together, staggered); `step` for a
   * shake (one chip per shake, so the per-chip stagger delay would only add
   * lag). Drives `data-mode` on the fan.
   */
  const [revealMode, setRevealMode] = useState<'all' | 'step'>('all')
  /**
   * The composer's mic hands the whole bottom of the screen over to a
   * "listening" stage: a big mascot cycling through attentive/suspicious/
   * curious with a blink between each, and a fake waveform standing in for
   * live audio. This is a mockup with nothing actually listening, so after a
   * random pause it ends itself and hands back a quick action, as if it had
   * heard one spoken.
   */
  const [voiceMode, setVoiceMode] = useState(false)
  const [voiceExpression, setVoiceExpression] = useState<(typeof VOICE_EXPRESSIONS)[number]>(
    VOICE_EXPRESSIONS[0],
  )
  const [voiceBlink, setVoiceBlink] = useState(false)
  /**
   * The full-screen scan sweep. Deliberately narrower than `busy`: it covers
   * the stretch with nothing to show, and stands down the moment the first
   * line of the reply lands, when the text and its caret become the progress
   * indicator themselves.
   */
  const [scanning, setScanning] = useState(false)
  /**
   * The card currently in flight from the mascot down to the fan. Carries its
   * own start point and travel distance, measured when the shake fires, so the
   * animation runs from wherever the mascot actually is — including partway
   * through a drag.
   */
  const [drop, setDrop] = useState<{
    key: number
    x: number
    y: number
    dy: number
    label: string
    icon: ReactNode
    tone: string
  } | null>(null)
  const dropKeyRef = useRef(0)
  const fanRef = useRef<HTMLDivElement>(null)
  const [draft, setDraft] = useState('')
  /**
   * The handover from the big home mascot to the transcript:
   * `idle` → `thinking` (big, bubbles drifting) → `shrinking` (scales away) →
   * back to `idle` once `turns` is populated and the transcript owns the view.
   */
  const [homePhase, setHomePhase] = useState<'idle' | 'thinking' | 'shrinking'>('idle')

  const streamRef = useRef<HTMLDivElement>(null)
  const aliveRef = useRef(true)
  const seqRef = useRef(0)
  const seededRef = useRef(false)
  /** Set by the composer's stop button; checked between await points in `send`. */
  const abortRef = useRef(false)
  /** Which of the tap-to-cycle faces the home mascot showed last. */
  const tapExpressionRef = useRef(0)
  /**
   * `revealed` mirrored into a ref. A shake has to decide the next count
   * *and* speak about the chip it just produced; doing that inside a
   * `setRevealed` updater would mean calling into the mascot context while
   * React is rendering, which is not allowed. Reading the ref keeps the
   * decision in the event handler where the side effects belong.
   */
  const revealedRef = useRef(0)

  /** Scripted one-time failures that have already been spent this session. */
  const spentFailuresRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
    }
  }, [])

  /** Sets the chip count and its ref mirror together, so neither can drift. */
  const setReveal = useCallback((count: number) => {
    revealedRef.current = count
    setRevealed(count)
  }, [])

  const suggestions = useMemo(
    () => [
      {
        label: t.dashboard.qaBrief,
        prompt: t.dashboard.qaBriefPrompt,
        icon: <SparkIcon />,
        tone: 'brief' as const,
      },
      {
        label: t.dashboard.qaSchedule,
        prompt: t.dashboard.qaSchedulePrompt,
        icon: <CalendarIcon width={14} height={14} />,
        tone: 'calendar' as const,
      },
      {
        label: t.dashboard.qaTriage,
        prompt: t.dashboard.qaTriagePrompt,
        icon: <GmailIcon width={14} height={14} />,
        tone: 'gmail' as const,
      },
      {
        label: t.dashboard.qaStandup,
        prompt: t.dashboard.qaStandupPrompt,
        icon: <JiraIcon width={14} height={14} />,
        tone: 'jira' as const,
      },
      {
        label: t.dashboard.qaSummarizeDoc,
        prompt: t.dashboard.qaSummarizeDocPrompt,
        icon: <DocIcon />,
        tone: 'doc' as const,
      },
      {
        label: t.dashboard.qaGenerateImage,
        prompt: t.dashboard.qaGenerateImagePrompt,
        icon: <ImageIcon />,
        tone: 'image' as const,
      },
    ],
    [t],
  )

  /**
   * The fan is exactly two rows regardless of how many actions there are —
   * each one its own horizontally-scrolling strip, rather than growing a
   * third row as more actions get added. `index` carries the drop stagger
   * (`--i`) across both rows, so the whole set still falls in one continuous
   * sequence rather than each row restarting its own count.
   */
  const actionRows = useMemo(() => {
    const withIndex = suggestions.map((suggestion, index) => ({ ...suggestion, index }))
    const half = Math.ceil(withIndex.length / 2)
    return [withIndex.slice(0, half), withIndex.slice(half)]
  }, [suggestions])

  /**
   * The home state: mascot alone, resting on the library's `neutral` face,
   * with a standing welcome bubble.
   *
   * `neutral` is held (`ms = null`) rather than pulsed because this is the
   * resting look, not a reaction. The mood is left at `idle` on purpose: an
   * earlier pass held `happy` here, but that meant the body bobbed and threw
   * sparkles under a calm face, and — because a held override suppressed it —
   * the mascot could never doze off on the one screen it sits idle on longest.
   */
  const isHome = turns.length === 0
  useEffect(() => {
    if (!isHome) return
    express('neutral', null)
    say(t.chat.welcome, null)
    return () => {
      express(null)
      say(null)
    }
  }, [isHome, express, say, t.chat.welcome])

  const scrollToEnd = useCallback(() => {
    const el = streamRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [])

  useEffect(scrollToEnd, [turns, scrollToEnd])

  const patchAssistant = useCallback((id: string, patch: Partial<AssistantTurn>) => {
    setTurns((current) =>
      current.map((turn) =>
        turn.id === id && turn.role === 'assistant' ? { ...turn, ...patch } : turn,
      ),
    )
  }, [])

  const sleep = (ms: number) =>
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, ms)
    })

  /**
   * Same wait, but in short hops so a stop tap lands within a beat instead of
   * waiting out whatever multi-second stretch (the home think, a tool call)
   * happened to be running when it was pressed.
   */
  const ABORT_POLL_MS = 150
  const sleepAbortable = async (ms: number) => {
    let remaining = ms
    while (remaining > 0) {
      await sleep(Math.min(ABORT_POLL_MS, remaining))
      remaining -= ABORT_POLL_MS
      if (!aliveRef.current || abortRef.current) return
    }
  }

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim()
      if (!text || busy) return

      seqRef.current += 1
      const userId = `u-${seqRef.current}`
      const replyId = `a-${seqRef.current}`
      const intent = matchIntent(text, locale)

      abortRef.current = false
      setBusy(true)
      setScanning(true)
      setReveal(0)
      express(null)
      setBaseMood('thinking')

      // From the home screen, think out loud at full size first: the big
      // mascot holds `thinking` for a beat, then shrinks away, and only then
      // does the transcript appear. Pushing the turns immediately would swap
      // in the 40px inline mascot before anyone saw the bubbles at all.
      const fromHome = turns.length === 0
      if (fromHome) {
        setHomePhase('thinking')
        await sleepAbortable(HOME_THINK_MS)
        if (!aliveRef.current) return
        if (abortRef.current) {
          abortRef.current = false
          setHomePhase('idle')
          setBaseMood('idle')
          setBusy(false)
          setScanning(false)
          return
        }
        setHomePhase('shrinking')
        await sleepAbortable(HOME_SHRINK_MS)
        if (!aliveRef.current) return
      }

      setTurns((current) => [
        ...current,
        { id: userId, role: 'user', text },
        {
          id: replyId,
          role: 'assistant',
          tools: intent.tools.map((run) => ({ run, status: 'pending' as ToolStatus })),
          text: '',
          streaming: true,
          ...(intent.proposal ? { proposal: intent.proposal } : {}),
          eventCreated: false,
        },
      ])
      setHomePhase('idle')

      // The composer's stop button just sets the flag; every await point below
      // checks it and, the moment it is set, cuts the turn off where it stands
      // rather than pretending the reply finished.
      const finalizeAbort = (partialText: string) => {
        abortRef.current = false
        setActiveTool(null)
        patchAssistant(replyId, { text: partialText, streaming: false })
        setBaseMood('idle')
        setBusy(false)
        setScanning(false)
      }

      // Home already spent its thinking beat above; a follow-up request has
      // not, so it still needs one before the tools start.
      if (!fromHome) await sleepAbortable(THINK_BEFORE_TOOLS_MS)
      if (!aliveRef.current) return
      if (abortRef.current) {
        finalizeAbort('')
        return
      }

      const setToolStatus = (index: number, status: ToolStatus) =>
        setTurns((current) =>
          current.map((turn) =>
            turn.id === replyId && turn.role === 'assistant'
              ? {
                  ...turn,
                  tools: turn.tools.map((item, i) => (i === index ? { ...item, status } : item)),
                }
              : turn,
          ),
        )

      // Run each tool call in sequence so the mascot can colour-shift per tool.
      for (let index = 0; index < intent.tools.length; index += 1) {
        const entry = intent.tools[index]
        if (!entry || !aliveRef.current) break

        setActiveTool(entry.tool)
        setBaseMood('working')
        setToolStatus(index, 'running')

        // A call that drags on gets acknowledged rather than hidden behind a
        // spinner: Lumi looks confused and says so, mid-run.
        let slowTimer = 0
        if (entry.runMs > SLOW_TOOL_MS) {
          slowTimer = window.setTimeout(() => {
            if (!aliveRef.current) return
            express('confused', 1600)
            say(pickLine(t.mascot.slow))
          }, SLOW_TOOL_MS)
        }

        await sleepAbortable(entry.runMs)
        window.clearTimeout(slowTimer)
        if (!aliveRef.current) return
        if (abortRef.current) {
          finalizeAbort('')
          return
        }

        const failsNow = entry.failsFirstTime && !spentFailuresRef.current.has(entry.id)
        if (failsNow) {
          spentFailuresRef.current.add(entry.id)
          setToolStatus(index, 'error')
          setActiveTool(null)

          express('confused', 900)
          say(pickLine(t.mascot.failed).replace('{tool}', TOOLS[entry.tool].name))
          // Confused first, then it sinks in — two beats read as a reaction
          // rather than a single static face.
          window.setTimeout(() => {
            if (aliveRef.current) express('sad', 2200)
          }, 900)

          patchAssistant(replyId, { text: t.chat.toolFailed, streaming: false })
          setBaseMood('idle')
          setBusy(false)
          setScanning(false)
          return
        }

        setToolStatus(index, 'done')
      }

      setActiveTool(null)
      setBaseMood('thinking')
      await sleepAbortable(THINK_AFTER_TOOLS_MS)
      if (!aliveRef.current) return
      if (abortRef.current) {
        finalizeAbort('')
        return
      }

      // Stream the reply in small chunks.
      const full = localize(intent.reply, locale)
      for (let cursor = 0; cursor < full.length; cursor += STREAM_CHUNK) {
        if (!aliveRef.current) return
        if (abortRef.current) {
          finalizeAbort(full.slice(0, cursor + STREAM_CHUNK))
          return
        }
        // The first chunk is the scan's cue to stand down: from here the
        // words themselves report progress.
        if (cursor === 0) setScanning(false)
        patchAssistant(replyId, { text: full.slice(0, cursor + STREAM_CHUNK) })
        scrollToEnd()
        await sleep(STREAM_TICK_MS)
      }

      if (!aliveRef.current) return
      patchAssistant(replyId, { text: full, streaming: false })

      // A finished turn lands the mascot on exactly one resting state, with
      // nothing said: plain `idle`, no borrowed expression, no bubble. There
      // used to be combo and all-actions-used celebrations here, but a reply
      // that has just arrived is the thing to read — a mascot reacting over
      // the top of it only competes with it.
      setBaseMood('idle')
      express(null)
      say(null)
      setBusy(false)
    },
    [
      busy,
      express,
      locale,
      patchAssistant,
      say,
      scrollToEnd,
      setActiveTool,
      setBaseMood,
      setReveal,
      t.chat.toolFailed,
      t.mascot.failed,
      t.mascot.slow,
      turns.length,
    ],
  )

  // A ?q= param (from the dashboard quick actions) auto-sends once.
  useEffect(() => {
    if (seededRef.current) return
    const seeded = searchParams.get('q')
    if (!seeded) return
    seededRef.current = true
    void send(seeded)
  }, [searchParams, send])

  const runAction = useCallback(
    (prompt: string) => {
      void send(prompt)
    },
    [send],
  )

  const voiceTimersRef = useRef<number[]>([])
  const clearVoiceTimers = useCallback(() => {
    voiceTimersRef.current.forEach((id) => window.clearTimeout(id))
    voiceTimersRef.current = []
  }, [])

  /**
   * `watching` is not decoration here — it is what keeps the mascot awake.
   * The provider's idle timer only stands down for moods that mean work is in
   * flight, and listening sets no mood of its own, so on `idle` the mascot
   * dozed off mid-listen: eyes shut, zzz drifting, while the stage below it
   * still said "Đang nghe…". `watching` is in that busy set and is the honest
   * description besides. The expression the cycle drives still wins over it,
   * since the eye-shape library's rules come after the mood ones.
   */
  const startVoice = useCallback(() => {
    setBaseMood('watching')
    setVoiceMode(true)
  }, [setBaseMood])

  const cancelVoice = useCallback(() => {
    setVoiceMode(false)
    setBaseMood('idle')
  }, [setBaseMood])

  /**
   * Drives the listening stage for as long as it is open: an endless
   * attentive → blink → suspicious → blink → curious → blink loop on the
   * mascot, plus the one thing that actually ends the stage — a randomly
   * timed "it heard something" that hands back a quick action. Both live in
   * one effect so a single cleanup (on cancel or unmount) stops everything
   * at once; without that, cancelling mid-cycle would leave a stray timeout
   * to flip the mascot's face — or fire the action — after the screen it
   * belonged to was already gone.
   */
  useEffect(() => {
    if (!voiceMode) return

    let index = 0
    const cycle = () => {
      setVoiceExpression(VOICE_EXPRESSIONS[index] ?? VOICE_EXPRESSIONS[0])
      voiceTimersRef.current.push(
        window.setTimeout(() => {
          setVoiceBlink(true)
          // The swap lands at the blink's midpoint, with the eyes shut, so the
          // lid reopens straight into the next pose. Doing it when the blink
          // *ended* meant reopening into the old pose and only then morphing
          // to the new one — two movements back to back, which is what read
          // as a stutter.
          voiceTimersRef.current.push(
            window.setTimeout(() => {
              index = (index + 1) % VOICE_EXPRESSIONS.length
              setVoiceExpression(VOICE_EXPRESSIONS[index] ?? VOICE_EXPRESSIONS[0])
            }, VOICE_BLINK_MS / 2),
          )
          voiceTimersRef.current.push(
            window.setTimeout(() => {
              setVoiceBlink(false)
              cycle()
            }, VOICE_BLINK_MS),
          )
        }, VOICE_HOLD_MS),
      )
    }
    cycle()

    const triggerDelay =
      VOICE_TRIGGER_MIN_MS + Math.random() * (VOICE_TRIGGER_MAX_MS - VOICE_TRIGGER_MIN_MS)
    voiceTimersRef.current.push(
      window.setTimeout(() => {
        if (!aliveRef.current) return
        setVoiceMode(false)
        // Released unconditionally rather than relying on `send` to overwrite
        // it, so the listening mood can never be left stuck on if the pick
        // below somehow finds nothing to run.
        setBaseMood('idle')
        const choice = suggestions[Math.floor(Math.random() * suggestions.length)]
        if (choice) runAction(choice.prompt)
      }, triggerDelay),
    )

    return clearVoiceTimers
  }, [voiceMode, suggestions, runAction, clearVoiceTimers, setBaseMood])

  /**
   * Shaken: one chip falls out per shake, like coins out of a piggy bank.
   * `Mascot` re-arms its own shake roughly once a second, so holding a shake
   * hands them over at that cadence rather than all at once.
   *
   * Shaking while every chip is already out (and therefore drifting) pulls
   * them all back in instead — that reset is the only way back to an empty
   * fan by shaking, and it makes the gesture a loop rather than a dead end.
   * The last chip to fall makes the mascot angry: nothing left to give.
   *
   * The chip does not simply appear in the fan. A copy of it is thrown from
   * wherever the mascot currently is and falls into the row, and the real one
   * only turns up as that lands — so the gesture visibly *produces* the card
   * rather than the two things happening in unrelated places at once.
   */
  const onShake = useCallback(() => {
    const total = suggestions.length
    const current = revealedRef.current
    const next = current >= total ? 0 : current + 1

    setRevealMode('step')

    // Shaken while full: everything goes straight back in, nothing in flight.
    if (next === 0) {
      setReveal(0)
      return
    }

    const chip = suggestions[current]
    const from = anchorRef.current
    const fanTop = fanRef.current?.getBoundingClientRect().top

    if (chip && from && fanTop !== undefined) {
      // The ref moves now so a shake landing before this one has finished
      // still computes the next chip, while the visible count waits for the
      // card to touch down.
      revealedRef.current = next
      dropKeyRef.current += 1
      setDrop({
        key: dropKeyRef.current,
        x: from.x,
        y: from.y,
        dy: Math.max(60, fanTop - from.y),
        label: chip.label,
        icon: chip.icon,
        tone: chip.tone,
      })
      window.setTimeout(() => {
        if (!aliveRef.current) return
        setRevealed(next)
        setDrop(null)
      }, DROP_FLIGHT_MS)
    } else {
      // No anchor to throw from (the mascot is not on screen) — just reveal it.
      setReveal(next)
    }

    // Shaken out of the last thing it had to give — it loses its temper.
    if (next >= total) {
      pulse('angry', ANGRY_SHAKE_MS)
      say(pickLine(t.mascot.angry), ANGRY_SHAKE_MS)
      return
    }

    if (chip) say(pickLine(t.mascot.shakeSuggest).replace('{action}', chip.label), 2600)
  }, [anchorRef, pulse, say, setReveal, suggestions, t.mascot.angry, t.mascot.shakeSuggest])

  const confirmEvent = (id: string) => {
    patchAssistant(id, { eventCreated: true })
    pulse('happy', 1700)
    say(t.chat.eventCreated)
  }

  /** The composer's stop button: `send` checks this at its next await and cuts the reply off there. */
  const stopGenerating = useCallback(() => {
    abortRef.current = true
  }, [])

  /**
   * Tapping the home mascot still drops the action fan (its long-standing
   * job) and, on top of that, steps the eye-shape one face around the same
   * three-face loop the idle check-in uses — instant feedback for the tap
   * itself, distinct from that ambient cycle's own timer.
   */
  const handleMascotTap = useCallback(() => {
    // A tap is all-or-nothing, unlike a shake's one-at-a-time drip.
    setRevealMode('all')
    setReveal(revealedRef.current > 0 ? 0 : suggestions.length)
    tapExpressionRef.current = (tapExpressionRef.current + 1) % IDLE_CYCLE_EXPRESSIONS.length
    express(IDLE_CYCLE_EXPRESSIONS[tapExpressionRef.current] ?? null, null)
  }, [express, setReveal, suggestions.length])

  /** Focusing the composer gets its own read on Lumi's face — surprised, held for as long as the field has focus. */
  const handleComposerFocus = useCallback(() => {
    express('surprised', null)
  }, [express])

  const handleComposerBlur = useCallback(() => {
    express(null)
  }, [express])

  const submitDraft = useCallback(() => {
    const text = draft
    setDraft('')
    void send(text)
  }, [draft, send])

  /** Back to the mascot's happy home state — the `isHome` effect above re-applies the held mood and bubble once `turns` is empty. */
  const resetToHome = () => {
    setTurns([])
    setBusy(false)
    setScanning(false)
    setReveal(0)
    setActiveTool(null)
  }

  return (
    <WorkspaceShell fill hideHeader>
      <div
        className={styles.root}
        data-home={turns.length === 0}
        data-voice={voiceMode || undefined}
      >
        {turns.length > 0 ? (
          <button
            type="button"
            className={`${styles.newChatFab} lgPress`}
            aria-label={t.chat.newChat}
            title={t.chat.newChat}
            onClick={resetToHome}
          >
            <ComposeIcon />
          </button>
        ) : null}

        <div className={styles.stream} data-empty={turns.length === 0} ref={streamRef}>
            {turns.length === 0 ? (
              /* Listening from a fresh conversation keeps the mascot exactly
                 where it already is — centred, full size — and just hands it
                 the voice cycle to play. `quiet` while listening both silences
                 the standing welcome bubble and stops the ambient idle
                 check-in from overwriting the cycle's expression. */
              <div className={styles.emptyStage} data-phase={homePhase}>
                <Mascot
                  size={200}
                  bubbleAlign="center"
                  interactive={homePhase === 'idle' && !voiceMode}
                  quiet={voiceMode}
                  {...(voiceMode ? { expression: voiceExpression, blink: voiceBlink } : {})}
                  onTap={handleMascotTap}
                  onShake={onShake}
                />
              </div>
            ) : (
              turns.map((turn) =>
                turn.role === 'user' ? (
                  <div key={turn.id} className={styles.turn} data-role="user">
                    <div className={styles.userBubble}>{turn.text}</div>
                  </div>
                ) : (
                  <div key={turn.id} className={styles.turn} data-role="assistant">
                    <div className={styles.replyMascot}>
                      {/* A still marker, not the live character: no bubble
                          floating over the message above, and no idle check-in
                          cycling its eyes beside a finished answer. Mood still
                          shows, so a turn in flight reads as thinking/working. */}
                      <Mascot size={40} interactive={false} quiet />
                    </div>

                    {turn.tools.length > 0 ? (
                      <div className={styles.tools}>
                        {turn.tools.map((item) => (
                          <ToolCallCard key={item.run.id} run={item.run} status={item.status} />
                        ))}
                      </div>
                    ) : null}

                    {turn.text.length === 0 && turn.streaming ? (
                      <div className={styles.thinking}>
                        <span className={styles.dots}>
                          <span />
                          <span />
                          <span />
                        </span>
                        {t.chat.thinking}
                      </div>
                    ) : (
                      <RichText text={turn.text} caret={turn.streaming} />
                    )}

                    {turn.proposal && !turn.streaming ? (
                      <div className={styles.proposal}>
                        <div className={styles.proposalHead}>
                          <CalendarIcon width={15} height={15} />
                          {t.chat.createEvent}
                        </div>
                        <div className={styles.proposalTitle}>
                          {localize(turn.proposal.title, locale)}
                        </div>
                        <div className={styles.proposalRows}>
                          <div className={styles.proposalRow}>
                            <span className={styles.proposalLabel}>{t.chat.proposalWhen}</span>
                            <span className={styles.proposalValue}>
                              {localize(turn.proposal.when, locale)}
                            </span>
                          </div>
                          <div className={styles.proposalRow}>
                            <span className={styles.proposalLabel}>
                              {t.chat.proposalDuration}
                            </span>
                            <span className={styles.proposalValue}>
                              {localize(turn.proposal.duration, locale)}
                            </span>
                          </div>
                          <div className={styles.proposalRow}>
                            <span className={styles.proposalLabel}>
                              {t.chat.proposalAttendees}
                            </span>
                            <span className={styles.proposalValue}>
                              {turn.proposal.attendees.join(', ')}
                            </span>
                          </div>
                          <div className={styles.proposalRow}>
                            <span className={styles.proposalLabel}>{t.chat.proposalLocation}</span>
                            <span className={styles.proposalValue}>
                              {localize(turn.proposal.location, locale)}
                            </span>
                          </div>
                        </div>
                        <div className={styles.proposalActions}>
                          {turn.eventCreated ? (
                            <span className={styles.created}>
                              <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
                                <path
                                  d="M5 12.5 9.5 17 19 7.5"
                                  stroke="currentColor"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                              {t.chat.eventCreated}
                            </span>
                          ) : (
                            <>
                              <GlassButton
                                variant="primary"
                                size="sm"
                                onClick={() => confirmEvent(turn.id)}
                              >
                                {t.chat.createEvent}
                              </GlassButton>
                              <GlassButton variant="ghost" size="sm">
                                {t.common.cancel}
                              </GlassButton>
                            </>
                          )}
                        </div>
                      </div>
                    ) : null}
                  </div>
                ),
              )
            )}
        </div>

        {/* Docked just above the composer, in two rows — all chips at once on
            a tap, one per shake otherwise, and the rows drift sideways once
            every one is out. A child of `.root` rather than of `.emptyStage`
            because it is `position: fixed` and that element takes a transform
            while shrinking, which would capture it. */}
        {turns.length === 0 && !voiceMode ? (
          <div
            ref={fanRef}
            className={styles.actionFan}
            data-open={revealed > 0}
            data-full={revealed >= suggestions.length}
            data-mode={revealMode}
            role="group"
            aria-label={t.dashboard.quickActions}
          >
            {actionRows.map((row, rowIndex) => (
              <div className={styles.actionRow} key={rowIndex}>
                {/* The track carries the row's chips twice: the second pass is
                    what lets the marquee loop seamlessly, and is hidden from
                    assistive tech and the tab order so the duplication stays
                    purely visual. */}
                <div
                  className={styles.actionTrack}
                  data-dir={rowIndex % 2 === 0 ? 'left' : 'right'}
                >
                  {[0, 1].flatMap((copy) =>
                    row.map((suggestion) => {
                      const isClone = copy === 1
                      const shown = suggestion.index < revealed
                      return (
                        <button
                          key={`${copy}-${suggestion.label}`}
                          type="button"
                          className={styles.actionChip}
                          data-shown={shown}
                          style={{ '--i': suggestion.index } as React.CSSProperties}
                          tabIndex={shown && !isClone ? 0 : -1}
                          aria-hidden={!shown || isClone}
                          onClick={() => runAction(suggestion.prompt)}
                        >
                          <span className={styles.actionChipIcon} data-tone={suggestion.tone}>
                            {suggestion.icon}
                          </span>
                          {suggestion.label}
                        </button>
                      )
                    }),
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {/* A card shaken loose, mid-fall from the mascot to the fan. Keyed so
            each shake restarts the animation rather than continuing the last
            one, and `aria-hidden` because the chip it becomes is the real
            control — this is purely the throw. */}
        {drop ? (
          <div
            key={drop.key}
            className={styles.dropCard}
            style={
              {
                '--drop-x': `${drop.x}px`,
                '--drop-y': `${drop.y}px`,
                '--drop-dy': `${drop.dy}px`,
                '--drop-ms': `${DROP_FLIGHT_MS}ms`,
              } as React.CSSProperties
            }
            aria-hidden="true"
          >
            <div className={styles.dropCardInner}>
              <span className={`${styles.actionChip} ${styles.dropChip}`} data-shown="true">
                <span className={styles.actionChipIcon} data-tone={drop.tone}>
                  {drop.icon}
                </span>
                {drop.label}
              </span>
            </div>
          </div>
        ) : null}

        {scanning ? (
          <div className={styles.scan} aria-hidden="true">
            <div className={styles.scanBeam}>
              <div className={styles.scanGlow} />
              <div className={styles.scanLine} />
            </div>
          </div>
        ) : null}

        {/* Listening replaces the composer with one small dock, the same in
            both cases: a short pill of moving colour standing for the incoming
            voice, and a close button where the composer's trailing button sat.
            It never brings a mascot of its own — from a fresh conversation the
            centred one is already there and takes the cycle; mid-transcript
            there simply is no big mascot, and adding one only to listen made
            the screen busier than the moment deserved. */}
        {voiceMode ? (
          <div
            className={styles.voiceDock}
            role="dialog"
            aria-modal="true"
            aria-label={t.chat.voiceListening}
          >
            <div className={styles.voiceAmbient} aria-hidden="true" />

            {/* The visual is `aria-hidden`, so the state it conveys has to be
                said somewhere a screen reader will reach. */}
            <span className="srOnly">{t.chat.voiceListening}</span>

            <button
              type="button"
              className={`${styles.voiceClose} lgPress`}
              aria-label={t.chat.voiceCancel}
              onClick={cancelVoice}
            >
              <CloseIcon />
            </button>
          </div>
        ) : (
          <Composer
            value={draft}
            onChange={setDraft}
            onSubmit={submitDraft}
            busy={busy}
            onStop={stopGenerating}
            onFocus={handleComposerFocus}
            onBlur={handleComposerBlur}
            onVoice={startVoice}
          />
        )}
      </div>
    </WorkspaceShell>
  )
}

export default function ChatPage() {
  return (
    <Suspense fallback={null}>
      <ChatView />
    </Suspense>
  )
}
