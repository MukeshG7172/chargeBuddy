'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  CircleCheck,
  Clock,
  Phone,
  PlugZap,
  RefreshCw,
  Square,
  XCircle,
  Zap,
} from 'lucide-react'
import { apiGet, apiPost, cancelBooking } from '@/lib/api'
import ErrorState from '@/components/common/ErrorState'
import {
  Badge,
  PageHeader,
  Sheet,
  Skeleton,
  Spinner,
  card,
  cx,
  dangerButton,
  field,
  inset,
  primaryButton,
  secondaryButton,
} from '@/components/common/ui'
import { CheckinPanel } from '@/components/host/HostCheckinModal'
import { estimatedKwh, slotLabel } from '@/components/host/bookingFacts'
import { formatInr, initialsOf } from '@/components/host/dashboard/dashboardData'
import { isBookingTimeOver } from '@/components/ticket/useTicketBooking'

const HOST_SHARE = 0.95
const CHECKABLE_STATUSES = new Set(['PENDING', 'CONFIRMED', 'RESCHEDULED'])

const STATUS_BADGE = {
  PENDING: { tone: 'amber', label: 'Pending' },
  CONFIRMED: { tone: 'dark', label: 'Confirmed' },
  RESCHEDULED: { tone: 'amber', label: 'Rescheduled' },
  IN_PROGRESS: { tone: 'green', label: 'Charging' },
  COMPLETED: { tone: 'green', label: 'Ended' },
  ENDED: { tone: 'slate', label: 'Ended' },
  CANCELLED: { tone: 'red', label: 'Cancelled' },
}

const STEPS = [
  { key: 'BOOKED', label: 'Booked' },
  { key: 'CHECKIN', label: 'Check-In' },
  { key: 'CHARGING', label: 'Charging' },
  { key: 'COMPLETED', label: 'Ended' },
]

function effectiveStatus(booking, nowMs) {
  if (!booking) return 'CONFIRMED'
  if (booking.status === 'CANCELLED') return 'CANCELLED'
  if (booking.status === 'COMPLETED') return 'COMPLETED'
  if (isBookingTimeOver(booking, nowMs)) {
    return booking.status === 'IN_PROGRESS' ? 'COMPLETED' : 'ENDED'
  }
  return booking.status || 'CONFIRMED'
}

function stepIndexFor(status) {
  if (status === 'CANCELLED' || status === 'ENDED') return -1
  if (status === 'COMPLETED') return 3
  if (status === 'IN_PROGRESS') return 2
  if (status === 'RESCHEDULED' || status === 'CONFIRMED' || status === 'PENDING') return 1
  return 0
}

function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`
  if (m > 0) return `${m}m ${String(sec).padStart(2, '0')}s`
  return `${sec}s`
}

function formatRemaining(endTime, nowMs) {
  const ms = new Date(endTime).getTime() - nowMs
  if (Number.isNaN(ms) || ms <= 0) return '0m'
  const totalSec = Math.ceil(ms / 1000)
  if (totalSec < 60) return `${totalSec}s`
  const mins = Math.ceil(ms / 60000)
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h ? `${h}h ${m}m` : `${m}m`
}

async function safeGetForBooking(path, bookingId) {
  try {
    const res = await apiGet(path)
    const data = res?.data
    return data?.bookingId === bookingId ? data : null
  } catch {
    return null
  }
}

function Stepper({ status }) {
  const activeIdx = stepIndexFor(status)
  if (activeIdx < 0) return null

  return (
    <section aria-label="Session progress" className={cx(card, 'p-5')}>
      <ol className="m-0 grid list-none grid-cols-4 gap-2 p-0 sm:gap-4">
        {STEPS.map((step, idx) => {
          const done = idx < activeIdx || (status === 'COMPLETED' && idx === activeIdx)
          const current = idx === activeIdx && status !== 'COMPLETED'
          return (
            <li key={step.key} className="flex min-w-0 flex-col gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={cx(
                    'flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold',
                    done
                      ? 'bg-[#00C853] text-white'
                      : current
                        ? 'bg-[#0F0F11] text-white'
                        : 'bg-[#F1F2F4] text-[#6B7280]'
                  )}
                >
                  {done ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : idx + 1}
                </span>
                <span
                  className={cx(
                    'h-1 flex-1 rounded-full',
                    done ? 'bg-[#00C853]' : current ? 'bg-[#0F0F11]' : 'bg-[#E5E7EB]'
                  )}
                />
              </div>
              <span
                className={cx(
                  'truncate text-[12px]',
                  current || done ? 'font-semibold text-[#111111]' : 'text-[#6B7280]'
                )}
              >
                {step.label}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function StopSessionSheet({ kwh, cost, busy, error, onClose, onConfirm }) {
  return (
    <Sheet title="Stop charging session?" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <AlertTriangle size={20} className="mt-0.5 shrink-0 text-[#E53935]" aria-hidden="true" />
          <p className="text-[14px] text-[#6B7280]">
            This will disengage the charger relay and finalize the session with{' '}
            <strong className="text-[#111111]">{kwh != null ? `${Number(kwh).toFixed(2)} kWh` : 'delivered energy'}</strong>
            {cost != null && (
              <>
                {' '}
                (<strong className="text-[#111111]">{formatInr(cost, 2)}</strong>)
              </>
            )}
            .
          </p>
        </div>
        {error && (
          <p role="alert" className="text-[13px] font-medium text-[#E53935]">
            {error}
          </p>
        )}
        <div className="flex flex-col gap-2.5">
          <button type="button" onClick={onConfirm} disabled={busy} className={cx(dangerButton, 'w-full')}>
            {busy && <Spinner />}
            Stop charging session
          </button>
          <button type="button" onClick={onClose} disabled={busy} className={cx(secondaryButton, 'w-full')}>
            Keep charging
          </button>
        </div>
      </div>
    </Sheet>
  )
}

function CancelBookingSheet({ booking, busy, error, onClose, onConfirm }) {
  const [reason, setReason] = useState('Host unavailable / schedule conflict')

  const submit = (event) => {
    event.preventDefault()
    onConfirm(reason.trim() || 'Cancelled by host')
  }

  return (
    <Sheet title="Cancel this booking?" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <p className="text-[14px] text-[#6B7280]">
          {booking.driverName || 'The driver'} will lose the slot {slotLabel(booking)}. This cannot be undone.
        </p>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          Cancellation reason
          <input
            className={field}
            type="text"
            maxLength={200}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="text-[13px] font-medium text-[#E53935]">
            {error}
          </p>
        )}
        <div className="flex flex-col gap-2.5">
          <button type="submit" disabled={busy} className={cx(dangerButton, 'w-full')}>
            {busy && <Spinner />}
            Cancel booking
          </button>
          <button type="button" onClick={onClose} disabled={busy} className={cx(secondaryButton, 'w-full')}>
            Keep booking
          </button>
        </div>
      </form>
    </Sheet>
  )
}

export default function HostBookingDetailPage({ bookingId, onShowToast }) {
  const [booking, setBooking] = useState(null)
  const [session, setSession] = useState(null)
  const [receipt, setReceipt] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [nowMs, setNowMs] = useState(() => Date.now())

  const [liveElapsed, setLiveElapsed] = useState(0)
  const [liveEnergy, setLiveEnergy] = useState(0)
  const [liveCost, setLiveCost] = useState(0)

  const [stopDialog, setStopDialog] = useState({ open: false, busy: false, error: '' })
  const [cancelDialog, setCancelDialog] = useState({ open: false, busy: false, error: '' })
  const [paymentBusy, setPaymentBusy] = useState(false)
  const [paymentError, setPaymentError] = useState('')

  const loadData = useCallback(
    async ({ silent = false } = {}) => {
      if (!bookingId) return
      if (!silent) {
        setLoading(true)
        setError(null)
      }
      try {
        const encoded = encodeURIComponent(bookingId)
        const bookingRes = await apiGet(`/bookings/${encoded}`)
        const data = bookingRes?.data
        if (!data?.id) throw new Error('Booking not found.')

        const fetchExtras = data.status === 'IN_PROGRESS' || data.status === 'COMPLETED'
        const [sess, pay] = await Promise.all([
          fetchExtras ? safeGetForBooking(`/sessions/active?bookingId=${encoded}`, data.id) : null,
          fetchExtras ? safeGetForBooking(`/payments/session/${encoded}`, data.id) : null,
        ])

        setBooking(data)
        setSession(sess)
        setReceipt(pay)
        setNowMs(Date.now())
        if (sess) {
          setLiveElapsed(sess.elapsedSeconds ?? 0)
          setLiveEnergy(Number(sess.energyDeliveredKwh ?? 0))
          setLiveCost(Number(sess.currentCost ?? 0))
        }
        setError(null)
      } catch (err) {
        if (!silent || !booking) {
          setError(err)
        }
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [bookingId, booking]
  )

  useEffect(() => {
    loadData()
  }, [bookingId]) // eslint-disable-line react-hooks/exhaustive-deps

  // Poll backend every 6s until booking is cancelled, slot ended unchecked-in, or completed & paid
  useEffect(() => {
    if (!booking) return undefined
    const settled = booking.status === 'COMPLETED' && receipt?.status === 'CAPTURED'
    const endedUnchecked = CHECKABLE_STATUSES.has(booking.status) && isBookingTimeOver(booking)
    if (booking.status === 'CANCELLED' || settled || endedUnchecked) return undefined
    const poll = setInterval(() => {
      if (!document.hidden) loadData({ silent: true })
    }, 6000)
    return () => clearInterval(poll)
  }, [booking, receipt, loadData])

  // Smooth 1s telemetry & countdown tick while charging
  useEffect(() => {
    if (!booking || booking.status !== 'IN_PROGRESS') return undefined
    const tick = setInterval(() => {
      const now = Date.now()
      setNowMs(now)
      if (session?.sessionStatus === 'STARTED') {
        const kw = Number(session.currentPowerKw ?? booking.powerOutputKw ?? 0)
        const energyStep = kw / 3600
        const rate = Number(session.pricePerKwh ?? 0)
        setLiveElapsed((prev) => prev + 1)
        setLiveEnergy((prev) => +(prev + energyStep).toFixed(3))
        setLiveCost((prev) => +(prev + energyStep * rate).toFixed(2))
      }
      if (isBookingTimeOver(booking, now)) {
        loadData({ silent: true })
      }
    }, 1000)
    return () => clearInterval(tick)
  }, [booking, session, loadData])

  const handleVerified = (result) => {
    onShowToast?.(
      `Verified. ${result?.driverName || booking?.driverName || 'Driver'} checked in at ${
        result?.chargerTitle || booking?.chargerTitle || 'your charger'
      }.`,
      'success'
    )
    loadData({ silent: true })
  }

  const handleStopSession = async () => {
    if (!booking) return
    setStopDialog({ open: true, busy: true, error: '' })
    try {
      const targetId = session?.id || booking.id
      await apiPost(`/sessions/${encodeURIComponent(targetId)}/stop`, {})
      setStopDialog({ open: false, busy: false, error: '' })
      onShowToast?.('Charging session stopped and finalized.', 'success')
      loadData({ silent: true })
    } catch (err) {
      setStopDialog({ open: true, busy: false, error: err.message || 'Could not stop session.' })
    }
  }

  const handleCancelBooking = async (reason) => {
    if (!booking) return
    setCancelDialog({ open: true, busy: true, error: '' })
    try {
      await cancelBooking(booking.id, reason)
      setCancelDialog({ open: false, busy: false, error: '' })
      onShowToast?.('Booking cancelled.', 'success')
      loadData({ silent: true })
    } catch (err) {
      setCancelDialog({ open: true, busy: false, error: err.message || 'Could not cancel booking.' })
    }
  }

  const handleConfirmPayment = async () => {
    if (!booking || !session?.id || session.bookingId !== booking.id) return
    setPaymentBusy(true)
    setPaymentError('')
    try {
      const order = (
        await apiPost('/payments/initiate', {
          sessionId: session.id,
          bookingId: booking.id,
          paymentMethod: 'UPI_QR',
        })
      )?.data
      if (!order?.paymentId || order.bookingId !== booking.id) {
        throw new Error('Could not create payment order for this session.')
      }
      if (order.status !== 'CAPTURED') {
        const verified = (
          await apiPost('/payments/verify', {
            paymentId: order.paymentId,
            orderId: order.orderId,
            simulateSuccess: true,
          })
        )?.data
        if (verified?.status !== 'CAPTURED') {
          throw new Error('Payment could not be captured.')
        }
        setReceipt(verified)
      }
      onShowToast?.('Payment confirmed and credited to your earnings.', 'success')
      loadData({ silent: true })
    } catch (err) {
      setPaymentError(err.message || 'Could not confirm payment.')
    } finally {
      setPaymentBusy(false)
    }
  }

  if (loading && !booking) {
    return (
      <>
        <Link
          href="/host/bookings"
          className="inline-flex items-center gap-2 self-start text-[13px] font-semibold text-[#6B7280] no-underline hover:text-[#111111]"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to sessions
        </Link>
        <Skeleton rows={3} className="h-36" />
      </>
    )
  }

  if (error && !booking) {
    return (
      <>
        <Link
          href="/host/bookings"
          className="inline-flex items-center gap-2 self-start text-[13px] font-semibold text-[#6B7280] no-underline hover:text-[#111111]"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to sessions
        </Link>
        <ErrorState title="Could not load booking" error={error} onRetry={() => loadData()} retrying={loading} />
      </>
    )
  }

  if (!booking) return null

  const status = effectiveStatus(booking, nowMs)
  const badge = STATUS_BADGE[status] || { tone: 'slate', label: status }
  const isCheckable = CHECKABLE_STATUSES.has(status)
  const isCharging = status === 'IN_PROGRESS'
  const isCompleted = status === 'COMPLETED'
  const isEndedNoCheckin = status === 'ENDED'
  const isCancelled = status === 'CANCELLED'
  const paid = receipt?.status === 'CAPTURED'

  const estKwh = estimatedKwh(booking)
  const deliveredKwh = session?.energyDeliveredKwh ?? (isCharging ? liveEnergy : null)
  const grossAmount =
    (paid ? receipt.totalAmount : null) ??
    booking.finalCost ??
    (isCharging ? liveCost : null) ??
    booking.estimatedCost
  const grossNum = grossAmount != null ? Number(grossAmount) : null
  const hostPayout = grossNum != null ? grossNum * HOST_SHARE : null
  const platformFee = grossNum != null ? grossNum * (1 - HOST_SHARE) : null
  const connector = [
    booking.connectorType?.replaceAll('_', ' '),
    booking.powerOutputKw != null ? `${booking.powerOutputKw} kW` : null,
  ]
    .filter(Boolean)
    .join(' · ')
  const vehicle = [booking.vehicleMakeModel, booking.vehicleRegNumber].filter(Boolean).join(' · ')

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/host/bookings"
          className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#6B7280] no-underline hover:text-[#111111]"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to sessions
        </Link>
        <Badge tone={badge.tone}>{badge.label}</Badge>
      </div>

      <PageHeader
        title={booking.chargerTitle || 'Booking session'}
        description={`${slotLabel(booking)}${booking.chargerAddress ? ` · ${booking.chargerAddress}` : ''}`}
      >
        {isCheckable && (
          <button
            type="button"
            onClick={() => setCancelDialog({ open: true, busy: false, error: '' })}
            className={cx(secondaryButton, 'text-[#E53935]')}
          >
            Cancel booking
          </button>
        )}
        <Link href={`/host/disputes?bookingId=${encodeURIComponent(booking.id)}`} className={secondaryButton}>
          <AlertOctagon size={15} aria-hidden="true" />
          Raise dispute
        </Link>
        <button type="button" onClick={() => loadData()} disabled={loading} className={secondaryButton}>
          {loading ? <Spinner /> : <RefreshCw size={15} aria-hidden="true" />}
          Refresh
        </button>
      </PageHeader>

      <Stepper status={status} />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        {/* Left Column: Driver, Vehicle & Settlement */}
        <div className="flex flex-col gap-4">
          <section className={cx(card, 'flex flex-col gap-4 p-5')}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#0F0F11] text-[14px] font-bold text-white">
                  {initialsOf(booking.driverName)}
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-[17px] font-bold">{booking.driverName || 'EV driver'}</h2>
                  <p className="truncate text-[13px] text-[#6B7280]">
                    {booking.driverEmail || 'Verified ChargeBuddy driver'}
                  </p>
                </div>
              </div>

              {booking.driverPhone && (
                <a
                  href={`tel:${booking.driverPhone.replace(/\s/g, '')}`}
                  className={cx(secondaryButton, 'min-h-9 rounded-xl px-3 text-[13px]')}
                >
                  <Phone size={14} aria-hidden="true" />
                  Call
                </a>
              )}
            </div>

            <dl className={cx(inset, 'grid grid-cols-1 gap-3 text-[13px] sm:grid-cols-2')}>
              <div className="min-w-0">
                <dt className="text-[12px] text-[#6B7280]">Vehicle</dt>
                <dd className="mt-0.5 font-semibold break-words">{vehicle || 'Not specified'}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[12px] text-[#6B7280]">Connector &amp; Power</dt>
                <dd className="mt-0.5 font-semibold break-words">{connector || 'Standard EV'}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[12px] text-[#6B7280]">Driver Phone</dt>
                <dd className="mt-0.5 font-semibold break-words">{booking.driverPhone || '—'}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[12px] text-[#6B7280]">Booking ID</dt>
                <dd className="cb-num mt-0.5 truncate font-semibold" title={booking.id}>
                  {booking.id}
                </dd>
              </div>
            </dl>
          </section>

          <section className={cx(card, 'flex flex-col gap-4 p-5')}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[16px] font-bold">Settlement Breakdown</h2>
              {paid ? (
                <Badge tone="green">
                  <CircleCheck size={12} aria-hidden="true" />
                  Paid
                </Badge>
              ) : (
                <Badge tone="slate">{isCancelled ? 'No charge' : 'Pending'}</Badge>
              )}
            </div>

            <dl className={cx(inset, 'flex flex-col gap-2.5 text-[13px]')}>
              <div className="flex justify-between gap-4">
                <dt className="text-[#6B7280]">Estimated Energy</dt>
                <dd className="cb-num font-semibold">{estKwh != null ? `${estKwh.toFixed(1)} kWh` : '—'}</dd>
              </div>
              {deliveredKwh != null && (
                <div className="flex justify-between gap-4">
                  <dt className="text-[#6B7280]">Delivered Energy</dt>
                  <dd className="cb-num font-semibold text-[#00692C]">{Number(deliveredKwh).toFixed(2)} kWh</dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-[#6B7280]">{booking.finalCost != null || paid ? 'Session Total' : 'Estimated Total'}</dt>
                <dd className="cb-num font-semibold">{grossNum != null ? formatInr(grossNum, 2) : '—'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#6B7280]">Platform Fee (5%)</dt>
                <dd className="cb-num text-[#6B7280]">{platformFee != null ? `-${formatInr(platformFee, 2)}` : '—'}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-0 border-t border-solid border-[#E5E7EB] pt-2.5">
                <dt className="font-semibold text-[#111111]">Net Host Payout (95%)</dt>
                <dd className="cb-num text-[18px] font-bold text-[#111111]">
                  {hostPayout != null ? formatInr(hostPayout, 2) : '—'}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Right Column: Interactive Status Panel */}
        <div className="flex flex-col gap-4">
          {isCheckable && (
            <section className={cx(card, 'flex flex-col gap-4 border-2 border-[#0F0F11] p-5 sm:p-6')}>
              <h2 className="text-[18px] font-bold">Driver Check-In</h2>
              <CheckinPanel key={booking.id} booking={booking} onVerified={handleVerified} />
            </section>
          )}

          {isCharging && (
            <section className={cx(card, 'flex flex-col gap-4 border-2 border-[#00C853] p-5 sm:p-6')}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="size-2.5 rounded-full bg-[#00C853]" aria-hidden="true" />
                  <h2 className="text-[18px] font-bold">Live Session Active</h2>
                </div>
                <Badge tone="green">
                  <Clock size={12} aria-hidden="true" />
                  {formatRemaining(booking.endTime, nowMs)} left
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className={inset}>
                  <p className="text-[12px] text-[#6B7280]">Elapsed Time</p>
                  <p className="cb-num mt-1 text-[22px] font-bold">{formatDuration(liveElapsed)}</p>
                </div>
                <div className={inset}>
                  <p className="text-[12px] text-[#6B7280]">Energy Delivered</p>
                  <p className="cb-num mt-1 text-[22px] font-bold text-[#00692C]">
                    {Number(liveEnergy).toFixed(2)} <span className="text-[13px] font-medium">kWh</span>
                  </p>
                </div>
                <div className={inset}>
                  <p className="text-[12px] text-[#6B7280]">Power Output</p>
                  <p className="cb-num mt-1 text-[22px] font-bold">
                    {session?.currentPowerKw ?? booking.powerOutputKw ?? '—'}{' '}
                    <span className="text-[13px] font-medium">kW</span>
                  </p>
                </div>
                <div className={inset}>
                  <p className="text-[12px] text-[#6B7280]">Current Accrual</p>
                  <p className="cb-num mt-1 text-[22px] font-bold">{formatInr(liveCost, 2)}</p>
                </div>
              </div>

              {paid && (
                <div className="flex items-center gap-2 rounded-2xl bg-[#00C853]/10 px-4 py-3 text-[13px] font-semibold text-[#00692C]">
                  <CheckCircle2 size={16} className="shrink-0" aria-hidden="true" />
                  <span>
                    UPI payment captured ({formatInr(receipt.totalAmount, 2)}). Charging stays active until ended or timer expires.
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => setStopDialog({ open: true, busy: false, error: '' })}
                className={cx(dangerButton, 'w-full')}
              >
                <Square size={15} aria-hidden="true" />
                Stop Charging Session
              </button>
            </section>
          )}

          {isCompleted && (
            <section className={cx(card, 'flex flex-col gap-4 p-5 sm:p-6')}>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 size={22} className="text-[#00C853]" aria-hidden="true" />
                <h2 className="text-[18px] font-bold">Session Ended</h2>
              </div>

              {paid ? (
                <div className="flex flex-col gap-1.5 rounded-2xl bg-[#00C853]/10 p-4 text-[13px] text-[#00692C]">
                  <p className="font-semibold">
                    Payment settled · {formatInr(receipt.totalAmount, 2)} (95% host share:{' '}
                    {formatInr(receipt.hostEarnings ?? Number(receipt.totalAmount) * HOST_SHARE, 2)})
                  </p>
                  {receipt.transactionReference && (
                    <p className="cb-num text-[12px] opacity-85">Ref: {receipt.transactionReference}</p>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-3 rounded-2xl bg-[#FFAB00]/15 p-4 text-[13px] text-[#8A5A00]">
                  <div className="flex items-start gap-2.5">
                    <Clock size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <p>
                      The charging session has ended. Awaiting driver UPI settlement of{' '}
                      <strong>{grossNum != null ? formatInr(grossNum, 2) : 'final bill'}</strong>.
                    </p>
                  </div>
                  {paymentError && (
                    <p role="alert" className="text-[12px] font-medium text-[#C62828]">
                      {paymentError}
                    </p>
                  )}
                  {session?.id && session.bookingId === booking.id && (
                    <button
                      type="button"
                      disabled={paymentBusy}
                      onClick={handleConfirmPayment}
                      className={cx(primaryButton, 'w-full')}
                    >
                      {paymentBusy ? <Spinner /> : <CircleCheck size={15} aria-hidden="true" />}
                      {paymentBusy ? 'Confirming Payment…' : 'Simulate UPI Received'}
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className={inset}>
                  <p className="text-[12px] text-[#6B7280]">Total Delivered</p>
                  <p className="cb-num mt-1 text-[20px] font-bold">
                    {deliveredKwh != null ? `${Number(deliveredKwh).toFixed(2)} kWh` : '—'}
                  </p>
                </div>
                <div className={inset}>
                  <p className="text-[12px] text-[#6B7280]">Session Duration</p>
                  <p className="cb-num mt-1 text-[20px] font-bold">
                    {session?.elapsedSeconds != null
                      ? formatDuration(session.elapsedSeconds)
                      : receipt?.durationMinutes != null
                        ? `${receipt.durationMinutes}m`
                        : '—'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link href="/host/earnings" className={primaryButton}>
                  <Zap size={15} aria-hidden="true" />
                  View earnings
                </Link>
                <Link href="/host/bookings" className={secondaryButton}>
                  All sessions
                </Link>
              </div>
            </section>
          )}

          {isEndedNoCheckin && (
            <section className={cx(card, 'flex flex-col gap-3 p-5 sm:p-6')}>
              <div className="flex items-center gap-2.5">
                <CalendarClock size={22} className="text-[#6B7280]" aria-hidden="true" />
                <h2 className="text-[18px] font-bold">Slot Ended</h2>
              </div>
              <p className="text-[14px] text-[#6B7280]">
                The scheduled window ({slotLabel(booking)}) ended without a driver check-in.
              </p>
              <Link href="/host/bookings" className={cx(secondaryButton, 'self-start')}>
                Back to sessions
              </Link>
            </section>
          )}

          {isCancelled && (
            <section className={cx(card, 'flex flex-col gap-3 p-5 sm:p-6')}>
              <div className="flex items-center gap-2.5">
                <XCircle size={22} className="text-[#E53935]" aria-hidden="true" />
                <h2 className="text-[18px] font-bold">Booking Cancelled</h2>
              </div>
              <p className="text-[14px] text-[#6B7280]">
                This reservation was cancelled and the time slot was released.
              </p>
              <Link href="/host/bookings" className={cx(secondaryButton, 'self-start')}>
                Back to sessions
              </Link>
            </section>
          )}
        </div>
      </div>

      {stopDialog.open && (
        <StopSessionSheet
          kwh={liveEnergy}
          cost={liveCost}
          busy={stopDialog.busy}
          error={stopDialog.error}
          onClose={() => setStopDialog({ open: false, busy: false, error: '' })}
          onConfirm={handleStopSession}
        />
      )}

      {cancelDialog.open && (
        <CancelBookingSheet
          booking={booking}
          busy={cancelDialog.busy}
          error={cancelDialog.error}
          onClose={() => setCancelDialog({ open: false, busy: false, error: '' })}
          onConfirm={handleCancelBooking}
        />
      )}
    </>
  )
}
