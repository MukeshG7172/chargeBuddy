'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { apiPost } from '@/lib/api'

const MAX_ATTEMPTS = 3
const LOCK_MS = 5 * 60 * 1000
const button = 'flex h-9 items-center justify-center gap-2 rounded-full px-5 text-[14px] disabled:cursor-not-allowed disabled:opacity-50'

function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-[440px] rounded-[12px] bg-white p-6">
        <h2 className="text-[20px] font-semibold">{title}</h2>
        {children}
      </div>
    </div>
  )
}

/** `lock` lives in the parent so closing the dialog does not reset the attempt count. */
export function OtpModal({ booking, lock, onLockChange, now, onClose, onVerified }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const inputRef = useRef(null)
  const remaining = Math.max(0, Math.ceil((lock.until - now) / 1000))
  const locked = remaining > 0

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    if (locked || busy) return
    if (code.length !== 6) {
      setError('Enter all 6 digits of the driver code.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const res = await apiPost('/bookings/verify-otp', { checkinOtp: code, chargerId: booking.chargerId })
      onLockChange({ attempts: 0, until: 0 })
      onVerified(res?.data || res)
    } catch (err) {
      // Only a rejected code counts towards the lock, not network or server faults.
      if (!/invalid|expired|another host/i.test(err.message)) {
        setError(err.message)
        return
      }
      const attempts = lock.attempts + 1
      if (attempts >= MAX_ATTEMPTS) {
        onLockChange({ attempts: 0, until: Date.now() + LOCK_MS })
        setError('Too many failed attempts. Check-in is locked for 5 minutes.')
      } else {
        onLockChange({ attempts, until: 0 })
        setError(`${err.message} Attempt ${attempts} of ${MAX_ATTEMPTS}.`)
      }
      setCode('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title="Verify Check-In OTP" onClose={onClose}>
      <p className="mt-2 text-[14px] text-[#47464A]">
        Ask {booking.driverName || 'the driver'} for the 6-digit code on their booking pass.
      </p>
      <form onSubmit={submit} className="mt-4">
        <input
          ref={inputRef}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          aria-label="6-digit check-in code"
          disabled={locked}
          value={code}
          onChange={(e) => {
            setCode(e.target.value.replace(/\D/g, '').slice(0, 6))
            setError('')
          }}
          className="box-border h-14 w-full rounded-[8px] border border-solid border-[#DBE4ED] bg-[#F6FAFF] text-center font-mono text-[28px] tracking-[0.5em] outline-none focus:border-[#006E2A] disabled:opacity-50"
        />
        {error && (
          <p role="alert" className="mt-2 text-[13px] text-[#BA1A1A]">
            {error}
          </p>
        )}
        {locked && (
          <p className="mt-2 text-[13px] font-semibold text-[#92400E]">
            Locked for {Math.floor(remaining / 60)}m {remaining % 60}s
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2.5">
          <button type="button" onClick={onClose} className={`${button} bg-[#E6EFF8] text-[#141D23]`}>
            Cancel
          </button>
          <button type="submit" disabled={locked || busy} className={`${button} bg-black text-white`}>
            {busy && <Loader2 size={14} className="animate-spin" />}
            Verify and start session
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function ConfirmStatusModal({ status, charger, onClose, onConfirm }) {
  return (
    <Modal title={`Set charger to ${status}?`} onClose={onClose}>
      <p className="mt-2 text-[14px] leading-[1.5] text-[#47464A]">
        {charger.title} will be hidden from nearby drivers. Existing bookings are not cancelled. Manage them under
        Sessions.
      </p>
      <div className="mt-5 flex justify-end gap-2.5">
        <button type="button" onClick={onClose} className={`${button} bg-[#E6EFF8] text-[#141D23]`}>
          Keep current status
        </button>
        <button type="button" onClick={onConfirm} className={`${button} bg-black text-white`}>
          Confirm
        </button>
      </div>
    </Modal>
  )
}
