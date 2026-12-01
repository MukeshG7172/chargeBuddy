'use client'

import { useEffect, useRef, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { verifyCheckinOtp } from '@/lib/api'
import { Sheet, Spinner, cx, inset, primaryButton } from '@/components/common/ui'
import { formatInr } from './dashboard/dashboardData'
import { payoutEstimate, slotLabel } from './bookingFacts'

const LENGTH = 6
const MAX_ATTEMPTS = 3
const LOCK_MS = 5 * 60 * 1000
const LOCK_KEY = 'chargebuddy_otp_lock'
const NO_LOCK = { attempts: 0, until: 0 }

/** Attempt counter kept in sessionStorage, so closing the dialog does not reset it. */
function useOtpLock() {
  const [lock, setLock] = useState(NO_LOCK)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    try {
      const stored = JSON.parse(window.sessionStorage.getItem(LOCK_KEY))
      if (stored) setLock(stored)
    } catch {
      // storage unavailable
    }
  }, [])

  useEffect(() => {
    if (lock.until <= Date.now()) return undefined
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [lock.until])

  const save = (next) => {
    setLock(next)
    try {
      window.sessionStorage.setItem(LOCK_KEY, JSON.stringify(next))
    } catch {
      // storage unavailable
    }
  }

  return { lock, save, remaining: Math.max(0, Math.ceil((lock.until - now) / 1000)) }
}

/** Six single-digit boxes with auto advance, backspace, arrows and paste. */
function OtpDigits({ digits, onChange, disabled, invalid }) {
  const boxes = useRef([])
  const focus = (index) => boxes.current[Math.max(0, Math.min(LENGTH - 1, index))]?.focus()

  useEffect(() => {
    if (!disabled && digits.every((d) => !d)) focus(0)
  }, [disabled, digits])

  const fill = (start, text) => {
    // A whole code (paste or one-time-code autofill) always starts at the first box.
    const from = text.length >= LENGTH ? 0 : start
    const next = [...digits]
    text
      .slice(0, LENGTH - from)
      .split('')
      .forEach((digit, offset) => {
        next[from + offset] = digit
      })
    onChange(next)
    focus(from + text.length)
  }

  const handleChange = (index, value) => {
    let text = value.replace(/\D/g, '')
    if (!text) {
      const next = [...digits]
      next[index] = ''
      onChange(next)
      return
    }
    // Typing into a filled box yields two characters: keep the new one.
    if (text.length === 2 && digits[index]) text = text.replace(digits[index], '')
    fill(index, text)
  }

  const handleKey = (index, event) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      event.preventDefault()
      const next = [...digits]
      next[index - 1] = ''
      onChange(next)
      focus(index - 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      focus(index - 1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      focus(index + 1)
    }
  }

  return (
    <div role="group" aria-label="6-digit check-in code" className="grid grid-cols-6 gap-1.5 sm:gap-2.5">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(node) => {
            boxes.current[index] = node
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          aria-label={`Digit ${index + 1}`}
          disabled={disabled}
          value={digit}
          onFocus={(event) => event.target.select()}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKey(index, event)}
          onPaste={(event) => {
            event.preventDefault()
            const text = event.clipboardData.getData('text').replace(/\D/g, '')
            if (text) fill(index, text)
          }}
          className={cx(
            'cb-num h-14 w-full min-w-0 rounded-[12px] border-2 border-solid bg-white p-0 text-center text-[26px] font-bold text-[#111111] outline-none focus:border-[#0F0F11] disabled:opacity-40 sm:h-16 sm:text-[30px]',
            invalid ? 'border-[#E53935]' : digit ? 'border-[#0F0F11]' : 'border-[#E5E7EB]'
          )}
        />
      ))}
    </div>
  )
}

export function BookingSummary({ booking }) {
  const payout = payoutEstimate(booking)
  const rows = [
    ['Driver', booking.driverName || 'EV driver'],
    ['Charger', booking.chargerTitle || '—'],
    ['Slot', slotLabel(booking)],
  ]
  return (
    <dl className={cx(inset, 'flex flex-col gap-2.5 text-[13px]')}>
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-[#6B7280]">{label}</dt>
          <dd className="min-w-0 text-right font-semibold break-words">{value}</dd>
        </div>
      ))}
      <div className="flex items-baseline justify-between gap-4 border-0 border-t border-solid border-[#E5E7EB] pt-2.5">
        <dt className="text-[#6B7280]">Estimated payout</dt>
        <dd className="cb-num text-[18px] font-bold">{payout == null ? '—' : formatInr(payout, 2)}</dd>
      </div>
    </dl>
  )
}

/** Code entry plus CTA. `booking` is optional; the code alone identifies it. */
export function CheckinPanel({ booking, onVerified }) {
  const [digits, setDigits] = useState(() => Array(LENGTH).fill(''))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { lock, save, remaining } = useOtpLock()
  const locked = remaining > 0
  const code = digits.join('')

  const submit = async (event) => {
    event.preventDefault()
    if (locked || busy) return
    if (code.length !== LENGTH) {
      setError('Enter all 6 digits of the driver code.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const result = await verifyCheckinOtp({ checkinOtp: code, chargerId: booking?.chargerId })
      save(NO_LOCK)
      setDigits(Array(LENGTH).fill(''))
      onVerified(result)
    } catch (err) {
      // Only a rejected code counts towards the lock, not network or server faults.
      if (![403, 404].includes(err.status)) {
        setError(err.message)
        return
      }
      const attempts = lock.attempts + 1
      if (attempts >= MAX_ATTEMPTS) {
        save({ attempts: 0, until: Date.now() + LOCK_MS })
        setError('Too many failed attempts. Check-in is locked for 5 minutes.')
      } else {
        save({ attempts, until: 0 })
        setError(`${err.message} Attempt ${attempts} of ${MAX_ATTEMPTS}.`)
      }
      setDigits(Array(LENGTH).fill(''))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <ShieldCheck size={22} aria-hidden="true" className="mt-0.5 shrink-0 text-[#00C853]" />
        <p className="text-[14px] text-[#111111]">
          Ask {booking?.driverName || 'the driver'} for the 6-digit code on their booking pass.
        </p>
      </div>
      {booking && <BookingSummary booking={booking} />}
      <OtpDigits
        digits={digits}
        disabled={locked || busy}
        invalid={Boolean(error)}
        onChange={(next) => {
          setDigits(next)
          setError('')
        }}
      />
      {error && (
        <p role="alert" className="text-[13px] font-medium text-[#E53935]">
          {error}
        </p>
      )}
      {locked && (
        <p className="text-[13px] font-semibold text-[#8A5A00]">
          Locked for <span className="cb-num">{Math.floor(remaining / 60)}m {remaining % 60}s</span>
        </p>
      )}
      <button type="submit" disabled={locked || busy || code.length !== LENGTH} className={cx(primaryButton, 'w-full')}>
        {busy && <Spinner />}
        Confirm Code &amp; Unlock Session
      </button>
    </form>
  )
}

export default function HostCheckinModal({ booking, onClose, onVerified }) {
  return (
    <Sheet title="Verify Check-In OTP" onClose={onClose}>
      <CheckinPanel booking={booking} onVerified={onVerified} />
    </Sheet>
  )
}
