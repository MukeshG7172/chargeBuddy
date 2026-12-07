'use client'

import { useState } from 'react'
import {
  Banknote,
  Check,
  CheckCircle2,
  CircleCheck,
  Copy,
  CreditCard,
  ExternalLink,
  Loader2,
  Phone,
  ShieldCheck,
  Zap,
} from 'lucide-react'
import QrCodeSvg from '@/components/common/QrCodeSvg'

const CARD_SHADOW = 'shadow-[0_8px_10px_-6px_rgba(0,0,0,0.1),0_20px_25px_-5px_rgba(0,0,0,0.1)]'
const OTP_LENGTH = 6

const STAGES = {
  AWAITING_CHECKIN: { label: 'Awaiting Check-In', dot: 'bg-[#F59E0B]' },
  IN_PROGRESS: { label: 'Charging In Progress', dot: 'bg-[#00C853]' },
  COMPLETED: { label: 'Ended', dot: 'bg-[#006E2A]' },
  ENDED: { label: 'Ended', dot: 'bg-[#6B7280]' },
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
  const pinState =
    awaiting ? 'Pin Active' : stage === 'CANCELLED' ? 'Pin Void' : stage === 'ENDED' ? 'Slot Ended' : 'Pin Verified'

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
              stage === 'CANCELLED' ? 'text-[#BA1A1A]' : stage === 'ENDED' ? 'text-[#47464A]' : 'text-[#006E2A]'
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

export function UpiPaymentCard({
  upiId,
  upiUri = '',
  qrPayload = '',
  qrImageUrl = '',
  qrId = '',
  amount,
  paid,
  canPay = true,
  reference,
  busy,
  busyMode = '',
  error,
  lockedReason,
  onRazorpayPay,
  onSimulatePay,
  onPay,
}) {
  const [copiedUpi, setCopiedUpi] = useState(false)
  const showPayButton = !paid && canPay && !lockedReason
  const handlePrimaryRazorpay = onRazorpayPay || onPay
  const isRazorpayBusy = busy && busyMode !== 'simulate'
  const isSimulateBusy = busy && busyMode === 'simulate'

  const effectiveQrValue =
    qrPayload ||
    upiUri ||
    (upiId && amount != null
      ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=ChargeBuddy&am=${Number(amount).toFixed(2)}&cu=INR`
      : upiId
        ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=ChargeBuddy&cu=INR`
        : 'upi://pay?pa=chargebuddy@razorpay&pn=ChargeBuddy&cu=INR')

  const copyUpi = async () => {
    if (!upiId) return
    try {
      await navigator.clipboard.writeText(upiId)
      setCopiedUpi(true)
      setTimeout(() => setCopiedUpi(false), 2000)
    } catch {
      // Clipboard blocked
    }
  }

  return (
    <section
      aria-label="Razorpay and UPI payment"
      className={`flex flex-col gap-6 rounded-[16px] bg-white p-6 md:flex-row md:gap-8 ${CARD_SHADOW}`}
    >
      <div className="flex w-[200px] shrink-0 flex-col items-center justify-center gap-2.5 self-center rounded-[16px] bg-[#ECF5FE] p-4 shadow-[inset_0_2px_4px_rgba(0,0,0,0.05)] md:self-start">
        <div className="flex size-[152px] items-center justify-center rounded-[12px] bg-white p-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <QrCodeSvg
            value={effectiveQrValue}
            imageUrl={qrImageUrl}
            size={132}
            label={`QR Code to pay ${formatRupees(amount)}`}
          />
        </div>
        <p className="text-center text-[11px] font-semibold text-[#141D23]">
          {qrId ? `Razorpay QR · ${qrId}` : 'Scan to Pay via UPI'}
        </p>
        {upiUri && showPayButton && (
          <a
            href={upiUri}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#006E2A] no-underline hover:underline print:hidden"
          >
            Open UPI App
            <ExternalLink size={11} aria-hidden="true" />
          </a>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <h2 className="flex items-center gap-2 text-[18px] font-semibold">
          <Banknote size={20} className="text-[#006E2A]" aria-hidden="true" />
          Razorpay &amp; UPI QR Payment
        </h2>
        <p className="mt-1 text-[14px] text-[#47464A]">
          Scan the UPI QR code directly, pay via Razorpay Checkout (Cards, UPI, NetBanking), or simulate settlement in test mode.
        </p>

        <div className="mt-4 flex min-h-8 flex-wrap items-center justify-between gap-2 rounded-[8px] bg-[#E6EFF8] px-2.5 py-1.5">
          <code className="min-w-0 font-mono text-[12px] break-all text-[#47464A]">
            {upiId || 'UPI / Razorpay QR loads when session ends'}
          </code>
          <div className="flex items-center gap-2">
            {upiId && (
              <button
                type="button"
                onClick={copyUpi}
                className="inline-flex items-center gap-1 rounded-[6px] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#141D23] hover:bg-[#F8FAFC]"
              >
                {copiedUpi ? <Check size={11} className="text-[#006E2A]" /> : <Copy size={11} />}
                {copiedUpi ? 'Copied' : 'Copy'}
              </button>
            )}
            <span className="text-[12px] font-semibold text-[#006E2A]">Razorpay · GPay / PhonePe / Cards</span>
          </div>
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
        ) : showPayButton ? (
          <div className="mt-4 flex flex-col gap-2.5 print:hidden">
            {handlePrimaryRazorpay && (
              <button
                type="button"
                onClick={handlePrimaryRazorpay}
                disabled={busy}
                className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[12px] bg-[#0F0F11] text-[15px] font-semibold text-white shadow-[0_4px_12px_rgba(15,15,17,0.18)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isRazorpayBusy ? (
                  <Loader2 size={18} className="cb-spin" aria-hidden="true" />
                ) : (
                  <CreditCard size={18} aria-hidden="true" />
                )}
                {isRazorpayBusy ? 'Opening Razorpay Checkout…' : `Pay with Razorpay (${formatRupees(amount)})`}
              </button>
            )}

            {onSimulatePay && (
              <button
                type="button"
                onClick={onSimulatePay}
                disabled={busy}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-[12px] bg-[#00C853] text-[15px] font-semibold text-white shadow-[0_4px_6px_-4px_rgba(0,200,83,0.2),0_10px_15px_-3px_rgba(0,200,83,0.2)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSimulateBusy ? (
                  <Loader2 size={18} className="cb-spin" aria-hidden="true" />
                ) : (
                  <CircleCheck size={18} aria-hidden="true" />
                )}
                {isSimulateBusy ? 'Processing Payment…' : 'Simulate UPI Payment Success'}
              </button>
            )}
          </div>
        ) : (
          <div role="status" className="mt-4 rounded-[12px] bg-[#ECF5FE] px-4 py-3 text-center text-[13px] font-medium text-[#47464A]">
            {lockedReason || 'Payment unlocks once your charging session ends.'}
          </div>
        )}
      </div>
    </section>
  )
}

export function BookingDetailsCard({ booking, slot, children }) {
  const hostPhone = booking.hostPhone === '+91 98765 12345' ? '04447818054' : booking.hostPhone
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
        {hostPhone && (
          <a
            href={`tel:${hostPhone.replace(/\s/g, '')}`}
            className="flex items-center gap-2 text-[13px] font-semibold text-[#006E2A] no-underline"
          >
            <Phone size={14} aria-hidden="true" />
            Call Host: {hostPhone}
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
