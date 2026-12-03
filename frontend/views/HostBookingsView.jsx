'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { CalendarClock } from 'lucide-react'
import { cancelBooking, getHostBookings } from '@/lib/api'
import useApi from '@/components/common/useApi'
import EmptyState from '@/components/common/EmptyState'
import ErrorState from '@/components/common/ErrorState'
import {
  Badge,
  PageHeader,
  Pills,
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
import HostCheckinModal from '@/components/host/HostCheckinModal'
import { estimatedKwh, payoutEstimate, slotLabel } from '@/components/host/bookingFacts'
import { formatInr, initialsOf, isCheckable } from '@/components/host/dashboard/dashboardData'

const UPCOMING_STATUSES = ['PENDING', 'CONFIRMED', 'RESCHEDULED']

const TABS = [
  { value: 'upcoming', label: 'Upcoming', statuses: UPCOMING_STATUSES },
  { value: 'active', label: 'Active', statuses: ['IN_PROGRESS'] },
  { value: 'completed', label: 'Completed', statuses: ['COMPLETED'] },
  { value: 'cancelled', label: 'Cancelled', statuses: ['CANCELLED'] },
  { value: 'expired', label: 'Expired', statuses: UPCOMING_STATUSES },
]

const STATUS_BADGE = {
  PENDING: { tone: 'amber', label: 'Pending' },
  CONFIRMED: { tone: 'dark', label: 'Confirmed' },
  RESCHEDULED: { tone: 'amber', label: 'Rescheduled' },
  IN_PROGRESS: { tone: 'green', label: 'Charging' },
  COMPLETED: { tone: 'slate', label: 'Completed' },
  CANCELLED: { tone: 'red', label: 'Cancelled' },
  EXPIRED: { tone: 'slate', label: 'Expired' },
}

function isUpcomingBooking(booking, now) {
  if (!UPCOMING_STATUSES.includes(booking.status)) return false
  const boundary = new Date(booking.endTime || booking.startTime)
  return !Number.isNaN(boundary.getTime()) && boundary > now
}

function isExpiredBooking(booking, now) {
  if (!UPCOMING_STATUSES.includes(booking.status)) return false
  const boundary = new Date(booking.endTime || booking.startTime)
  return !Number.isNaN(boundary.getTime()) && boundary <= now
}

function matchesBookingTab(booking, tabConfig, now) {
  if (!tabConfig.statuses.includes(booking.status)) return false
  if (tabConfig.value === 'upcoming') return isUpcomingBooking(booking, now)
  if (tabConfig.value === 'expired') return isExpiredBooking(booking, now)
  return true
}

function BookingCard({ booking, expired, onVerify, onCancel }) {
  const badge = expired
    ? STATUS_BADGE.EXPIRED
    : STATUS_BADGE[booking.status] || { tone: 'slate', label: booking.status }
  const kwh = estimatedKwh(booking)
  const payout = payoutEstimate(booking)
  const upcoming = !expired && UPCOMING_STATUSES.includes(booking.status)
  const vehicle = [booking.vehicleMakeModel, booking.vehicleRegNumber].filter(Boolean).join(' · ')

  return (
    <article className={cx(card, 'flex min-w-0 flex-col gap-4 p-5')}>
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#0F0F11] text-[13px] font-bold text-white">
          {initialsOf(booking.driverName)}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[16px] font-bold break-words">{booking.driverName || 'EV driver'}</h2>
          {vehicle && <p className="text-[13px] break-words text-[#6B7280]">{vehicle}</p>}
        </div>
        <Badge tone={badge.tone}>{badge.label}</Badge>
      </div>

      <div className="text-[13px]">
        <p className="font-semibold">{slotLabel(booking)}</p>
        <p className="mt-0.5 break-words text-[#6B7280]">{booking.chargerTitle}</p>
      </div>

      {upcoming ? (
        payout != null && (
          <div className={cx(inset, 'flex items-center justify-between text-[12px] text-[#6B7280]')}>
            <span>Est. payout</span>
            <span className="cb-num text-[15px] font-bold text-[#111111]">{formatInr(payout, 2)}</span>
          </div>
        )
      ) : (
        <dl className={cx(inset, 'grid grid-cols-2 gap-3 text-[12px] text-[#6B7280]')}>
          <div>
            <dt>Est. energy</dt>
            <dd className="cb-num mt-1 text-[16px] font-bold text-[#111111]">{kwh == null ? '—' : `${kwh.toFixed(1)} kWh`}</dd>
          </div>
          <div>
            <dt>{booking.status === 'CANCELLED' ? 'Lost payout' : booking.finalCost != null ? 'Payout' : 'Est. payout'}</dt>
            <dd className="cb-num mt-1 text-[16px] font-bold text-[#111111]">{payout == null ? '—' : formatInr(payout, 2)}</dd>
          </div>
        </dl>
      )}

      <div className="mt-auto flex flex-wrap gap-2">
        {upcoming && isCheckable(booking) && (
          <button type="button" onClick={() => onVerify(booking)} className={primaryButton}>
            Verify Check-In OTP
          </button>
        )}
        <Link href={`/host/bookings/${booking.id}`} className={secondaryButton}>
          Details
        </Link>
        {upcoming && (
          <button type="button" onClick={() => onCancel(booking)} className={cx(secondaryButton, 'text-[#E53935]')}>
            Cancel
          </button>
        )}
      </div>
    </article>
  )
}

function CancelSheet({ booking, onClose, onCancelled }) {
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const updated = await cancelBooking(booking.id, reason.trim() || 'Cancelled by host')
      onCancelled(updated)
    } catch (err) {
      setError(err.message || 'Could not cancel the booking.')
      setBusy(false)
    }
  }

  return (
    <Sheet title="Cancel this booking?" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <p className="text-[14px] text-[#6B7280]">
          {booking.driverName || 'The driver'} loses the slot {slotLabel(booking)}. This cannot be undone.
        </p>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          Reason (optional)
          <input className={field} type="text" maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
        {error && (
          <p role="alert" className="text-[13px] text-[#E53935]">
            {error}
          </p>
        )}
        <div className="flex flex-col gap-2.5">
          <button type="submit" disabled={busy} className={cx(dangerButton, 'w-full')}>
            {busy && <Spinner />}
            Cancel booking
          </button>
          <button type="button" onClick={onClose} className={cx(secondaryButton, 'w-full')}>
            Keep booking
          </button>
        </div>
      </form>
    </Sheet>
  )
}

export default function HostBookingsView({ onShowToast }) {
  const { data, setData, error, loading, reload } = useApi(getHostBookings)
  const [tab, setTab] = useState('upcoming')
  const [verifying, setVerifying] = useState(null)
  const [cancelling, setCancelling] = useState(null)
  const [now, setNow] = useState(() => new Date())
  const bookings = data || []

  useEffect(() => {
    setNow(new Date())
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])

  const current = TABS.find((t) => t.value === tab)
  const soonestFirst = tab === 'upcoming' || tab === 'active'
  const visible = bookings
    .filter((b) => matchesBookingTab(b, current, now))
    .sort((a, b) => (new Date(a.startTime) - new Date(b.startTime)) * (soonestFirst ? 1 : -1))

  const handleVerified = (result) => {
    setVerifying(null)
    onShowToast?.(
      `Verified. ${result?.driverName || 'Driver'} checked in at ${result?.chargerTitle || 'your charger'}.`,
      'success'
    )
    setTab('active')
    reload()
  }

  const handleCancelled = (updated) => {
    const id = cancelling.id
    setCancelling(null)
    setData((list) => list.map((b) => (b.id === id ? { ...b, ...updated, status: 'CANCELLED' } : b)))
    onShowToast?.('Booking cancelled.', 'success')
  }

  return (
    <>
      <PageHeader title="Bookings" description="Driver sessions across all your chargers.">
        <Link href="/host/checkin" className={primaryButton}>
          Driver check-in
        </Link>
        <button type="button" onClick={reload} disabled={loading} className={secondaryButton}>
          {loading && <Spinner />} Refresh
        </button>
      </PageHeader>

      <Pills
        label="Booking status"
        options={TABS.map((t) => ({
          value: t.value,
          label: t.label,
          count: data ? bookings.filter((b) => matchesBookingTab(b, t, now)).length : null,
        }))}
        value={tab}
        onChange={setTab}
      />

      {error && <ErrorState title="Could not load bookings" error={error} onRetry={reload} retrying={loading} />}

      {!data && loading ? (
        <Skeleton rows={3} className="h-48" />
      ) : data && visible.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title={`No ${current.label.toLowerCase()} bookings`}
          description="New driver reservations appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              expired={isExpiredBooking(booking, now)}
              onVerify={setVerifying}
              onCancel={setCancelling}
            />
          ))}
        </div>
      )}

      {verifying && (
        <HostCheckinModal booking={verifying} onClose={() => setVerifying(null)} onVerified={handleVerified} />
      )}
      {cancelling && (
        <CancelSheet booking={cancelling} onClose={() => setCancelling(null)} onCancelled={handleCancelled} />
      )}
    </>
  )
}
