'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

export const THEMES = ['light', 'dark', 'system'] as const
export type Theme = (typeof THEMES)[number]
export type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'lumus.theme'
/**
 * Sign-in and the mascot-only chat home are fixed to light, independent of
 * the visitor's stored/system preference — chat carries no chrome to expose
 * a theme switcher on, so leaving it to the stored preference would strand a
 * dark-mode visitor with no way back.
 */
const FORCED_LIGHT_PATHS = ['/login', '/chat']

/**
 * Runs before paint so the first frame already carries the right palette.
 * Kept in sync with the storage key, forced routes and attribute used by the
 * provider below — those routes always paint light, even before hydration.
 */
export const themeBootstrapScript = `
(function () {
  try {
    if (${JSON.stringify(FORCED_LIGHT_PATHS)}.indexOf(location.pathname) !== -1) return;
    var stored = localStorage.getItem('${STORAGE_KEY}');
    if (stored === 'light' || stored === 'dark') {
      document.documentElement.setAttribute('data-theme', stored);
    }
  } catch (e) {}
})();
`.trim()

type ThemeValue = {
  theme: Theme
  resolved: ResolvedTheme
  setTheme: (next: Theme) => void
  toggle: () => void
}

const ThemeContext = createContext<ThemeValue | null>(null)

function systemTheme(): ResolvedTheme {
  if (typeof window === 'undefined') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function apply(theme: Theme) {
  const root = document.documentElement
  if (theme === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', theme)
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const forcedLight = pathname !== null && (FORCED_LIGHT_PATHS as readonly string[]).includes(pathname)

  const [theme, setThemeState] = useState<Theme>('system')
  const [resolved, setResolved] = useState<ResolvedTheme>('light')

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    const initial: Theme = stored === 'light' || stored === 'dark' ? stored : 'system'
    setThemeState(initial)
    setResolved(initial === 'system' ? systemTheme() : initial)
  }, [])

  useEffect(() => {
    if (forcedLight) {
      // These routes never reflect the stored preference — leave that
      // preference untouched so the rest of the workspace still honours it.
      document.documentElement.setAttribute('data-theme', 'light')
      setResolved('light')
      return
    }

    apply(theme)
    if (theme !== 'system') {
      setResolved(theme)
      return
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => setResolved(mq.matches ? 'dark' : 'light')
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [theme, forcedLight])

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next)
    if (next === 'system') window.localStorage.removeItem(STORAGE_KEY)
    else window.localStorage.setItem(STORAGE_KEY, next)
  }, [])

  const toggle = useCallback(() => {
    setThemeState((current) => {
      const now: ResolvedTheme = current === 'system' ? systemTheme() : current
      const next: Theme = now === 'dark' ? 'light' : 'dark'
      window.localStorage.setItem(STORAGE_KEY, next)
      return next
    })
  }, [])

  const value = useMemo<ThemeValue>(
    () => ({ theme, resolved, setTheme, toggle }),
    [theme, resolved, setTheme, toggle],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>')
  return ctx
}
