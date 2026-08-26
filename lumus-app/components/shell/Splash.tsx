'use client'

import { useEffect, useState } from 'react'
import styles from './splash.module.css'

const HOLD_MS = 650
const BLINK_MS = 180
const REOPEN_HOLD_MS = 300
const REVEAL_MS = 700

/**
 * The mascot's face, full-bleed — a boot splash shown once before the sign-in
 * screen. Deliberately fixed to the brand gradient regardless of the visitor's
 * theme; a splash is brand identity, not a themed surface.
 *
 * It hands off to the (already-rendered, light-themed) sign-in screen with a
 * circular reveal that radiates outward from the mascot's eyes, rather than a
 * plain cross-fade — the growing light-coloured disc *is* the theme swap.
 */
export function Splash({ onDone }: { onDone: () => void }) {
  const [blinking, setBlinking] = useState(false)
  const [revealing, setRevealing] = useState(false)

  useEffect(() => {
    const timers = [
      window.setTimeout(() => setBlinking(true), HOLD_MS),
      window.setTimeout(() => setBlinking(false), HOLD_MS + BLINK_MS),
      window.setTimeout(() => setRevealing(true), HOLD_MS + BLINK_MS + REOPEN_HOLD_MS),
      window.setTimeout(onDone, HOLD_MS + BLINK_MS + REOPEN_HOLD_MS + REVEAL_MS),
    ]
    return () => timers.forEach((id) => window.clearTimeout(id))
  }, [onDone])

  return (
    <div className={styles.splash} aria-hidden="true">
      <span className={styles.eye} data-blink={blinking} />
      <span className={styles.eye} data-blink={blinking} />
      <span className={styles.reveal} data-active={revealing} />
    </div>
  )
}
