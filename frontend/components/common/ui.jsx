'use client'

// Shared building blocks for the host portal and account screens.
import { useEffect, useRef } from 'react'
import { Loader2, X } from 'lucide-react'
import '@/app/driver-tailwind.css'
import { fontVars } from './fonts'

export const cx = (...parts) => parts.filter(Boolean).join(' ')

export const card = 'rounded-2xl border border-solid border-[#E5E7EB] bg-white'
export const inset = 'rounded-2xl bg-[#F8F9FA] p-4'

const buttonBase =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-5 text-[14px] font-semibold no-underline disabled:cursor-not-allowed disabled:opacity-50'
export const primaryButton = `${buttonBase} bg-[#0F0F11] text-white`
export const secondaryButton = `${buttonBase} border border-solid border-[#E5E7EB] bg-white text-[#111111] hover:bg-[#F8F9FA]`
export const dangerButton = `${buttonBase} bg-[#E53935] text-white`

export const field =
  'min-h-11 w-full min-w-0 rounded-[12px] border border-solid border-[#E5E7EB] bg-white px-3 text-[14px] text-[#111111] outline-none focus:border-[#0F0F11] disabled:bg-[#F8F9FA] disabled:text-[#6B7280]'

const TONES = {
  green: 'bg-[#00C853]/10 text-[#00692C]',
  amber: 'bg-[#FFAB00]/15 text-[#8A5A00]',
  red: 'bg-[#E53935]/10 text-[#C62828]',
  slate: 'bg-[#F1F2F4] text-[#4B5563]',
  dark: 'bg-[#0F0F11] text-white',
}

export function Badge({ tone = 'slate', children }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap', TONES[tone])}>
      {children}
    </span>
  )
}

/** Single-choice row of round pills. `options`: [{ value, label, count? }] */
export function Pills({ label, options, value, onChange, disabled }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cx(
              'min-h-9 rounded-full border border-solid px-4 text-[13px] font-semibold disabled:cursor-not-allowed disabled:opacity-50',
              active ? 'border-[#0F0F11] bg-[#0F0F11] text-white' : 'border-[#E5E7EB] bg-white text-[#111111]'
            )}
          >
            {option.label}
            {option.count != null && <span className="cb-num ml-2 opacity-70">{option.count}</span>}
          </button>
        )
      })}
    </div>
  )
}

export function PageHeader({ title, description, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[28px] leading-tight font-bold tracking-[-0.4px]">{title}</h1>
        {description && <p className="mt-1 text-[14px] text-[#6B7280]">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}

export function Spinner() {
  return <Loader2 size={16} className="animate-spin" aria-hidden="true" />
}

export function Skeleton({ rows = 3, className = 'h-24' }) {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-3">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className={cx('animate-pulse rounded-2xl bg-[#F1F2F4]', className)} />
      ))}
    </div>
  )
}

/** Bottom sheet on phones, centred dialog from `sm` up. */
export function Sheet({ title, onClose, children, wide = false }) {
  const panel = useRef(null)
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => {
    const previous = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    if (!panel.current.contains(document.activeElement)) panel.current.focus()
    const onKey = (event) => event.key === 'Escape' && close.current?.()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  }, [])

  return (
    <div className={cx('driver-ui cb-ui fixed inset-0 z-[1100] flex items-end justify-center bg-black/50 text-[#111111] sm:items-center sm:p-4', fontVars)}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cx(
          'flex max-h-[92vh] w-full flex-col rounded-t-[28px] bg-white outline-none sm:rounded-[20px]',
          wide ? 'sm:max-w-[640px]' : 'sm:max-w-[460px]'
        )}
      >
        <div aria-hidden="true" className="mx-auto mt-3 h-1.5 w-10 shrink-0 rounded-full bg-[#E5E7EB] sm:hidden" />
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-2">
          <h2 className="text-[19px] font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#F8F9FA]">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto px-5 pb-6">{children}</div>
      </div>
    </div>
  )
}
