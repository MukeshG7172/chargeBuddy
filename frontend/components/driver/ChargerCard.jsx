'use client'

import { PlugZap, Fuel, Star } from 'lucide-react'

export const CONNECTOR_LABELS = {
  TYPE_2: 'Type-2',
  CCS_2: 'DC CCS',
  CHADEMO: 'CHAdeMO',
  BHARAT_AC001: 'Bharat AC-001',
  THREE_PIN: '3-pin',
}

const STATUS_STYLES = {
  AVAILABLE: { label: 'Available Now', badge: 'bg-[#ECF5FE] text-[#006E2A]', dot: 'bg-[#006E2A]' },
  BUSY: { label: 'Busy', badge: 'bg-[#FFDAD6]/40 text-[#BA1A1A]', dot: 'bg-[#BA1A1A]' },
  OFFLINE: { label: 'Offline', badge: 'bg-[#E6EFF8] text-[#47464A]', dot: 'bg-[#77767B]' },
  MAINTENANCE: { label: 'Maintenance', badge: 'bg-[#E6EFF8] text-[#47464A]', dot: 'bg-[#77767B]' },
}

/**
 * One live charger from GET /api/v1/chargers/nearby.
 * Missing values are left out rather than filled with placeholders.
 */
export default function ChargerCard({
  title,
  powerOutputKw,
  pricePerKwh,
  pricePerHour,
  distance,
  status,
  connectorType,
  hostName,
  rating,
  selected = false,
  onSelect,
}) {
  const state = STATUS_STYLES[status] ?? STATUS_STYLES.OFFLINE
  const isAvailable = status === 'AVAILABLE'
  const Icon = selected ? PlugZap : Fuel

  const price = pricePerKwh ?? pricePerHour
  const priceUnit = pricePerKwh != null ? 'per kWh' : 'per hour'

  const power = [
    powerOutputKw != null ? `${powerOutputKw} kW` : null,
    CONNECTOR_LABELS[connectorType] ?? connectorType,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`relative flex min-h-[97px] w-full items-center gap-3 overflow-hidden rounded-[12px] bg-white p-3 pl-4 md:gap-4 md:p-4 text-left transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#006E2A] ${
        selected
          ? 'shadow-[0_0_0_2px_#006E2A,0_4px_20px_rgba(0,110,42,0.08)]'
          : 'shadow-[0_2px_12px_rgba(15,15,17,0.04)] hover:shadow-[0_4px_16px_rgba(15,15,17,0.1)]'
      } ${isAvailable || selected ? '' : 'opacity-80'}`}
    >
      {selected && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[6px] bg-[#006E2A]" />}

      <span
        className={`flex size-10 shrink-0 md:size-12 items-center justify-center rounded-[12px] bg-[#E6EFF8] ${
          selected ? 'text-[#006E2A]' : isAvailable ? 'text-[#47464A]' : 'text-[#77767B]'
        }`}
      >
        <Icon size={22} aria-hidden="true" />
      </span>

      <span className="flex min-w-0 flex-1 flex-col items-start">
        <span className="flex w-full items-center gap-2">
          <span className="truncate text-[16px] leading-6 font-semibold text-[#141D23]">{title}</span>
          {distance != null && (
            <span
              className={`shrink-0 rounded-full px-2 text-[10px] leading-[19px] font-medium ${
                selected ? 'bg-[#ECF5FE] text-[#006E2A]' : 'bg-[#E6EFF8] text-[#47464A]'
              }`}
            >
              {distance.toFixed(1)} km
            </span>
          )}
        </span>
        <span className="w-full truncate text-[12px] leading-4 text-[#47464A]">
          {[power, hostName].filter(Boolean).join(' • ')}
        </span>
        <span
          className={`mt-1 inline-flex items-center gap-1.5 rounded-[4px] px-2 text-[11px] leading-[21px] font-medium ${state.badge}`}
        >
          <span aria-hidden="true" className={`size-1.5 rounded-full ${state.dot}`} />
          {state.label}
        </span>
      </span>

      <span className="flex shrink-0 flex-col items-end">
        <span className="text-[18px] leading-6 font-semibold text-[#141D23]">
          {price != null ? `₹${Number(price).toFixed(2)}` : '—'}
        </span>
        {price != null && <span className="text-[12px] leading-4 text-[#47464A]">{priceUnit}</span>}
        {rating != null && (
          <span className="mt-1 flex items-center gap-1 text-[12px] leading-4 text-[#141D23]">
            <Star size={12} fill="#006E2A" color="#006E2A" aria-hidden="true" />
            {rating}
          </span>
        )}
      </span>
    </button>
  )
}
