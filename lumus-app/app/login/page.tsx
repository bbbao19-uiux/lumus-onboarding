'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { GlassButton, GlassCard, GlassField } from '@/components/glass/Glass'
import { BrandMark } from '@/components/mascot/BrandMark'
import { Mascot } from '@/components/mascot/Mascot'
import { useMascot } from '@/components/mascot/MascotContext'
import { Splash } from '@/components/shell/Splash'
import { useI18n } from '@/lib/i18n/I18nProvider'
import { OtpInput } from './OtpInput'
import styles from './login.module.css'

const DEMO_OTP = '000000'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const EMAIL_CONNECT_MS = 900

type Step = 'start' | 'otp'
type Pending = 'email' | null

function Spinner() {
  return <span className={styles.spinner} aria-hidden="true" />
}

export default function LoginPage() {
  const router = useRouter()
  const { t } = useI18n()
  const { pulse, say, setBaseMood } = useMascot()

  const [step, setStep] = useState<Step>('start')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [errors, setErrors] = useState<{ email?: string; otp?: string }>({})
  const [pending, setPending] = useState<Pending>(null)
  const [showSplash, setShowSplash] = useState(true)

  const submitEmail = (event: React.FormEvent) => {
    event.preventDefault()
    if (pending) return
    if (!EMAIL_RE.test(email)) {
      setErrors({ email: t.auth.emailError })
      pulse('angry', 900)
      return
    }
    setErrors({})
    setPending('email')
    setBaseMood('working')
    window.setTimeout(() => {
      setPending(null)
      setBaseMood('idle')
      setStep('otp')
      setOtp('')
    }, EMAIL_CONNECT_MS)
  }

  /** Runs the instant a 6th digit lands — there is no separate verify button to press. */
  const verifyOtp = (code: string) => {
    if (code !== DEMO_OTP) {
      setErrors({ otp: t.auth.otpError })
      pulse('angry', 1200)
      return
    }
    setErrors({})
    setPending('email')
    setBaseMood('working')
    pulse('happy', 1600)
    say(t.mascot.happy[0] ?? '')
    window.setTimeout(() => {
      // Hand the workspace a calm mascot rather than a stuck "working" one.
      setBaseMood('idle')
      router.push('/chat')
    }, 700)
  }

  return (
    <>
      {showSplash ? <Splash onDone={() => setShowSplash(false)} /> : null}
      <main className={`phone ${styles.page}`}>
        <div className={styles.topbar}>
          <BrandMark className={styles.brandMark} />
        </div>

        <div className={styles.hero} data-step={step}>
          <h1 className={styles.title}>{step === 'start' ? t.auth.title : t.auth.otpTitle}</h1>
          <p className={styles.subtitle}>
            {step === 'start' ? t.auth.subtitle : t.auth.otpSubtitle}
          </p>

          {/* The mascot belongs to the email step only. The code step is a
              six-box focus task with its own instructions and a shy-eyed
              reaction of its own; a 188px character above it just pushed the
              boxes down the screen for nothing. */}
          {step === 'start' ? (
            <div className={styles.mascotSlot}>
              <Mascot size={188} bubbleAlign="center" />
            </div>
          ) : null}

          <GlassCard className={styles.card} pad="lg" tone="thick">
            {step === 'start' ? (
              <form className={styles.form} onSubmit={submitEmail} noValidate>
                <GlassField
                  label={t.auth.emailLabel}
                  type="email"
                  name="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder={t.auth.emailPlaceholder}
                  value={email}
                  error={errors.email}
                  onChange={(event) => setEmail(event.target.value)}
                />

                <GlassButton type="submit" variant="primary" size="lg" full disabled={pending !== null}>
                  {pending === 'email' ? t.auth.signingIn : t.auth.continueWithEmail}
                </GlassButton>
              </form>
            ) : (
              <form
                className={styles.form}
                onSubmit={(event) => event.preventDefault()}
                noValidate
              >
                <p className={styles.sentTo}>
                  <strong>{email}</strong>
                </p>

                <OtpInput
                  value={otp}
                  onChange={(next) => {
                    setOtp(next)
                    if (errors.otp) setErrors({})
                    if (next.length === 6) verifyOtp(next)
                  }}
                  disabled={pending !== null}
                  invalid={Boolean(errors.otp)}
                  label={t.auth.otpTitle}
                  autoFocus
                />

                {errors.otp ? <p className={styles.error}>{errors.otp}</p> : null}

                {pending === 'email' ? (
                  <p className={styles.otpStatus}>
                    <Spinner />
                    {t.auth.signingIn}
                  </p>
                ) : null}

                <div className={styles.rowEnd} style={{ justifyContent: 'space-between' }}>
                  <button
                    type="button"
                    className={styles.link}
                    onClick={() => {
                      setStep('start')
                      setErrors({})
                    }}
                  >
                    {t.common.back}
                  </button>
                  <button type="button" className={styles.link}>
                    {t.auth.otpResend}
                  </button>
                </div>
              </form>
            )}
          </GlassCard>
        </div>
      </main>
    </>
  )
}
