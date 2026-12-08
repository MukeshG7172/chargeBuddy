'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Loader2,
  MapPin,
  Printer,
  Share2,
  Square,
  X,
  Zap,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { apiGet, apiPost } from '@/lib/api'
import {
  buildRazorpayCallbackUrl,
  extractRazorpayCallbackFromSearchParams,
  openRazorpayCheckout,
  stripRazorpayCallbackParams,
} from '@/lib/razorpay'
import DriverHeader from '@/components/driver/DriverHeader'
import DriverFooter from '@/components/driver/DriverFooter'
import DriverBookingsView from '@/views/DriverBookingsView'
import useTicketBooking, { passStage } from '@/components/ticket/useTicketBooking'
import {
  BookingDetailsCard,
  HandoverCard,
  StatusPill,
  StatusSteps,
  TelemetryCard,
  UpiPaymentCard,
} from '@/components/ticket/PassPanels'
import '@/app/driver-tailwind.css'

const CANCEL_REASONS = [
  'Change of plans',
  'Found alternative charger',
  'Vehicle delayed or rerouted',
  'Host requested cancellation',
  'Other',
]

// Same charging-taper factor the backend uses to estimate energy for a slot.
const EXPECTED_EFFICIENCY = 0.85

const actionClass =
  'flex items-center gap-2 rounded-[8px] bg-[#E6EFF8] px-3 py-2 text-[13px] font-semibold text-[#141D23]'
const primaryClass = 'rounded-[8px] bg-[#0F0F11] px-4 py-2.5 text-[13px] font-semibold text-white'

function formatSlot(booking) {
  const start = new Date(booking.startTime)
  const end = new Date(booking.endTime)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '—'
  const time = (d) => d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase()
  const day = start.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
  return `${day}, ${time(start)} – ${time(end)}`
}

function formatRemainingTime(msLeft) {
  if (msLeft <= 0) return '0m'
  const totalSeconds = Math.ceil(msLeft / 1000)
  if (totalSeconds < 60) return `${totalSeconds}s`
  const minutes = Math.ceil(msLeft / 60000)
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h ? `${h}h ${m}m` : `${m}m`
}

function telemetryFor(booking, session, stage, nowMs) {
  const hours = (new Date(booking.endTime) - new Date(booking.startTime)) / 3600000
  const msLeft = Math.max(0, new Date(booking.endTime).getTime() - nowMs)
  const finalCost = booking.finalCost ?? session?.currentCost
  const started = stage === 'IN_PROGRESS' || stage === 'COMPLETED'
  return {
    deliveredKwh: started ? session?.energyDeliveredKwh ?? null : null,
    targetKwh: booking.powerOutputKw && hours > 0 ? booking.powerOutputKw * hours * EXPECTED_EFFICIENCY : null,
    timeLeft: stage === 'IN_PROGRESS' ? formatRemainingTime(msLeft) : stage === 'COMPLETED' ? '0m' : '—',
    speedKw: started ? session?.currentPowerKw ?? null : null,
    costLabel: started ? 'Cost' : 'Est. Cost',
    cost: stage === 'COMPLETED' ? finalCost : stage === 'IN_PROGRESS' ? session?.currentCost : booking.estimatedCost,
  }
}

/**
 * Prepare a Razorpay / UPI payment order for the booking's session without capturing yet.
 */
async function prepareBookingOrder(bookingId, callbackUrl = '') {
  const encoded = encodeURIComponent(bookingId)
  const session = (await apiGet(`/sessions/active?bookingId=${encoded}`))?.data
  // These endpoints fall back to the driver's latest session, so never pay without this check.
  if (!session?.id || session.bookingId !== bookingId) {
    throw new Error('No charging session is recorded for this booking.')
  }

  const order = (
    await apiPost('/payments/initiate', {
      sessionId: session.id,
      bookingId,
      paymentMethod: 'UPI_QR',
      ...(callbackUrl ? { callbackUrl } : {}),
    })
  )?.data
  if (!order?.paymentId || order.bookingId !== bookingId) {
    throw new Error('The payment service returned no order for this booking.')
  }
  if (order.status === 'CAPTURED') {
    const existing = (await apiGet(`/payments/session/${encodeURIComponent(session.id)}`))?.data
    return { order, receipt: existing }
  }
  return { order, receipt: null }
}

async function captureBookingOrder(
  order,
  {
    bookingId,
    sessionId,
    razorpayPaymentId,
    razorpayPaymentLinkId,
    razorpayPaymentLinkReferenceId,
    razorpayPaymentLinkStatus,
    razorpaySignature,
  },
) {
  const receipt = (
    await apiPost('/payments/verify', {
      ...(order?.paymentId ? { paymentId: order.paymentId } : {}),
      ...(order?.orderId ? { orderId: order.orderId } : {}),
      ...(bookingId ? { bookingId } : {}),
      ...(sessionId ? { sessionId } : {}),
      ...(razorpayPaymentId ? { razorpayPaymentId } : {}),
      ...(razorpayPaymentLinkId ? { razorpayPaymentLinkId } : {}),
      ...(razorpayPaymentLinkReferenceId ? { razorpayPaymentLinkReferenceId } : {}),
      ...(razorpayPaymentLinkStatus ? { razorpayPaymentLinkStatus } : {}),
      ...(razorpaySignature ? { razorpaySignature } : {}),
      simulateSuccess: false,
    })
  )?.data
  if (receipt?.status !== 'CAPTURED') throw new Error('The payment was not captured.')
  return receipt
}

function EndSessionDialog({ title, busy, error, onClose, onConfirm }) {
  return (
    <div className="fixed inset-0 z-[1100] grid place-items-center bg-[#0F0F11]/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="end-session-title"
        className="w-full max-w-[420px] rounded-[16px] bg-white p-6"
      >
        <h2 id="end-session-title" className="flex items-center gap-2 text-[16px] font-semibold text-[#141D23]">
          <Square size={18} className="text-[#BA1A1A]" aria-hidden="true" />
          End Charging Session?
        </h2>
        <p className="mt-3 text-[13px] text-[#47464A]">
          Are you sure you want to stop charging at <strong>{title}</strong>? Power delivery will stop and your
          session will be marked completed.
        </p>
        {error && (
          <p role="alert" className="mt-3 text-[13px] text-[#BA1A1A]">
            {error}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className={actionClass}>
            Keep Charging
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="flex items-center gap-2 rounded-[8px] bg-[#BA1A1A] px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-60"
          >
            {busy && <Loader2 size={13} className="cb-spin" aria-hidden="true" />}
            End Session
          </button>
        </div>
      </div>
    </div>
  )
}

function CancelDialog({ title, busy, error, onClose, onConfirm }) {
  const [reason, setReason] = useState(CANCEL_REASONS[0])
  return (
    <div className="fixed inset-0 z-[1100] grid place-items-center bg-[#0F0F11]/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-title"
        className="w-full max-w-[420px] rounded-[16px] bg-white p-6"
      >
        <h2 id="cancel-title" className="flex items-center gap-2 text-[16px] font-semibold text-[#BA1A1A]">
          <AlertTriangle size={20} aria-hidden="true" />
          Cancel Charging Reservation?
        </h2>
        <p className="mt-3 text-[13px] text-[#47464A]">
          Are you sure you want to cancel your reserved slot at <strong>{title}</strong>? The host will be notified and
          the slot will be released back to the community.
        </p>
        <label className="mt-4 block text-[12px] font-semibold">
          Cancellation Reason
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="mt-1.5 box-border w-full rounded-[8px] border border-solid border-[#DBE4ED] bg-white p-2 text-[13px]"
          >
            {CANCEL_REASONS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        {error && (
          <p role="alert" className="mt-3 text-[13px] text-[#BA1A1A]">
            {error}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={actionClass}>
            Keep Reservation
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onConfirm(reason)}
            className="flex items-center gap-2 rounded-[8px] bg-[#BA1A1A] px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-60"
          >
            {busy && <Loader2 size={13} className="cb-spin" aria-hidden="true" />}
            Confirm Cancellation
          </button>
        </div>
      </div>
    </div>
  )
}

function TicketPassContent({ requestedId }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, logout } = useAuth()
  const { booking, session, receipt, loading, error, refresh } = useTicketBooking(requestedId)

  // Results are tagged with their booking ID so they never show on another pass.
  const [payment, setPayment] = useState({ id: '', busy: false, mode: '', error: '', receipt: null })
  const [pendingOrder, setPendingOrder] = useState({ bookingId: '', order: null })
  const [cancel, setCancel] = useState({ open: false, busy: false, error: '' })
  const [endSession, setEndSession] = useState({ open: false, busy: false, error: '' })
  const [notice, setNotice] = useState('')
  const [nowMs, setNowMs] = useState(() => Date.now())
  const expiredRefreshRef = useRef('')
  const orderFetchedForRef = useRef('')
  const handledCallbackRef = useRef('')

  const currentStage = booking ? passStage(booking, nowMs) : ''

  useEffect(() => {
    const callback = extractRazorpayCallbackFromSearchParams(searchParams)
    if (!callback || !requestedId) return
    if (handledCallbackRef.current === callback.callbackKey) return
    handledCallbackRef.current = callback.callbackKey

    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', stripRazorpayCallbackParams(window.location.href))
    }

    if (callback.isFailed) {
      setPayment({
        id: requestedId,
        busy: false,
        mode: '',
        error: callback.errorDescription || 'Razorpay payment was cancelled or did not complete. Please try again.',
        receipt: null,
      })
      return
    }

    let live = true
    setPayment({ id: requestedId, busy: true, mode: 'razorpay', error: '', receipt: null })
    captureBookingOrder(
      { paymentId: callback.paymentId, orderId: callback.orderId },
      {
        bookingId: requestedId,
        razorpayPaymentId: callback.razorpayPaymentId,
        razorpayPaymentLinkId: callback.razorpayPaymentLinkId,
        razorpayPaymentLinkReferenceId: callback.razorpayPaymentLinkReferenceId,
        razorpayPaymentLinkStatus: callback.razorpayPaymentLinkStatus,
        razorpaySignature: callback.razorpaySignature,
      },
    )
      .then((paid) => {
        if (!live) return
        if (finishPaidRedirect(requestedId, paid)) return
        refresh()
      })
      .catch((verifyErr) => {
        if (!live) return
        setPayment({
          id: requestedId,
          busy: false,
          mode: '',
          error: `${verifyErr.message || 'Could not verify Razorpay payment.'} Ref: ${callback.razorpayPaymentId}`,
          receipt: null,
        })
      })

    return () => {
      live = false
    }
  }, [searchParams, requestedId, refresh])

  useEffect(() => {
    if (!booking?.id || currentStage !== 'COMPLETED') return
    if (receipt?.bookingId === booking.id && receipt?.status === 'CAPTURED') return
    if (orderFetchedForRef.current === booking.id) return
    orderFetchedForRef.current = booking.id
    let live = true
    prepareBookingOrder(booking.id)
      .then(({ order }) => {
        if (live && order) setPendingOrder({ bookingId: booking.id, order })
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [booking?.id, currentStage, receipt])

  useEffect(() => {
    if (!booking || currentStage !== 'IN_PROGRESS') return undefined
    setNowMs(Date.now())
    const timer = setInterval(() => {
      const now = Date.now()
      setNowMs(now)
      const endMs = new Date(booking.endTime).getTime()
      if (!Number.isNaN(endMs) && now >= endMs && expiredRefreshRef.current !== booking.id) {
        expiredRefreshRef.current = booking.id
        refresh()
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [booking, currentStage, refresh])

  function finishPaidRedirect(id, paidReceipt) {
    setPayment({ id, busy: false, mode: '', error: '', receipt: paidReceipt })
    if (paidReceipt?.status === 'CAPTURED' && paidReceipt.bookingId === id) {
      router.push(
        `/driver/impact?bookingId=${encodeURIComponent(id)}&sessionId=${encodeURIComponent(paidReceipt.sessionId)}`,
      )
      return true
    }
    return false
  }

  async function handleRazorpayPay() {
    const id = booking.id
    setPayment({ id, busy: true, mode: 'razorpay', error: '', receipt: null })
    try {
      const callbackUrl = buildRazorpayCallbackUrl({
        basePath: typeof window !== 'undefined' ? window.location.pathname : '/booking',
        params: { id },
      })
      const prepared =
        pendingOrder.bookingId === id && pendingOrder.order?.razorpayCheckoutUrl
          ? { order: pendingOrder.order, receipt: null }
          : await prepareBookingOrder(id, callbackUrl)
      if (prepared.order) setPendingOrder({ bookingId: id, order: prepared.order })
      if (prepared.receipt) {
        if (finishPaidRedirect(id, prepared.receipt)) return
        refresh()
        return
      }

      const { order } = prepared
      const result = await openRazorpayCheckout({
        order,
        user,
        callbackUrl,
        themeColor: '#006E2A',
        onSuccess: async (resp) => {
          setPayment({ id, busy: true, mode: 'razorpay', error: '', receipt: null })
          try {
            const paid = await captureBookingOrder(order, {
              bookingId: id,
              razorpayPaymentId: resp.razorpay_payment_id,
              razorpaySignature: resp.razorpay_signature,
            })
            if (finishPaidRedirect(id, paid)) return
            refresh()
          } catch (verifyErr) {
            setPayment({
              id,
              busy: false,
              mode: '',
              error: `${verifyErr.message || 'Could not verify Razorpay payment.'} Ref: ${resp.razorpay_payment_id}`,
              receipt: null,
            })
          }
        },
        onDismiss: () => {
          setPayment((prev) => (prev.id === id ? { ...prev, busy: false, mode: '' } : prev))
          refresh()
        },
        onFailed: (msg) => {
          setPayment({ id, busy: false, mode: '', error: msg, receipt: null })
          refresh()
        },
      })
      if (result?.redirected) return
    } catch (err) {
      setPayment({ id, busy: false, mode: '', error: err.message || 'Could not launch Razorpay checkout.', receipt: null })
    }
  }

  async function handleEndSession() {
    setEndSession({ open: true, busy: true, error: '' })
    try {
      const targetId = session?.bookingId === booking.id && session?.id ? session.id : booking.id
      await apiPost(`/sessions/${encodeURIComponent(targetId)}/stop`, {})
      setEndSession({ open: false, busy: false, error: '' })
      setNotice('Charging session ended and marked completed.')
      refresh()
    } catch (err) {
      setEndSession({ open: true, busy: false, error: err.message || 'Failed to end charging session.' })
    }
  }

  async function handleCancel(reason) {
    setCancel({ open: true, busy: true, error: '' })
    try {
      await apiPost(`/bookings/${encodeURIComponent(booking.id)}/cancel`, { reason })
      setCancel({ open: false, busy: false, error: '' })
      refresh()
    } catch (err) {
      setCancel({ open: true, busy: false, error: err.message || 'Failed to cancel booking.' })
    }
  }

  async function handleShare() {
    const url = `${window.location.origin}/booking?id=${encodeURIComponent(booking.id)}`
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'ChargeBuddy Booking Pass',
          text: `Here is my EV charging pass for ${booking.chargerTitle} (PIN: ${booking.checkinOtp})`,
          url,
        })
      } else {
        await navigator.clipboard.writeText(url)
        setNotice('Booking pass link copied to clipboard.')
        setTimeout(() => setNotice(''), 3000)
      }
    } catch {
      // Share sheet dismissed or clipboard blocked.
    }
  }

  function renderPass() {
    const stage = passStage(booking, nowMs)
    const slot = formatSlot(booking)
    const own = payment.id === booking.id
    const settled = (own && payment.receipt) || (receipt?.bookingId === booking.id ? receipt : null)
    const paid = settled?.status === 'CAPTURED'
    const awaiting = stage === 'AWAITING_CHECKIN'
    const canPay = stage === 'COMPLETED'
    const liveSession = session?.bookingId === booking.id ? session : null
    const lockedReason = awaiting
      ? 'Payment unlocks after the host verifies your PIN and the session ends.'
      : stage === 'IN_PROGRESS'
        ? 'Charging is in progress. The payment button will appear once you end the session or the timer runs out.'
        : stage === 'ENDED'
          ? 'This booking slot has ended without a charging session.'
          : stage === 'CANCELLED'
            ? 'This booking was cancelled.'
            : ''

    return (
      <>
        <StatusSteps stage={stage} />

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,559fr)_minmax(0,393fr)]">
          <HandoverCard title={booking.chargerTitle} otp={booking.checkinOtp} slot={slot} stage={stage} />
          <TelemetryCard {...telemetryFor(booking, liveSession, stage, nowMs)} />
        </div>

        <div className="mt-10 flex flex-col gap-6">
          <UpiPaymentCard
            upiId={
              settled?.hostVpa ||
              (pendingOrder.bookingId === booking.id ? pendingOrder.order?.upiId : '')
            }
            upiUri={pendingOrder.bookingId === booking.id ? pendingOrder.order?.upiUri : ''}
            qrPayload={
              pendingOrder.bookingId === booking.id
                ? pendingOrder.order?.qrPayload || pendingOrder.order?.upiUri
                : ''
            }
            qrImageUrl={
              pendingOrder.bookingId === booking.id ? pendingOrder.order?.razorpayQrImageUrl : ''
            }
            qrId={pendingOrder.bookingId === booking.id ? pendingOrder.order?.razorpayQrId : ''}
            amount={
              settled?.totalAmount ??
              (pendingOrder.bookingId === booking.id ? pendingOrder.order?.amount : null) ??
              booking.finalCost ??
              liveSession?.currentCost
            }
            paid={paid}
            canPay={canPay}
            reference={settled?.transactionReference}
            busy={own && payment.busy}
            error={own ? payment.error : ''}
            lockedReason={lockedReason}
            onRazorpayPay={handleRazorpayPay}
          />

          {stage === 'COMPLETED' && paid && (
            <div className="flex justify-center print:hidden">
              <button
                type="button"
                className="flex items-center gap-2 rounded-[10px] bg-[#0F0F11] px-5 py-3 text-[14px] font-semibold text-white"
                onClick={() =>
                  router.push(
                    `/driver/impact?bookingId=${encodeURIComponent(booking.id)}${
                      liveSession?.id ? `&sessionId=${encodeURIComponent(liveSession.id)}` : ''
                    }`,
                  )
                }
              >
                <span>View Session Impact &amp; Review</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          )}

          <BookingDetailsCard booking={booking} slot={slot}>
            {stage === 'IN_PROGRESS' && (
              <>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-[8px] bg-[#BA1A1A] px-3.5 py-2 text-[13px] font-semibold text-white"
                  onClick={() => setEndSession({ open: true, busy: false, error: '' })}
                >
                  <Square size={14} aria-hidden="true" />
                  End Charging Session
                </button>
                <button
                  type="button"
                  className={actionClass}
                  onClick={() => router.push(`/driver/live-session?bookingId=${encodeURIComponent(booking.id)}`)}
                >
                  <Zap size={14} aria-hidden="true" />
                  Open Live Telemetry
                </button>
              </>
            )}
            {booking.chargerAddress && (
              <a
                className={`${actionClass} no-underline`}
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(booking.chargerAddress)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MapPin size={14} aria-hidden="true" />
                Directions
              </a>
            )}
            <button type="button" className={actionClass} onClick={handleShare}>
              <Share2 size={14} aria-hidden="true" />
              Share Pass
            </button>
            <button type="button" className={actionClass} onClick={() => window.print()}>
              <Printer size={14} aria-hidden="true" />
              Print Pass
            </button>
            {awaiting && (
              <button
                type="button"
                className={actionClass}
                onClick={() => router.push(`/driver/reschedule?bookingId=${encodeURIComponent(booking.id)}`)}
              >
                <Calendar size={14} aria-hidden="true" />
                Reschedule
              </button>
            )}
            <button
              type="button"
              className={actionClass}
              onClick={() => router.push(`/driver/book?chargerId=${encodeURIComponent(booking.chargerId || '')}`)}
            >
              <Calendar size={14} aria-hidden="true" />
              Book Another Slot
            </button>
            {awaiting && (
              <button
                type="button"
                className={`${actionClass} !text-[#BA1A1A]`}
                onClick={() => setCancel({ open: true, busy: false, error: '' })}
              >
                <X size={14} aria-hidden="true" />
                Cancel Reservation
              </button>
            )}
          </BookingDetailsCard>
        </div>
      </>
    )
  }

  function renderEmpty() {
    return (
      <div
        role={loading ? 'status' : 'alert'}
        className="mx-auto mt-8 flex max-w-[560px] flex-col items-center gap-3 rounded-[12px] bg-[#ECF5FE] px-5 py-12 text-center"
      >
        {loading && <Loader2 size={28} className="cb-spin text-[#006E2A]" aria-hidden="true" />}
        <h2 className="text-[18px] font-semibold">
          {loading ? 'Loading Booking Pass…' : error ? 'Could not load this booking' : 'No bookings yet'}
        </h2>
        {!loading && <p className="text-[13px] text-[#47464A]">{error || 'Reserve a charger to get a handover pass.'}</p>}
        {!loading && (
          <div className="flex gap-2">
            {error && (
              <button type="button" className={primaryClass} onClick={refresh}>
                Try again
              </button>
            )}
            <button type="button" className={primaryClass} onClick={() => router.push('/driver/bookings')}>
              Back to My Bookings
            </button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="driver-ui flex min-h-screen w-full flex-col bg-[#F6FAFF] text-[#141D23]">
      <DriverHeader user={user} onLogout={logout} active="/driver/bookings" />

      <main className="mx-auto box-border w-full max-w-[1008px] flex-1 px-4 py-6 md:pt-[38px] md:pb-[64px]">
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            aria-label="Back to My Bookings"
            onClick={() => router.push('/driver/bookings')}
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#E6EFF8] print:hidden"
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-semibold tracking-[0.04em] text-[#47464A] uppercase">Session Pass</p>
            <h1 className="text-[24px] leading-tight font-semibold md:text-[28px]">Active Handover Pass</h1>
          </div>
          {booking && <StatusPill stage={passStage(booking, nowMs)} />}
        </div>

        {booking && error && (
          <p role="status" className="mt-4 text-[13px] text-[#8B5000]">
            Live updates are interrupted: {error}
          </p>
        )}
        {notice && (
          <p role="status" className="mt-4 text-[13px] text-[#006E2A]">
            {notice}
          </p>
        )}

        {booking ? renderPass() : renderEmpty()}
      </main>

      <DriverFooter />

      {endSession.open && booking && (
        <EndSessionDialog
          title={booking.chargerTitle}
          busy={endSession.busy}
          error={endSession.error}
          onClose={() => setEndSession({ open: false, busy: false, error: '' })}
          onConfirm={handleEndSession}
        />
      )}

      {cancel.open && booking && (
        <CancelDialog
          title={booking.chargerTitle}
          busy={cancel.busy}
          error={cancel.error}
          onClose={() => setCancel({ open: false, busy: false, error: '' })}
          onConfirm={handleCancel}
        />
      )}
    </div>
  )
}

export default function TicketView() {
  const params = useSearchParams()
  const pathname = usePathname()
  const requestedId = params.get('id') || params.get('bookingId') || ''

  if (!requestedId && (pathname === '/booking' || pathname === '/driver/bookings')) {
    return <DriverBookingsView />
  }

  return <TicketPassContent requestedId={requestedId} />
}
