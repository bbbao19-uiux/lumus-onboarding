'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { GlassButton } from '@/components/glass/Glass'
import { WorkspaceShell } from '@/components/shell/WorkspaceShell'
import { Mascot } from '@/components/mascot/Mascot'
import { useMascot } from '@/components/mascot/MascotContext'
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
const THINK_BEFORE_TOOLS_MS = 1400
const THINK_AFTER_TOOLS_MS = 1100

/**
 * How long the big home-screen mascot stays in `thinking` before the transcript
 * takes over. The point is to actually watch the chat bubbles drift for a beat
 * rather than have the mascot shrink away the instant an action is tapped.
 */
const HOME_THINK_MS = 3000
/** The shrink-away that bridges the big mascot and the transcript's small one. */
const HOME_SHRINK_MS = 280

/**
 * A tool still running after this long gets an "this is taking a while" beat
 * from the mascot. Sits above the quick calls (800–1300ms) and below the slow
 * ones (1400–1500ms), so it fires on the genuinely slow ones only.
 */
const SLOW_TOOL_MS = 1350
/** Requests in a row with nothing going wrong before Lumi gets cocky about it. */
const COMBO_STREAK = 3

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

function ChatView() {
  const { t, locale } = useI18n()
  const { setBaseMood, setActiveTool, pulse, say, express } = useMascot()
  const searchParams = useSearchParams()

  const [turns, setTurns] = useState<Turn[]>([])
  const [busy, setBusy] = useState(false)
  const [actionsOpen, setActionsOpen] = useState(false)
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

  /** Requests completed back to back with nothing failing. */
  const comboRef = useRef(0)
  /** Scripted one-time failures that have already been spent this session. */
  const spentFailuresRef = useRef<Set<string>>(new Set())
  /** Quick actions used at least once, for the "that's everything" moment. */
  const usedActionsRef = useRef<Set<string>>(new Set())
  const allDoneRef = useRef(false)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
    }
  }, [])

  const suggestions = useMemo(
    () => [
      { label: t.dashboard.qaBrief, prompt: t.dashboard.qaBriefPrompt, icon: <SparkIcon /> },
      {
        label: t.dashboard.qaSchedule,
        prompt: t.dashboard.qaSchedulePrompt,
        icon: <CalendarIcon width={14} height={14} />,
      },
      {
        label: t.dashboard.qaTriage,
        prompt: t.dashboard.qaTriagePrompt,
        icon: <GmailIcon width={14} height={14} />,
      },
      {
        label: t.dashboard.qaStandup,
        prompt: t.dashboard.qaStandupPrompt,
        icon: <JiraIcon width={14} height={14} />,
      },
    ],
    [t],
  )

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

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim()
      if (!text || busy) return

      seqRef.current += 1
      const userId = `u-${seqRef.current}`
      const replyId = `a-${seqRef.current}`
      const intent = matchIntent(text, locale)

      setBusy(true)
      setActionsOpen(false)
      express(null)
      setBaseMood('thinking')

      // From the home screen, think out loud at full size first: the big
      // mascot holds `thinking` for a beat, then shrinks away, and only then
      // does the transcript appear. Pushing the turns immediately would swap
      // in the 40px inline mascot before anyone saw the bubbles at all.
      const fromHome = turns.length === 0
      if (fromHome) {
        setHomePhase('thinking')
        await sleep(HOME_THINK_MS)
        if (!aliveRef.current) return
        setHomePhase('shrinking')
        await sleep(HOME_SHRINK_MS)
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

      // Home already spent its thinking beat above; a follow-up request has
      // not, so it still needs one before the tools start.
      if (!fromHome) await sleep(THINK_BEFORE_TOOLS_MS)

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

        await sleep(entry.runMs)
        window.clearTimeout(slowTimer)
        if (!aliveRef.current) return

        const failsNow = entry.failsFirstTime && !spentFailuresRef.current.has(entry.id)
        if (failsNow) {
          spentFailuresRef.current.add(entry.id)
          setToolStatus(index, 'error')
          setActiveTool(null)
          comboRef.current = 0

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
          return
        }

        setToolStatus(index, 'done')
      }

      setActiveTool(null)
      setBaseMood('thinking')
      await sleep(THINK_AFTER_TOOLS_MS)

      // Stream the reply in small chunks.
      const full = localize(intent.reply, locale)
      for (let cursor = 0; cursor < full.length; cursor += STREAM_CHUNK) {
        if (!aliveRef.current) return
        patchAssistant(replyId, { text: full.slice(0, cursor + STREAM_CHUNK) })
        scrollToEnd()
        await sleep(STREAM_TICK_MS)
      }

      if (!aliveRef.current) return
      patchAssistant(replyId, { text: full, streaming: false })
      setBaseMood('idle')
      setBusy(false)

      comboRef.current += 1

      // Two celebrations compete here, so they are ordered rather than stacked:
      // clearing every action is the session's one big moment and takes the
      // bigger reaction, and the combo blip stands down when it lands.
      if (!allDoneRef.current && usedActionsRef.current.size >= suggestions.length) {
        allDoneRef.current = true
        comboRef.current = 0
        express('proud', 2800)
        pulse('happy', 2800)
        say(pickLine(t.mascot.allDone), 3400)
      } else if (comboRef.current >= COMBO_STREAK) {
        comboRef.current = 0
        express('laughing', 2200)
        pulse('happy', 2200)
        say(pickLine(t.mascot.combo))
      }
    },
    [
      busy,
      express,
      locale,
      patchAssistant,
      pulse,
      say,
      scrollToEnd,
      setActiveTool,
      setBaseMood,
      suggestions.length,
      t.chat.toolFailed,
      t.mascot.allDone,
      t.mascot.combo,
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

  /**
   * Runs a quick action and books it against the session. Once all four have
   * been used, Lumi takes a bow — the one moment in the session that earns the
   * bigger celebration, which is why the smaller per-task reaction stays small.
   */
  const runAction = useCallback(
    (prompt: string, label: string) => {
      usedActionsRef.current.add(label)
      void send(prompt)
    },
    [send],
  )

  /** Shaken: hand back one of the actions not used yet, else any of them. */
  const onShake = useCallback(() => {
    const unused = suggestions.filter((item) => !usedActionsRef.current.has(item.label))
    const pool = unused.length > 0 ? unused : suggestions
    const choice = pool[Math.floor(Math.random() * pool.length)]
    if (!choice) return

    setActionsOpen(true)
    // `angry` from the eye-shape library, not the `angry` *mood*: being shaken
    // gets a glare, but no red tint or steam — those belong to being squeezed.
    express('angry', 1800)
    say(pickLine(t.mascot.shakeSuggest).replace('{action}', choice.label), 3400)
  }, [express, say, suggestions, t.mascot.shakeSuggest])

  const confirmEvent = (id: string) => {
    patchAssistant(id, { eventCreated: true })
    pulse('happy', 1700)
    say(t.chat.eventCreated)
  }

  /** Back to the mascot's happy home state — the `isHome` effect above re-applies the held mood and bubble once `turns` is empty. */
  const resetToHome = () => {
    setTurns([])
    setBusy(false)
    setActionsOpen(false)
    setActiveTool(null)
  }

  return (
    <WorkspaceShell fill hideHeader>
      <div className={styles.root}>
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
              <div className={styles.emptyStage} data-phase={homePhase}>
                <Mascot
                  size={200}
                  bubbleAlign="center"
                  interactive={homePhase === 'idle'}
                  onTap={() => setActionsOpen((open) => !open)}
                  onShake={onShake}
                />

                {/* Actions drop out from under the mascot's feet, staggered and
                    alternating side to side. Absolutely positioned so opening
                    them never nudges the mascot off centre. */}
                <div
                  className={styles.actionFan}
                  data-open={actionsOpen}
                  role="group"
                  aria-label={t.dashboard.quickActions}
                >
                  {suggestions.map((suggestion, index) => (
                    <button
                      key={suggestion.label}
                      type="button"
                      className={styles.actionChip}
                      data-side={index % 2 === 0 ? 'left' : 'right'}
                      style={{ '--i': index } as React.CSSProperties}
                      tabIndex={actionsOpen ? 0 : -1}
                      aria-hidden={!actionsOpen}
                      onClick={() => runAction(suggestion.prompt, suggestion.label)}
                    >
                      <span className={styles.actionChipIcon}>{suggestion.icon}</span>
                      {suggestion.label}
                    </button>
                  ))}
                </div>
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
                      <Mascot size={40} interactive={false} />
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
