'use client'

import Link from 'next/link'
import { CalendarPlus } from 'lucide-react'
import { Badge, Spinner, cx, secondaryButton } from '@/components/common/ui'
import ErrorState from '@/components/common/ErrorState'
import { formatInr, initialsOf } from '@/components/host/dashboard/dashboardData'
import { chargeMinutes } from './tripPlan'
import { SEARCH_RADIUS_KM } from './useStopChargers'

const CONNECTOR = { TYPE_2: 'Type 2', CCS_2: 'CCS2', BHARAT_AC001: 'GB/T', CHADEMO: 'CHAdeMO', THREE_PIN: '3-Pin' }

const reserveButton =
  'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-solid border-[#0F0F11] px-6 text-[15px] font-semibold text-[#0F0F11] no-underline sm:w-auto'

/** One recommended stop and the listed charger found near it. */
export default function StopCard({ number, stop, place, result, capacity, onRetry }) {
  const charger = result?.charger
  // Time uses the real charger's power; without one, the planned power.
  const power = charger?.powerOutputKw || stop.waypoint.powerOutputKw
  const minutes = chargeMinutes(stop.arriveSoc, stop.departSoc, capacity, power)
  const perHour = charger?.pricingModel === 'PER_HOUR'

  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-[16px] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span aria-hidden="true" className="size-3 shrink-0 rounded-full bg-[#006E2A]" />
        <h3 className="min-w-0 text-[18px] font-bold break-words">
          Stop {number}: {charger?.title || place}
        </h3>
        <Badge>
          <span className="cb-num">{Math.round(stop.km)} km mark</span>
        </Badge>
        {charger?.isMock && (
          <Badge tone="green">TN Mock · 40 km Grid</Badge>
        )}
      </div>

      <p className="text-[14px] text-[#4B5563]">
        Charge: <span className="cb-num">{stop.arriveSoc}% → {stop.departSoc}%</span> (approx{' '}
        <span className="cb-num">{minutes} mins</span>) • <span className="cb-num">{power} kW</span>
        {charger ? ` ${CONNECTOR[charger.connectorType] || charger.connectorType}` : ' planned'}
      </p>

      <div className="border-0 border-t border-solid border-[#E5E7EB] pt-3">
        {!result || result.loading ? (
          <p role="status" className="flex items-center gap-2 text-[13px] text-[#6B7280]">
            <Spinner /> Finding a charger near this stop…
          </p>
        ) : result.error ? (
          <ErrorState title="Could not search for chargers" error={result.error} onRetry={onRetry} />
        ) : !charger ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 flex-1 basis-[200px] text-[13px] text-[#8A5A00]">
              No listed charger within {SEARCH_RADIUS_KM} km of this stop.
            </p>
            <button type="button" disabled className={cx(reserveButton, 'cursor-not-allowed opacity-40')}>
              <CalendarPlus size={17} aria-hidden="true" /> Reserve Slot at Stop {number}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#ECF5FE] text-[13px] font-bold">
                {initialsOf(charger.hostName || 'Host')}
              </span>
              <div className="min-w-0">
                <p className="text-[14px] font-semibold break-words">Host: {charger.hostName || 'Not named'}</p>
                <p className="text-[12px] text-[#6B7280]">
                  <span className="cb-num">
                    {formatInr(perHour ? charger.pricePerHour : charger.pricePerKwh, 2)}
                    {perHour ? '/hr' : '/kWh'}
                  </span>
                  {charger.distanceKm != null && (
                    <> · <span className="cb-num">{charger.distanceKm.toFixed(1)} km</span> from stop</>
                  )}
                  {charger.status === 'BUSY' && ' · In use now'}
                </p>
              </div>
            </div>
            <Link href={`/driver/book?chargerId=${encodeURIComponent(charger.id)}`} className={cx(reserveButton, 'hover:bg-[#F8F9FA]')}>
              <CalendarPlus size={17} aria-hidden="true" /> Reserve Slot at Stop {number}
            </Link>
          </div>
        )}
      </div>
    </li>
  )
}
