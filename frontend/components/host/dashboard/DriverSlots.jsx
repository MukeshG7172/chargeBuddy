'use client'

import Link from 'next/link'
import { Clock, IdCard, MessageSquare, ShieldCheck } from 'lucide-react'
import { formatDayLabel, formatInr, formatTime, initialsOf } from './dashboardData'

const TABS = [
  { key: 'today', label: 'Today', empty: 'No driver slots left today.' },
  { key: 'tomorrow', label: 'Tomorrow', empty: 'Nothing booked for tomorrow.' },
  { key: 'later', label: 'Later', empty: 'No bookings after tomorrow.' },
  { key: 'completed', label: 'Completed', empty: 'No completed sessions yet.' },
]

const STATUS_CHIP = {
  PENDING: { label: 'Pending', tone: 'bg-[#FEF3C7] text-[#92400E]' },
  CONFIRMED: { label: 'Confirmed', tone: 'bg-[#E6EFF8] text-[#47464A]' },
  RESCHEDULED: { label: 'Rescheduled', tone: 'bg-[#E6EFF8] text-[#47464A]' },
  IN_PROGRESS: { label: 'Charging', tone: 'bg-[#5CFD80] text-[#00732C]' },
  COMPLETED: { label: 'Completed', tone: 'bg-[#E6EFF8] text-[#47464A]' },
}

const pill = 'flex h-9 items-center justify-center gap-2 rounded-full px-5 text-[14px] no-underline'

export default function DriverSlots({ groups, tab, onTabChange, nextBookingId, onVerify, now, loading }) {
  const rows = groups[tab]
  const activeTab = TABS.find((t) => t.key === tab)

  return (
    <section aria-label="Driver slots">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-[24px] font-semibold">{tab === 'completed' ? 'Completed' : 'Upcoming'} Driver Slots</h2>
          <span className="rounded-full bg-[#E0E9F2] px-2.5 py-0.5 text-[12px] font-semibold">
            {rows.length} {rows.length === 1 ? 'Slot' : 'Slots'}
          </span>
        </div>
        <div className="flex max-w-full gap-0.5 overflow-x-auto rounded-[8px] bg-[#E6EFF8] p-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              aria-pressed={tab === t.key}
              onClick={() => onTabChange(t.key)}
              className={`h-7 rounded-[6px] px-5 text-[14px] whitespace-nowrap ${
                tab === t.key ? 'bg-white text-[#141D23] shadow-[0_1px_2px_rgba(0,0,0,0.05)]' : 'text-[#47464A]'
              }`}
            >
              {t.label}
              {t.key !== 'completed' && ` (${groups[t.key].length})`}
            </button>
          ))}
        </div>
      </div>

      <ul className="m-0 mt-4 flex list-none flex-col gap-4 p-0">
        {rows.length === 0 && (
          <li className="rounded-[12px] bg-white p-8 text-center text-[14px] text-[#47464A] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
            {loading ? 'Loading driver slots…' : activeTab.empty}
          </li>
        )}
        {rows.map((booking, index) => {
          const chip = STATUS_CHIP[booking.status] || STATUS_CHIP.CONFIRMED
          const isNext = booking.id === nextBookingId
          const cost = booking.finalCost ?? booking.estimatedCost
          return (
            <li
              key={booking.id}
              className="flex min-h-[122px] flex-wrap items-center gap-5 rounded-[12px] bg-white px-6 py-5 shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
            >
              <span
                className={`flex size-12 shrink-0 items-center justify-center rounded-full text-[15px] font-semibold ${
                  index % 2 ? 'bg-[#5CFD80] text-[#00732C]' : 'bg-[#E0E9F2] text-black'
                }`}
                aria-hidden="true"
              >
                {initialsOf(booking.driverName)}
              </span>

              <div className="min-w-0 flex-1 basis-60">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="m-0 text-[18px] font-semibold">{booking.driverName || 'EV Driver'}</h3>
                  <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-medium ${chip.tone}`}>{chip.label}</span>
                </div>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[14px]">
                  <span>{booking.vehicleMakeModel || 'Vehicle not provided'}</span>
                  {booking.vehicleRegNumber && (
                    <>
                      <span aria-hidden="true">•</span>
                      <span className="rounded-[4px] bg-[#ECF5FE] px-2 py-0.5 font-mono text-[13px]">
                        {booking.vehicleRegNumber}
                      </span>
                    </>
                  )}
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[12px] text-[#47464A]">
                  <Clock size={14} aria-hidden="true" />
                  <span>
                    {formatDayLabel(booking.startTime, now)}, {formatTime(booking.startTime)} –{' '}
                    {formatTime(booking.endTime)}
                  </span>
                  <span aria-hidden="true">•</span>
                  <span className={isNext ? 'font-semibold text-[#006E2A]' : ''}>
                    {cost == null
                      ? 'Cost pending'
                      : `${booking.finalCost == null ? '~' : ''}${formatInr(cost)}`}
                  </span>
                  <span aria-hidden="true">•</span>
                  <span>{booking.chargerTitle}</span>
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {booking.driverPhone && tab !== 'completed' && (
                  <a href={`sms:${booking.driverPhone}`} className={`${pill} bg-[#E6EFF8] text-[#141D23]`}>
                    <MessageSquare size={16} aria-hidden="true" /> Message
                  </a>
                )}
                <Link href={`/host/bookings/${booking.id}`} className={`${pill} bg-[#E6EFF8] text-[#141D23]`}>
                  <IdCard size={16} aria-hidden="true" /> View Pass Details
                </Link>
                {isNext && (
                  <button
                    type="button"
                    onClick={() => onVerify(booking)}
                    className={`${pill} bg-black text-white shadow-[0_1px_3px_rgba(0,0,0,0.1)]`}
                  >
                    <ShieldCheck size={16} aria-hidden="true" /> Verify Check-In OTP
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
