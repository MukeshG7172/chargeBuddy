'use client'

import { useState } from 'react'
import {
  Banknote,
  Check,
  CheckCircle2,
  CircleCheck,
  Copy,
  CreditCard,
  Loader2,
  Phone,
  ShieldCheck,
  Zap,
} from 'lucide-react'

const CARD_SHADOW = 'shadow-[0_8px_10px_-6px_rgba(0,0,0,0.1),0_20px_25px_-5px_rgba(0,0,0,0.1)]'
const OTP_LENGTH = 6

const STAGES = {
  AWAITING_CHECKIN: { label: 'Awaiting Check-In', dot: 'bg-[#F59E0B]' },
  IN_PROGRESS: { label: 'Charging In Progress', dot: 'bg-[#00C853]' },
  COMPLETED: { label: 'Session Completed', dot: 'bg-[#006E2A]' },
  CANCELLED: { label: 'Cancelled', dot: 'bg-[#BA1A1A]' },
}

const STEP_ORDER = ['AWAITING_CHECKIN', 'IN_PROGRESS', 'COMPLETED']

export const formatRupees = (value) =>
  value == null
    ? '—'
    : `₹${Number(value).toLocaleString('en-IN', {
        minimumFractionDigits: Number.isInteger(Number(value)) ? 0 : 2,
        maximumFractionDigits: 2,
      })}`

export function StatusPill({ stage }) {
  const { label, dot } = STAGES[stage] || { label: stage, dot: 'bg-[#47464A]' }
  return (
    <span
      role="status"
      className="flex h-9 items-center gap-2 rounded-full bg-[#ECF5FE] px-4 text-[14px] font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
    >
      <span className={`size-2.5 rounded-full ${dot}`} />
      {label}
    </span>
  )
}

export function StatusSteps({ stage }) {
  const current = STEP_ORDER.indexOf(stage)
  if (current < 0) return null
  return (
    <ol aria-label="Session progress" className="m-0 mt-5 flex list-none gap-2 p-0">
      {STEP_ORDER.map((step, i) => (
        <li key={step} aria-current={i === current ? 'step' : undefined} className="min-w-0 flex-1">
          <span className={`block h-1 rounded-full ${i <= current ? 'bg-[#006E2A]' : 'bg-[#DBE4ED]'}`} />
          <span
            className={`mt-1.5 block truncate text-[12px] ${
              i === current ? 'font-semibold text-[#141D23]' : 'text-[#47464A]'
            }`}
          >
            {STAGES[step].label}
          </span>
        </li>
      ))}
    </ol>
  )
}

/** Ticket card: the 6-digit handshake PIN, with notched sides at the tear line. */
export function HandoverCard({ title, otp, slot, stage }) {
  const [copied, setCopied] = useState(false)
  const digits = String(otp || '').padEnd(OTP_LENGTH, '–').slice(0, OTP_LENGTH).split('')
  const awaiting = stage === 'AWAITING_CHECKIN'
  const pinState = awaiting ? 'Pin Active' : stage === 'CANCELLED' ? 'Pin Void' : 'Pin Verified'

  async function copy() {
    try {
      await navigator.clipboard.writeText(otp)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard can be blocked; the PIN is on screen.
    }
  }

  return (
    <section aria-label="Handover code" className={`relative min-w-0 rounded-[16px] bg-white ${CARD_SHADOW}`}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[16px]">
        <div className="absolute -top-20 -right-20 size-48 rounded-full bg-[#006E2A]/10 blur-[64px]" />
      </div>

      <div className="relative px-6 pt-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] font-semibold tracking-[0.04em] text-[#47464A] uppercase">
            Show code to host upon arrival
          </p>
          <ShieldCheck size={22} className="shrink-0 text-[#006E2A]" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-[18px] font-semibold">{title || 'Charger'}</h2>

        <div role="img" aria-label={`Check-in PIN ${otp || 'unavailable'}`} className="mt-5 grid grid-cols-6 gap-2">
          {digits.map((digit, i) => (
            <span
              key={i}
              className={`flex aspect-square items-center justify-center rounded-[12px] bg-[#E6EFF8] font-mono text-[24px] font-bold shadow-[0_1px_2px_rgba(0,0,0,0.05)] sm:text-[34px] ${
                awaiting ? 'text-[#141D23]' : 'text-[#47464A]/60'
              }`}
            >
              {digit}
            </span>
          ))}
        </div>
      </div>

      <div aria-hidden="true" className="relative mt-4 h-5">
        <span className="absolute top-0 -left-2.5 size-5 rounded-full bg-[#F6FAFF] shadow-[inset_-2px_0_3px_rgba(0,0,0,0.08)]" />
        <span className="absolute top-0 -right-2.5 size-5 rounded-full bg-[#F6FAFF] shadow-[inset_2px_0_3px_rgba(0,0,0,0.08)]" />
        <span className="absolute inset-x-6 top-1/2 border-0 border-t border-dashed border-[#DBE4ED]" />
      </div>

      <div className="relative flex flex-wrap items-center justify-between gap-2 px-6 pt-2 pb-5 text-[13px]">
        <p className="text-[#47464A]">Valid for Slot: {slot}</p>
        <div className="flex items-center gap-3">
          {awaiting && otp && (
            <button type="button" onClick={copy} className="flex items-center gap-1 text-[13px] text-[#141D23] print:hidden">
              {copied ? <CheckCircle2 size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy PIN'}
            </button>
          )}
          <span
            className={`font-semibold ${
              stage === 'CANCELLED' ? 'text-[#BA1A1A]' : 'text-[#006E2A]'
            }`}
          >
            {pinState}
          </span>
        </div>
      </div>
    </section>
  )
}

function ProgressRing({ percent, value, caption }) {
  const radius = 52
  const length = 2 * Math.PI * radius
  return (
    <div
      role="progressbar"
      aria-label="Energy delivered"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="relative size-[132px] shrink-0"
    >
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#DBE4ED" strokeWidth="12" />
        {percent > 0 && (
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="#006E2A"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={length}
            strokeDashoffset={length * (1 - percent / 100)}
            style={{ transition: 'stroke-dashoffset 0.6s ease' }}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[22px] font-bold">{value}</span>
        <span className="text-[11px] text-[#47464A]">{caption}</span>
      </div>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="min-w-0 rounded-[12px] bg-white px-1 py-2.5 text-center shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
      <p className="text-[11px] text-[#47464A]">{label}</p>
      <p className="mt-0.5 truncate text-[18px] font-semibold">{value}</p>
    </div>
  )
}

export function TelemetryCard({ deliveredKwh, targetKwh, timeLeft, speedKw, costLabel, cost }) {
  const percent =
    deliveredKwh != null && targetKwh > 0 ? Math.min(100, Math.round((deliveredKwh / targetKwh) * 100)) : 0

  return (
    <section aria-label="Live telemetry" className={`flex min-w-0 flex-col rounded-[16px] bg-[#ECF5FE] p-6 ${CARD_SHADOW}`}>
      <div className="flex items-center justify-between">
        <h2 className="text-[12px] font-semibold tracking-[0.04em] text-[#47464A] uppercase">Live Telemetry</h2>
        <Zap size={20} className="text-[#47464A]" aria-hidden="true" />
      </div>

      <div className="flex flex-1 items-center gap-5 py-4">
        <ProgressRing percent={percent} value={`${percent}%`} caption={timeLeft === '—' ? 'waiting' : `${timeLeft} left`} />
        <div className="min-w-0">
          <p className="text-[15px] font-semibold">
            {deliveredKwh != null ? `${deliveredKwh.toFixed(1)} kWh Delivered` : 'Not started'}
          </p>
          <p className="mt-1 text-[12px] text-[#47464A]">
            Target: {targetKwh > 0 ? `${targetKwh.toFixed(1)} kWh` : '—'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 border-0 border-t border-solid border-[#DBE4ED]/60 pt-4">
        <Stat label="Time Left" value={timeLeft} />
        <Stat label="Speed" value={speedKw != null ? `${speedKw} kW` : '—'} />
        <Stat label={costLabel} value={formatRupees(cost)} />
      </div>
    </section>
  )
}

/** Decorative code from the design. It does not encode a payment link. */
function SimulatedQr() {
  return (
    <svg viewBox="234 552.562 100 100" className="size-[100px]" shapeRendering="crispEdges" aria-hidden="true">
      <path
        fill="#141D23"
        d="M234 552.562h40v40h-40zM244 562.562v20h20v-20zM294 552.562h40v40h-40zM304 562.562v20h20v-20zM234 612.562h40v40h-40zM244 622.562v20h20v-20zM314 612.562v20h20v-20zM294 632.562h10v20h-10zM324 632.562h10v20h-10zM294 602.562h10v10h-10zM314 602.562h20v10h-20zM284 552.562h10v20h-10zM284 582.562h10v20h-10zM274 602.562h10v20h-10zM284 632.562h10v20h-10z"
      />
    </svg>
  )
}

export function UpiPaymentCard({
  upiId,
  amount,
  paid,
  reference,
  busy,
  busyMode,
  error,
  lockedReason,
  onRazorpayPay,
  onSimulatePay,
  onPay,
}) {
  const handlePrimaryRazorpay = onRazorpayPay || onPay
  const isRazorpayBusy = busy && busyMode !== 'simulate'
  const isSimulateBusy = busy && busyMode === 'simulate'

  return (
    <section
      aria-label="Razorpay and UPI payment"
      className={`flex flex-col gap-6 rounded-[16px] bg-white p-6 md:flex-row md:gap-8 ${CARD_SHADOW}`}
    >
      <div className="flex size-[200px] shrink-0 flex-col items-center justify-center gap-3 self-center rounded-[16px] bg-[#ECF5FE] shadow-[inset_0_2px_4px_rgba(0,0,0,0.05)] md:self-start">
        <div className="flex size-36 items-center justify-center rounded-[12px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <SimulatedQr />
        </div>
        <p className="text-[12px] text-[#47464A]">Scan to Pay Securely</p>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <h2 className="flex items-center gap-2 text-[18px] font-semibold">
          <Banknote size={20} className="text-[#006E2A]" aria-hidden="true" />
          Razorpay &amp; UPI Payment
        </h2>
        <p className="mt-1 text-[14px] text-[#47464A]">
          Pay online using Razorpay (Cards, UPI, NetBanking) or simulate instant payment settlement.
        </p>

        <div className="mt-4 flex min-h-8 flex-wrap items-center justify-between gap-2 rounded-[8px] bg-[#E6EFF8] px-2.5 py-1.5">
          <code className="min-w-0 font-mono text-[12px] break-all text-[#47464A]">
            {upiId || 'UPI / Razorpay order is issued on payment'}
          </code>
          <span className="text-[12px] font-semibold text-[#006E2A]">Razorpay · GPay / PhonePe / Cards</span>
        </div>

        {error && (
          <p role="alert" className="mt-3 rounded-[8px] bg-[#FFDAD6] px-3 py-2 text-[13px] text-[#93000A]">
            {error}
          </p>
        )}

        {paid ? (
          <div role="status" className="mt-4 flex min-h-14 flex-col items-center justify-center rounded-[12px] bg-[#E8F5E9] px-4 py-2 text-center">
            <p className="flex items-center gap-2 text-[16px] font-semibold text-[#006E2A]">
              <Check size={18} aria-hidden="true" />
              Payment Successful · {formatRupees(amount)}
            </p>
            {reference && <p className="text-[12px] break-all text-[#47464A]">Ref: {reference}</p>}
          </div>
        ) : (
          <>
            <div className="mt-4 flex flex-col gap-2.5 print:hidden">
              <button
                type="button"
                onClick={handlePrimaryRazorpay}
                disabled={busy || Boolean(lockedReason)}
                className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[12px] bg-[#0F0F11] text-[15px] font-semibold text-white shadow-[0_4px_12px_rgba(15,15,17,0.18)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isRazorpayBusy ? (
                  <Loader2 size={18} className="cb-spin" aria-hidden="true" />
                ) : (
                  <CreditCard size={18} aria-hidden="true" />
                )}
                {isRazorpayBusy ? 'Opening Razorpay Checkout…' : 'Pay with Razorpay'}
              </button>

              {onSimulatePay && (
                <button
                  type="button"
                  onClick={onSimulatePay}
                  disabled={busy || Boolean(lockedReason)}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-[12px] bg-[#00C853] text-[15px] font-semibold text-white shadow-[0_4px_6px_-4px_rgba(0,200,83,0.2),0_10px_15px_-3px_rgba(0,200,83,0.2)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSimulateBusy ? (
                    <Loader2 size={18} className="cb-spin" aria-hidden="true" />
                  ) : (
                    <CircleCheck size={18} aria-hidden="true" />
                  )}
                  {isSimulateBusy ? 'Simulating Razorpay Payment…' : 'Simulate Razorpay Payment Success'}
                </button>
              )}
            </div>
            {lockedReason && <p className="mt-2 text-center text-[12px] text-[#47464A]">{lockedReason}</p>}
          </>
        )}
      </div>
    </section>
  )
}

export function BookingDetailsCard({ booking, slot, children }) {
  const vehicle = [booking.vehicleMakeModel, booking.vehicleRegNumber && `(${booking.vehicleRegNumber})`]
    .filter(Boolean)
    .join(' ')
  const connector = [
    booking.connectorType?.replaceAll('_', ' '),
    booking.powerOutputKw && `${booking.powerOutputKw} kW`,
  ]
    .filter(Boolean)
    .join(' · ')
  const rows = [
    ['Booking ID', booking.id],
    ['Station', booking.chargerTitle],
    ['Address', booking.chargerAddress],
    ['Arrival Window', slot],
    ['Vehicle', vehicle],
    ['Connector & Speed', connector],
    ['Estimated Cost', booking.estimatedCost != null && formatRupees(booking.estimatedCost)],
    ['Final Cost', booking.finalCost != null && formatRupees(booking.finalCost)],
    ['Host', booking.hostName],
  ]

  return (
    <section aria-label="Booking details" className={`rounded-[16px] bg-white p-6 ${CARD_SHADOW}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[18px] font-semibold">Booking Details</h2>
        {booking.hostPhone && (
          <a
            href={`tel:${booking.hostPhone.replace(/\s/g, '')}`}
            className="flex items-center gap-2 text-[13px] font-semibold text-[#006E2A] no-underline"
          >
            <Phone size={14} aria-hidden="true" />
            Call Host: {booking.hostPhone}
          </a>
        )}
      </div>
      <dl className="m-0 mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-[12px] text-[#47464A]">{label}</dt>
              <dd className="m-0 text-[14px] font-semibold break-words">{value}</dd>
            </div>
          ))}
      </dl>
      <div className="mt-5 flex flex-wrap gap-2 border-0 border-t border-solid border-[#E6EFF8] pt-4 print:hidden">
        {children}
      </div>
    </section>
  )
}
