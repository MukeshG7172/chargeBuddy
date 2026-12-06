'use client'

import { useEffect, useRef, useState } from 'react'
import { LocateFixed, MapPin, X } from 'lucide-react'
import { Spinner } from '@/components/common/ui'
import { searchPlaces } from './geocode'

function PlaceAutocomplete({
  id,
  label,
  placeholder,
  value,
  onChange,
  onSelect,
  error,
  dotColor,
  trailing,
}) {
  const containerRef = useRef(null)
  const inputRef = useRef(null)
  const suppressNextFetch = useRef(false)

  const [suggestions, setSuggestions] = useState([])
  const [open, setOpen] = useState(false)
  const [fetching, setFetching] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)

  useEffect(() => {
    const handleOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', handleOutside)
    return () => document.removeEventListener('pointerdown', handleOutside)
  }, [])

  useEffect(() => {
    if (suppressNextFetch.current) {
      suppressNextFetch.current = false
      return undefined
    }
    const query = String(value || '').trim()
    if (query.length < 2) {
      setSuggestions([])
      setFetching(false)
      setOpen(false)
      return undefined
    }

    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setFetching(true)
      try {
        const list = await searchPlaces(query, { signal: controller.signal })
        if (!controller.signal.aborted) {
          setSuggestions(list)
          setActiveIndex(list.length > 0 ? 0 : -1)
          setOpen(document.activeElement === inputRef.current && list.length > 0)
        }
      } catch (err) {
        if (err?.name !== 'AbortError' && !controller.signal.aborted) {
          setSuggestions([])
          setOpen(false)
        }
      } finally {
        if (!controller.signal.aborted) setFetching(false)
      }
    }, 280)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [value])

  const choose = (item) => {
    suppressNextFetch.current = true
    setOpen(false)
    setSuggestions([])
    setActiveIndex(-1)
    onSelect(item)
  }

  const handleClear = () => {
    suppressNextFetch.current = false
    setSuggestions([])
    setOpen(false)
    setActiveIndex(-1)
    onChange('')
    inputRef.current?.focus()
  }

  const handleKeyDown = (event) => {
    if (!open || suggestions.length === 0) {
      if (event.key === 'ArrowDown' && suggestions.length > 0) {
        setOpen(true)
        setActiveIndex(0)
        event.preventDefault()
      }
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((prev) => (prev + 1) % suggestions.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1))
    } else if (event.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
      event.preventDefault()
      choose(suggestions[activeIndex])
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setOpen(false)
    }
  }

  const listboxId = `${id}-listbox`

  return (
    <div ref={containerRef} className={`relative ${open ? 'z-30' : 'z-10'}`}>
      <span
        aria-hidden="true"
        className="absolute top-1/2 left-5 z-20 size-[15px] -translate-y-1/2 rounded-full"
        style={{ backgroundColor: dotColor }}
      />
      <div className="rounded-[16px] bg-white py-3 pr-3 pl-[54px] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <label htmlFor={id} className="block text-[13px] text-[#6B7280]">
          {label}
        </label>
        <div className="flex items-center gap-1.5">
          <input
            ref={inputRef}
            id={id}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-activedescendant={open && activeIndex >= 0 ? `${id}-opt-${activeIndex}` : undefined}
            aria-invalid={Boolean(error)}
            autoComplete="off"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onFocus={() => {
              if (suggestions.length > 0) setOpen(true)
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="w-full min-w-0 border-0 bg-transparent p-0 text-[18px] font-semibold text-[#111111] outline-none placeholder:font-normal placeholder:text-[#9CA3AF] focus-visible:underline"
          />
          {fetching && <Spinner className="shrink-0 text-[#6B7280]" />}
          {Boolean(value) && (
            <button
              type="button"
              onClick={handleClear}
              aria-label={`Clear ${label}`}
              title={`Clear ${label}`}
              className="flex size-8 shrink-0 items-center justify-center rounded-full text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111111]"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
          {trailing}
        </div>
        {error && (
          <p role="alert" className="mt-1 text-[12px] text-[#E53935]">
            {error}
          </p>
        )}
      </div>

      {open && suggestions.length > 0 && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={`${label} suggestions`}
          className="absolute top-full right-0 left-0 z-40 mt-1.5 max-h-64 overflow-y-auto rounded-[14px] border border-[#E5E7EB] bg-white p-1.5 shadow-[0_12px_32px_rgba(15,15,17,0.14)]"
        >
          {suggestions.map((item, idx) => {
            const active = idx === activeIndex
            return (
              <li
                key={item.id}
                id={`${id}-opt-${idx}`}
                role="option"
                aria-selected={active}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => choose(item)}
                className={`flex cursor-pointer items-start gap-3 rounded-[10px] px-3 py-2.5 transition-colors ${
                  active ? 'bg-[#ECF5FE]' : 'hover:bg-[#F6FAFF]'
                }`}
              >
                <MapPin
                  size={17}
                  className={`mt-0.5 shrink-0 ${active ? 'text-[#006E2A]' : 'text-[#6B7280]'}`}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold text-[#141D23]">{item.name}</span>
                  {item.secondary && (
                    <span className="block truncate text-[12px] text-[#6B7280]">{item.secondary}</span>
                  )}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/** Origin and destination autocomplete inputs joined by a dashed line. */
export default function RouteInputs({
  origin,
  destination,
  onOriginChange,
  onOriginSelect,
  onDestinationChange,
  onDestinationSelect,
  onLocate,
  locating,
  errors,
}) {
  return (
    <div className="relative flex flex-col gap-2.5">
      <svg aria-hidden="true" className="pointer-events-none absolute top-[44px] left-[26px] z-10 h-[calc(100%-88px)] w-0.5">
        <line x1="1" y1="0" x2="1" y2="100%" stroke="#C4C7CC" strokeWidth="2" strokeDasharray="6 5" />
      </svg>

      <PlaceAutocomplete
        id="trip-origin"
        label="Starting Point"
        placeholder="Search starting city or address"
        value={origin}
        onChange={onOriginChange}
        onSelect={onOriginSelect}
        error={errors.origin}
        dotColor="#006E2A"
        trailing={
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
        }
      />

      <PlaceAutocomplete
        id="trip-destination"
        label="Destination"
        placeholder="Search destination city or address"
        value={destination}
        onChange={onDestinationChange}
        onSelect={onDestinationSelect}
        error={errors.destination}
        dotColor="#C62828"
      />
    </div>
  )
}
