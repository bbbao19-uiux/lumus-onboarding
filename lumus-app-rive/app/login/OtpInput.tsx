'use client'

import { useRef } from 'react'
import styles from './login.module.css'

export type OtpInputProps = {
  value: string
  onChange: (next: string) => void
  length?: number
  invalid?: boolean
  disabled?: boolean
  autoFocus?: boolean
  label: string
}

/**
 * Six single-character boxes. Each box carries data-secret so the mascot
 * treats the whole group the way it treats a password field.
 */
export function OtpInput({
  value,
  onChange,
  length = 6,
  invalid = false,
  disabled = false,
  autoFocus = false,
  label,
}: OtpInputProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([])

  const focusBox = (index: number) => {
    refs.current[Math.max(0, Math.min(length - 1, index))]?.focus()
  }

  const setChar = (index: number, char: string) => {
    const chars = value.padEnd(length, ' ').split('')
    chars[index] = char || ' '
    onChange(chars.join('').replace(/\s+$/, ''))
  }

  /** Spread consecutive digits across boxes starting at `index`, then focus past the last one filled. */
  const distribute = (index: number, digits: string) => {
    const chars = value.padEnd(length, ' ').split('')
    for (let i = 0; i < digits.length && index + i < length; i += 1) {
      chars[index + i] = digits[i] ?? ' '
    }
    onChange(chars.join('').replace(/\s+$/, ''))
    focusBox(index + digits.length)
  }

  return (
    <div className={styles.otpGrid} role="group" aria-label={label}>
      {Array.from({ length }, (_, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el
          }}
          className={styles.otpBox}
          data-secret="true"
          data-invalid={invalid}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          aria-label={`${label} ${index + 1}`}
          autoFocus={autoFocus && index === 0}
          value={value[index] ?? ''}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, '')
            // SMS-code autofill on some mobile browsers ignores maxLength and
            // drops the whole code into whichever box is focused; treat that
            // the same as a paste instead of keeping only its first digit.
            if (digits.length > 1) {
              distribute(index, digits.slice(0, length - index))
              return
            }
            setChar(index, digits)
            if (digits) focusBox(index + 1)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Backspace' && !value[index]) {
              event.preventDefault()
              setChar(index - 1, '')
              focusBox(index - 1)
            }
            if (event.key === 'ArrowLeft') {
              event.preventDefault()
              focusBox(index - 1)
            }
            if (event.key === 'ArrowRight') {
              event.preventDefault()
              focusBox(index + 1)
            }
          }}
          onPaste={(event) => {
            event.preventDefault()
            const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
            if (!pasted) return
            onChange(pasted)
            focusBox(pasted.length)
          }}
        />
      ))}
    </div>
  )
}
