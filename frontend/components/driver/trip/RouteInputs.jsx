'use client'

import { LocateFixed } from 'lucide-react'
import { Spinner } from '@/components/common/ui'
import { CITIES } from './tripPlan'

function PlaceRow({ id, label, value, onChange, error, children }) {
  return (
    <div className="rounded-[16px] bg-white py-3 pr-3 pl-[54px] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <label htmlFor={id} className="block text-[13px] text-[#6B7280]">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="text"
          list="trip-cities"
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onFocus={(event) => event.target.select()}
          aria-invalid={Boolean(error)}
          placeholder="Type a city"
          className="w-full min-w-0 border-0 bg-transparent p-0 text-[18px] font-semibold text-[#111111] outline-none focus-visible:underline"
        />
        {children}
      </div>
      {error && (
        <p role="alert" className="mt-1 text-[12px] text-[#E53935]">
          {error}
        </p>
      )}
    </div>
  )
}

/** Origin and destination, joined by a dashed line. */
export default function RouteInputs({ origin, destination, onOrigin, onDestination, onLocate, locating, errors }) {
  return (
    <div className="relative flex flex-col gap-2.5">
      <svg aria-hidden="true" className="pointer-events-none absolute top-[44px] left-[26px] z-10 h-[calc(100%-88px)] w-0.5">
        <line x1="1" y1="0" x2="1" y2="100%" stroke="#C4C7CC" strokeWidth="2" strokeDasharray="6 5" />
      </svg>

      <div className="relative">
        <span aria-hidden="true" className="absolute top-1/2 left-5 z-20 size-[15px] -translate-y-1/2 rounded-full bg-[#006E2A]" />
        <PlaceRow id="trip-origin" label="Starting Point" value={origin} onChange={onOrigin} error={errors.origin}>
          <button
            type="button"
            onClick={onLocate}
            disabled={locating}
            aria-label="Use my current location"
            title="Use my current location"
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-[#006E2A] hover:bg-[#ECF5FE]"
          >
            {locating ? <Spinner /> : <LocateFixed size={18} aria-hidden="true" />}
          </button>
        </PlaceRow>
      </div>

      <div className="relative">
        <span aria-hidden="true" className="absolute top-1/2 left-5 z-20 size-[15px] -translate-y-1/2 rounded-full bg-[#C62828]" />
        <PlaceRow id="trip-destination" label="Destination" value={destination} onChange={onDestination} error={errors.destination} />
      </div>

      <datalist id="trip-cities">
        {CITIES.map((city) => (
          <option key={city.name} value={city.name} />
        ))}
      </datalist>
    </div>
  )
}
