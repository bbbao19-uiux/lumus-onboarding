'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, type ReactNode } from 'react'
import { BrandMark } from '@/components/mascot/BrandMark'
import { Mascot } from '@/components/mascot/Mascot'
import { useI18n } from '@/lib/i18n/I18nProvider'
import { LanguageControl, ThemeControl } from './PreferenceControls'
import styles from './shell.module.css'

function HamburgerIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
      <path
        d="M4 7h16M4 12h16M4 17h16"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  )
}

function GridIcon() {
  return (
    <svg className={styles.navIcon} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3.4" y="3.4" width="7.4" height="7.4" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <rect x="13.2" y="3.4" width="7.4" height="7.4" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <rect x="3.4" y="13.2" width="7.4" height="7.4" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <rect x="13.2" y="13.2" width="7.4" height="7.4" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

function ChatIcon() {
  return (
    <svg className={styles.navIcon} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 6.6A3.6 3.6 0 0 1 7.6 3h8.8A3.6 3.6 0 0 1 20 6.6v5.8a3.6 3.6 0 0 1-3.6 3.6H11l-4.3 3.3a.6.6 0 0 1-1-.48V16A3.6 3.6 0 0 1 4 12.4V6.6Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function PlugIcon() {
  return (
    <svg className={styles.navIcon} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M9 3v5M15 3v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M6.6 8h10.8v3.5a5.4 5.4 0 0 1-10.8 0V8Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M12 17v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function SignOutIcon() {
  return (
    <svg className={styles.navIcon} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M15 8V6.4A2.4 2.4 0 0 0 12.6 4H6.4A2.4 2.4 0 0 0 4 6.4v11.2A2.4 2.4 0 0 0 6.4 20h6.2A2.4 2.4 0 0 0 15 17.6V16"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M9 12h11m0 0-3.2-3.2M20 12l-3.2 3.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function WorkspaceShell({
  title,
  subtitle,
  /** `fill` locks the shell to the viewport, for screens that scroll internally. */
  fill = false,
  /** Hide the header's small mascot avatar — chat's empty state shows a large one instead. */
  showMascot = true,
  /** Drop the header's glass background and hairline — for screens where the header should float over the page rather than read as a bar. */
  transparentHeader = false,
  /** Skip the header (and with it the hamburger/drawer) entirely — for a screen that is meant to carry no chrome at all. */
  hideHeader = false,
  actions,
  children,
}: {
  title?: string
  subtitle?: string
  fill?: boolean
  showMascot?: boolean
  transparentHeader?: boolean
  hideHeader?: boolean
  actions?: ReactNode
  children: ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const { t } = useI18n()
  const [menuOpen, setMenuOpen] = useState(false)

  if (hideHeader) {
    // No header row to share the grid with, so the content track must be told
    // to take the full height itself rather than sizing to its own content.
    return (
      <div className={`phone ${styles.shell}`} data-fill={fill} data-bare="true">
        <div className={styles.content}>{children}</div>
      </div>
    )
  }

  const navItems = [
    { href: '/dashboard', label: t.nav.dashboard, icon: <GridIcon /> },
    { href: '/chat', label: t.nav.chat, icon: <ChatIcon /> },
    { href: '/integrations', label: t.nav.integrations, icon: <PlugIcon /> },
  ]

  return (
    <div className={`phone ${styles.shell}`} data-fill={fill}>
      <header className={styles.header} data-transparent={transparentHeader}>
        <button
          type="button"
          className={`${styles.iconButton} lgPress`}
          onClick={() => setMenuOpen(true)}
          aria-label={t.nav.menu}
        >
          <HamburgerIcon />
        </button>

        {title ? (
          <div className={styles.headTitleWrap}>
            <div className={styles.headTitle}>{title}</div>
            {subtitle ? <div className={styles.headSub}>{subtitle}</div> : null}
          </div>
        ) : (
          <span />
        )}

        <div className={styles.headTrail}>
          {actions}
          {showMascot ? (
            <div className={styles.mascotSlot}>
              <Mascot size={42} />
            </div>
          ) : null}
        </div>
      </header>

      <div className={styles.content}>{children}</div>

      {menuOpen ? (
        <>
          <button
            type="button"
            className={styles.scrim}
            aria-label={t.common.cancel}
            onClick={() => setMenuOpen(false)}
          />
          <div className={`${styles.drawer} lg lgThick`} role="dialog" aria-modal="true">
            <div className={styles.drawerBrand}>
              <BrandMark className={styles.drawerBrandMark} />
            </div>

            <nav className={styles.drawerNav} aria-label={t.nav.workspace}>
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`${styles.navItem} lgPress`}
                  data-active={pathname === item.href}
                  aria-current={pathname === item.href ? 'page' : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.icon}
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className={styles.drawerDivider} />

            <div role="group" aria-label={t.nav.settings} className={styles.drawerSettings}>
              <div className={styles.sheetRow}>
                <span className={styles.sheetLabel}>{t.common.language}</span>
                <LanguageControl />
              </div>
              <div className={styles.sheetRow}>
                <span className={styles.sheetLabel}>{t.common.theme}</span>
                <ThemeControl />
              </div>
            </div>

            <div className={styles.drawerFoot}>
              <div className={styles.sheetUser}>
                <span className={styles.avatar} aria-hidden="true">
                  BR
                </span>
                <span>
                  <span className={styles.userName}>Bryan</span>
                  <br />
                  <span className={styles.userMail}>bryan@savameta.com</span>
                </span>
              </div>
              <button
                type="button"
                className={`${styles.navItem} ${styles.signOut}`}
                onClick={() => {
                  setMenuOpen(false)
                  router.push('/login')
                }}
              >
                <SignOutIcon />
                {t.nav.signOut}
              </button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
