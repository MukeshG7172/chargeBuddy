'use client'

import Link from 'next/link'
import { ArrowRight, Navigation, Route } from 'lucide-react'
import ChargerCard from './ChargerCard'

/**
 * Mobile: bottom sheet (rounded-t-[28px], gray drag handle).
 * Desktop: 512px floating panel (rx 16), as in the Figma frame.
 */
export default function DriverSheet({
  chargers,
  radiusKm,
  scope = 'tn',
  selectedId,
  onSelect,
  onReserve,
  onNavigate,
  loading,
  error,
  onRetry,
}) {
  const selected = chargers.find((c) => c.id === selectedId)
  const availableCount = chargers.filter((c) => c.status === 'AVAILABLE').length
  const canReserve =
    !loading && !error && selected && selected.status !== 'OFFLINE' && selected.status !== 'MAINTENANCE'

  const subtitle = loading
    ? 'Finding chargers…'
    : error
      ? 'Live data unavailable'
      : scope === 'tn'
        ? `${availableCount} stations across Tamil Nadu (${radiusKm} km range)`
        : `${availableCount} available within ${radiusKm} km`

  return (
    <section
      aria-label="Nearby chargers"
      className="pointer-events-auto flex max-h-full min-h-0 w-full flex-col rounded-t-[28px] bg-[#F6FAFF]/95 pt-2 pb-4 shadow-[0_8px_32px_rgba(15,15,17,0.12)] backdrop-blur-[40px] md:w-[512px] md:rounded-[16px] md:py-6"
    >
      <div aria-hidden="true" className="mx-auto mb-3 h-1.5 w-12 shrink-0 rounded-full bg-[#C7C6CA] md:hidden" />

      <header className="flex shrink-0 items-start justify-between gap-2 px-4 pb-2 md:px-6 md:pb-3">
        <div>
          <h2 className="text-[18px] leading-6 font-semibold text-[#141D23]">
            {scope === 'tn' ? 'Tamil Nadu Chargers' : 'Nearby Chargers'}
          </h2>
          <p className="text-[12px] leading-4 text-[#47464A]" aria-live="polite">
            {subtitle}
          </p>
        </div>
        <Link
          href="/driver/trip-planner"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#ECF5FE] px-3 py-1 text-[12px] leading-5 font-semibold text-[#006E2A] no-underline hover:bg-[#DCE8F4]"
        >
          <Route size={13} aria-hidden="true" />
          Plan Trip
        </Link>
      </header>

      {/* Vertical padding keeps the selected card's ring from being clipped. */}
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 py-1 md:px-6">
        {loading ? (
          [0, 1, 2].map((i) => (
            <div key={i} className="h-[97px] shrink-0 animate-pulse rounded-[12px] bg-white" />
          ))
        ) : error ? (
          <div role="alert" className="flex flex-col items-center gap-3 py-6 text-center">
            <p className="text-[13px] text-[#BA1A1A]">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="rounded-[8px] bg-[#E6EFF8] px-4 py-2 text-[13px] font-semibold text-[#141D23]"
            >
              Try again
            </button>
          </div>
        ) : chargers.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-[#47464A]">No chargers match your search.</p>
        ) : (
          chargers.map((c) => (
            <div key={c.id} className="shrink-0">
              <ChargerCard
                title={c.title}
                powerOutputKw={c.powerOutputKw}
                pricePerKwh={c.pricePerKwh}
                pricePerHour={c.pricePerHour}
                distance={c.distance}
                status={c.status}
                connectorType={c.connectorType}
                hostName={c.hostName}
                selected={c.id === selectedId}
                onSelect={() => onSelect(c.id)}
              />
            </div>
          ))
        )}
      </div>

      <div className="flex shrink-0 gap-2 px-4 pt-3 md:px-6">
        {onNavigate && (
          <button
            type="button"
            disabled={loading || Boolean(error) || !selected}
            onClick={() => onNavigate(selected)}
            aria-label="Navigate to selected charger"
            className="flex h-14 shrink-0 items-center justify-center gap-2 rounded-[12px] bg-[#006E2A] px-4 text-[15px] font-semibold text-white shadow-[0_8px_20px_rgba(0,110,42,0.18)] hover:bg-[#005922] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Navigation size={18} aria-hidden="true" />
            Navigate
          </button>
        )}
        <button
          type="button"
          disabled={!canReserve}
          onClick={() => onReserve(selected.id)}
          className="flex h-14 flex-1 items-center justify-center gap-2 rounded-[12px] bg-black text-[18px] font-semibold text-white shadow-[0_8px_20px_rgba(0,0,0,0.15)] hover:bg-[#1B1B1D] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Reserve Charger
          <ArrowRight size={20} aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
