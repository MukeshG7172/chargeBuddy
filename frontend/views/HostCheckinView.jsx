'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CalendarClock, CircleCheck } from 'lucide-react'
import { getHostBookings } from '@/lib/api'
import useApi from '@/components/common/useApi'
import EmptyState from '@/components/common/EmptyState'
import ErrorState from '@/components/common/ErrorState'
import { PageHeader, Skeleton, card, cx, field, primaryButton, secondaryButton } from '@/components/common/ui'
import { CheckinPanel } from '@/components/host/HostCheckinModal'
import { slotLabel } from '@/components/host/bookingFacts'
import { isCheckable } from '@/components/host/dashboard/dashboardData'

export default function HostCheckinView({ initialBookingId = '' }) {
  const { data, error, loading, reload } = useApi(getHostBookings)
  const [selectedId, setSelectedId] = useState(initialBookingId)
  const [result, setResult] = useState(null)

  const now = new Date()
  const waiting = (data || [])
    .filter((b) => isCheckable(b) && new Date(b.endTime) > now)
    .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
  const booking = waiting.find((b) => b.id === selectedId) || waiting[0] || null

  const handleVerified = (verified) => {
    setResult(verified)
    setSelectedId('')
    reload()
  }

  let content
  if (result) {
    content = (
      <section className={cx(card, 'flex flex-col items-center gap-3 p-6 text-center')}>
        <CircleCheck size={48} aria-hidden="true" className="text-[#00C853]" />
        <h2 className="text-[20px] font-bold">Session unlocked</h2>
        <p className="text-[14px] break-words text-[#6B7280]">
          {result.driverName || 'Driver'} · {result.vehicleModel || 'EV'} checked in at {result.chargerTitle || 'your charger'}.
        </p>
        <div className="mt-2 flex w-full flex-col gap-2.5">
          {result.bookingId && (
            <Link href={`/host/bookings/${result.bookingId}`} className={primaryButton}>
              View session
            </Link>
          )}
          <button type="button" onClick={() => setResult(null)} className={secondaryButton}>
            Check in another driver
          </button>
        </div>
      </section>
    )
  } else if (error) {
    content = <ErrorState title="Could not load arrivals" error={error} onRetry={reload} retrying={loading} />
  } else if (!data) {
    content = <Skeleton rows={2} className="h-40" />
  } else if (!booking) {
    content = (
      <EmptyState
        icon={CalendarClock}
        title="No drivers waiting"
        description="Confirmed bookings that need a check-in code will show here."
        actionLabel="View bookings"
        actionHref="/host/bookings"
      />
    )
  } else {
    content = (
      <section className={cx(card, 'flex flex-col gap-4 border-2 border-[#0F0F11] p-4 sm:p-6')}>
        {waiting.length > 1 && (
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
            Arriving booking
            <select className={field} value={booking.id} onChange={(event) => setSelectedId(event.target.value)}>
              {waiting.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.driverName || 'EV driver'} · {slotLabel(b, now)}
                </option>
              ))}
            </select>
          </label>
        )}
        <CheckinPanel key={booking.id} booking={booking} onVerified={handleVerified} />
      </section>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-[480px] flex-col gap-5">
      <PageHeader title="Driver check-in" description="Verify the code to unlock the charging session." />
      {content}
    </div>
  )
}
