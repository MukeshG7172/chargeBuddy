'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { AlertTriangle, ArrowLeft, Calendar, Loader2, MapPin, Printer, Share2, X, Zap } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { apiGet, apiPost } from '@/lib/api'
import { openRazorpayCheckout } from '@/lib/razorpay'
import DriverHeader from '@/components/driver/DriverHeader'
import DriverFooter from '@/components/driver/DriverFooter'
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

function formatMinutes(minutes) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h ? `${h}h ${m}m` : `${m}m`
}

function telemetryFor(booking, session, stage) {
  const hours = (new Date(booking.endTime) - new Date(booking.startTime)) / 3600000
  const minutesLeft = Math.max(0, Math.ceil((new Date(booking.endTime) - Date.now()) / 60000))
  const finalCost = booking.finalCost ?? session?.currentCost
  const started = stage === 'IN_PROGRESS' || stage === 'COMPLETED'
  return {
    deliveredKwh: started ? session?.energyDeliveredKwh ?? null : null,
    targetKwh: booking.powerOutputKw && hours > 0 ? booking.powerOutputKw * hours * EXPECTED_EFFICIENCY : null,
    timeLeft: stage === 'IN_PROGRESS' ? formatMinutes(minutesLeft) : stage === 'COMPLETED' ? '0m' : '—',
    speedKw: started ? session?.currentPowerKw ?? null : null,
    costLabel: started ? 'Cost' : 'Est. Cost',
    cost: stage === 'COMPLETED' ? finalCost : stage === 'IN_PROGRESS' ? session?.currentCost : booking.estimatedCost,
  }
}

/**
 * Prepare the booking's charging session and create/retrieve the payment order:
 * stop the session if it is still running, then call /payments/initiate.
 */
async function prepareBookingOrder(bookingId) {
  const encoded = encodeURIComponent(bookingId)
  const session = (await apiGet(`/sessions/active?bookingId=${encoded}`))?.data
  // These endpoints fall back to the driver's latest session, so never pay without this check.
  if (!session?.id || session.bookingId !== bookingId) {
    throw new Error('No charging session is recorded for this booking.')
  }
  if (session.sessionStatus !== 'TERMINATED') {
    await apiPost(`/sessions/${encodeURIComponent(session.id)}/stop`, {})
  }

  const order = (
    await apiPost('/payments/initiate', { sessionId: session.id, bookingId, paymentMethod: 'UPI_QR' })
  )?.data
  if (!order?.paymentId || order.bookingId !== bookingId) {
    throw new Error('The payment service returned no order for this booking.')
  }
  if (order.status === 'CAPTURED') {
    const existingReceipt = (await apiGet(`/payments/session/${encodeURIComponent(session.id)}`))?.data
    return { order, receipt: existingReceipt }
  }
  return { order, receipt: null }
}

async function captureBookingOrder(order, { razorpayPaymentId, razorpaySignature, simulateSuccess }) {
  const receipt = (
    await apiPost('/payments/verify', {
      paymentId: order.paymentId,
      orderId: order.orderId,
      ...(razorpayPaymentId ? { razorpayPaymentId } : {}),
      ...(razorpaySignature ? { razorpaySignature } : {}),
      simulateSuccess: Boolean(simulateSuccess),
    })
  )?.data
  if (receipt?.status !== 'CAPTURED') throw new Error('The payment was not captured.')
  return receipt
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

export default function TicketView() {
  const router = useRouter()
  const params = useSearchParams()
  const { user, logout } = useAuth()
  const requestedId = params.get('id') || params.get('bookingId') || ''
  const { booking, session, receipt, loading, error, refresh } = useTicketBooking(requestedId)

  // Results are tagged with their booking ID so they never show on another pass.
  const [payment, setPayment] = useState({ id: '', busy: false, mode: '', error: '', receipt: null })
  const [cancel, setCancel] = useState({ open: false, busy: false, error: '' })
  const [notice, setNotice] = useState('')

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
      const { order, receipt: alreadyPaid } = await prepareBookingOrder(id)
      if (alreadyPaid) {
        if (finishPaidRedirect(id, alreadyPaid)) return
        refresh()
        return
      }

      await openRazorpayCheckout({
        order,
        user,
        themeColor: '#006E2A',
        onSuccess: async (resp) => {
          setPayment({ id, busy: true, mode: 'razorpay', error: '', receipt: null })
          try {
            const paid = await captureBookingOrder(order, {
              razorpayPaymentId: resp.razorpay_payment_id,
              razorpaySignature: resp.razorpay_signature,
              simulateSuccess: false,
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
    } catch (err) {
      setPayment({ id, busy: false, mode: '', error: err.message || 'Could not launch Razorpay checkout.', receipt: null })
    }
  }

  async function handleSimulatePay() {
    const id = booking.id
    setPayment({ id, busy: true, mode: 'simulate', error: '', receipt: null })
    try {
      const { order, receipt: alreadyPaid } = await prepareBookingOrder(id)
      const paid = alreadyPaid || (await captureBookingOrder(order, { simulateSuccess: true }))
      if (finishPaidRedirect(id, paid)) return
    } catch (err) {
      setPayment({ id, busy: false, mode: '', error: err.message || 'Simulated payment failed.', receipt: null })
    }
    refresh()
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
    const stage = passStage(booking.status)
    const slot = formatSlot(booking)
    const own = payment.id === booking.id
    const settled = (own && payment.receipt) || (receipt?.bookingId === booking.id ? receipt : null)
    const paid = settled?.status === 'CAPTURED'
    const awaiting = stage === 'AWAITING_CHECKIN'
    const liveSession = session?.bookingId === booking.id ? session : null
    const lockedReason = awaiting
      ? 'Payment unlocks after the host verifies your PIN.'
      : stage === 'CANCELLED'
        ? 'This booking was cancelled.'
        : ''

    return (
      <>
        <StatusSteps stage={stage} />

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,559fr)_minmax(0,393fr)]">
          <HandoverCard title={booking.chargerTitle} otp={booking.checkinOtp} slot={slot} stage={stage} />
          <TelemetryCard {...telemetryFor(booking, liveSession, stage)} />
        </div>

        <div className="mt-10 flex flex-col gap-6">
          <UpiPaymentCard
            upiId={settled?.hostVpa}
            amount={settled?.totalAmount}
            paid={paid}
            reference={settled?.transactionReference}
            busy={own && payment.busy}
            busyMode={own ? payment.mode : ''}
            error={own ? payment.error : ''}
            lockedReason={lockedReason}
            onRazorpayPay={handleRazorpayPay}
            onSimulatePay={handleSimulatePay}
          />
          {stage === 'IN_PROGRESS' && !paid && (
            <p className="-mt-4 text-center text-[12px] text-[#8B5000] print:hidden">
              Paying now stops the charging session and bills the energy delivered so far.
            </p>
          )}

          <BookingDetailsCard booking={booking} slot={slot}>
            {stage === 'IN_PROGRESS' && (
              <button
                type="button"
                className={actionClass}
                onClick={() => router.push(`/driver/live-session?bookingId=${encodeURIComponent(booking.id)}`)}
              >
                <Zap size={14} aria-hidden="true" />
                Open Live Telemetry
              </button>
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
            {(awaiting || stage === 'IN_PROGRESS') && (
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
            <button type="button" className={primaryClass} onClick={() => router.push('/driver')}>
              Back to Live Map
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
            aria-label="Back to Live Map"
            onClick={() => router.push('/driver')}
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#E6EFF8] print:hidden"
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-semibold tracking-[0.04em] text-[#47464A] uppercase">Session Pass</p>
            <h1 className="text-[24px] leading-tight font-semibold md:text-[28px]">Active Handover Pass</h1>
          </div>
          {booking && <StatusPill stage={passStage(booking.status)} />}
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
