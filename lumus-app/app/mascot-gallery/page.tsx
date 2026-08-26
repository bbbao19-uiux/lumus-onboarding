'use client'

import { useCallback, useEffect, useState } from 'react'
import { Mascot } from '@/components/mascot/Mascot'
import {
  BASE_MOODS,
  MascotProvider,
  OVERRIDE_MOODS,
  useMascot,
  type BaseMood,
  type OverrideMood,
} from '@/components/mascot/MascotContext'
import { EYE_EXPRESSIONS, type EyeExpression } from '@/components/mascot/markPaths'
import styles from './gallery.module.css'

type Selection =
  | { kind: 'expression'; value: EyeExpression }
  | { kind: 'mood'; value: BaseMood | OverrideMood }

/**
 * The one live `<Mascot>` on stage. Drives the shared `MascotProvider`'s
 * mood directly so a "mood" pick behaves exactly like the real app trigger
 * (tint, orbit, shutters and all) — only an "expression" pick overrides the
 * eye shape on top of a plain `idle` mood, isolating just the eye-shape
 * library's own look.
 */
function PreviewStage({ selection }: { selection: Selection }) {
  const { setBaseMood, pulse, clearOverride } = useMascot()

  useEffect(() => {
    // A held override (happy/angry, pulsed with ms=null below) never expires on
    // its own — clear it first so switching away from one doesn't leave its
    // tint/steam/sparkles stuck on top of whatever is picked next.
    clearOverride()
    if (selection.kind === 'mood') {
      if ((OVERRIDE_MOODS as readonly string[]).includes(selection.value)) {
        pulse(selection.value as OverrideMood, null)
      } else {
        setBaseMood(selection.value as BaseMood)
      }
    } else {
      setBaseMood('idle')
    }
  }, [selection, setBaseMood, pulse, clearOverride])

  const expression = selection.kind === 'expression' ? selection.value : undefined
  return <Mascot size={280} interactive={false} expression={expression} />
}

export default function MascotGalleryPage() {
  const [selection, setSelection] = useState<Selection>({ kind: 'expression', value: 'neutral' })

  const pickExpression = useCallback(
    (value: EyeExpression) => setSelection({ kind: 'expression', value }),
    [],
  )
  const pickMood = useCallback(
    (value: BaseMood | OverrideMood) => setSelection({ kind: 'mood', value }),
    [],
  )

  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>Mascot preview</h1>
      <p className={styles.sub}>
        Dev-only page — not linked from the app nav. Pick a state on the right; the mascot on the left
        morphs into it.
      </p>

      <div className={styles.layout}>
        <div className={styles.stage}>
          <MascotProvider idleCheckIn={false}>
            <PreviewStage selection={selection} />
          </MascotProvider>
          <span className={styles.stageLabel}>
            {selection.kind === 'expression' ? selection.value : `mood: ${selection.value}`}
          </span>
        </div>

        <div className={styles.panel}>
          <h2 className={styles.panelTitle}>Eye-shape library ({EYE_EXPRESSIONS.length})</h2>
          <p className={styles.panelNote}>
            Set via the <code>expression</code> prop, on a plain <code>idle</code> mood.
          </p>
          <div className={styles.list}>
            {EYE_EXPRESSIONS.map((expression) => (
              <button
                key={expression}
                type="button"
                className={styles.item}
                data-active={selection.kind === 'expression' && selection.value === expression}
                onClick={() => pickExpression(expression)}
              >
                {expression}
              </button>
            ))}
          </div>

          <h2 className={styles.panelTitle}>App moods ({BASE_MOODS.length + OVERRIDE_MOODS.length})</h2>
          <p className={styles.panelNote}>What the app actually drives via focus/press/tool-call triggers.</p>
          <div className={styles.list}>
            {[...BASE_MOODS, ...OVERRIDE_MOODS].map((mood) => (
              <button
                key={mood}
                type="button"
                className={styles.item}
                data-active={selection.kind === 'mood' && selection.value === mood}
                onClick={() => pickMood(mood)}
              >
                {mood}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
