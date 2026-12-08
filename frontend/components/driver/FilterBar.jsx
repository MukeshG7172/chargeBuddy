'use client'

import { useState } from 'react'
import { Banknote, Compass, LocateFixed, MapPin, Plug, Search, SlidersHorizontal, Zap } from 'lucide-react'

export const FILTERS = [
  { key: 'all', label: 'All Speeds', Icon: Zap },
  { key: 'type2', label: 'Type 2 / CCS2', Icon: Plug },
  { key: 'under15', label: '< ₹15/kWh', Icon: Banknote },
]

export const SCOPES = [
  { key: 'tn', label: 'Tamil Nadu (40 km Grid)', Icon: Compass },
  { key: 'local', label: 'Chennai Live (25 km)', Icon: MapPin },
]

/** Search box (672×56, rx 12) and filter pills (h 36, rx 18). */
export default function FilterBar({
  searchQuery,
  onSearchChange,
  activeFilter,
  onFilterChange,
  scope = 'tn',
  onScopeChange,
  onLocate,
  locating = false,
  hasUserLocation = false,
}) {
  const [showPills, setShowPills] = useState(true)

  return (
    <div className="flex w-full flex-col gap-3 md:gap-4">
      <div className="pointer-events-auto flex h-14 w-full items-center gap-3 rounded-[12px] bg-[#F6FAFF]/90 pr-2 pl-5 shadow-[0_8px_24px_rgba(15,15,17,0.08)] backdrop-blur-[24px]">
        <Search size={20} className="shrink-0 text-[#77767B]" aria-hidden="true" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search nearby address or charger..."
          aria-label="Search nearby address or charger"
          className="h-full min-w-0 flex-1 border-0 bg-transparent text-[16px] text-[#141D23] outline-none placeholder:text-[#77767B]"
        />
        {onLocate && (
          <button
            type="button"
            onClick={onLocate}
            disabled={locating}
            aria-label="Use my current location"
            title="Use my current location"
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-[8px] bg-[#ECF5FE] px-2.5 text-[12px] font-semibold text-[#006E2A] hover:bg-[#DCE8F4] disabled:opacity-60"
          >
            <LocateFixed size={16} className={locating ? 'animate-pulse' : ''} aria-hidden="true" />
            <span className="hidden sm:inline">{locating ? 'Locating…' : 'Near Me'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setShowPills((v) => !v)}
          aria-expanded={showPills}
          aria-label="Toggle filters"
          className="flex size-10 shrink-0 items-center justify-center rounded-[8px] bg-[#E6EFF8] text-[#141D23] hover:bg-[#DCE8F4]"
        >
          <SlidersHorizontal size={18} aria-hidden="true" />
        </button>
      </div>

      {showPills && (
        <div role="group" aria-label="Charger filters" className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {onScopeChange &&
            SCOPES.map(({ key, label, Icon }) => {
              const active = scope === key
              const displayLabel = key === 'local' && hasUserLocation ? 'Nearby Live (25 km)' : label
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onScopeChange(key)}
                  className={`pointer-events-auto flex h-9 shrink-0 items-center gap-2 rounded-[18px] px-4 text-[14px] font-medium whitespace-nowrap shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-colors ${
                    active
                      ? 'bg-[#006E2A] text-white'
                      : 'bg-[#F6FAFF]/90 text-[#141D23] backdrop-blur-[12px] hover:bg-white'
                  }`}
                >
                  <Icon size={14} className={active ? 'text-white' : 'text-[#006E2A]'} aria-hidden="true" />
                  {displayLabel}
                </button>
              )
            })}
          {FILTERS.map(({ key, label, Icon }) => {
            const active = activeFilter === key
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => onFilterChange(key)}
                className={`pointer-events-auto flex h-9 shrink-0 items-center gap-2 rounded-[18px] px-4 text-[14px] font-medium whitespace-nowrap shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-colors ${
                  active
                    ? 'bg-[#1B1B1D] text-white'
                    : 'bg-[#F6FAFF]/90 text-[#47464A] backdrop-blur-[12px] hover:bg-white'
                }`}
              >
                <Icon size={14} className={active ? 'text-[#006E2A]' : ''} aria-hidden="true" />
                {label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
