'use client'

import { useState } from 'react'
import { CircleCheck, Star } from 'lucide-react'

const SHADOW = 'shadow-[0_8px_24px_rgba(15,15,17,0.06)]'

export function CompletionHero() {
  return (
    <div className="relative flex flex-col items-center text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-8 left-1/2 size-48 -translate-x-1/2 rounded-full bg-[#006E2A]/10 blur-[64px]"
      />
      <div className="relative flex size-20 items-center justify-center rounded-full bg-white shadow-[0_8px_24px_rgba(15,15,17,0.08)]">
        <CircleCheck size={40} fill="#006E2A" color="#FFFFFF" aria-hidden="true" />
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full bg-[#006E2A] text-[12px] shadow-[0_4px_6px_rgba(0,0,0,0.1)]"
        >
          🌱
        </span>
      </div>
      <h1 className="relative mt-4 text-[17px] leading-6 font-semibold">Charging Session Complete!</h1>
      <p className="relative mt-2 max-w-[480px] text-[16px] leading-6 text-[#47464A]">
        Thank you for using community charging. You&apos;ve just powered your ride sustainably.
      </p>
    </div>
  )
}

function ImpactCard({ icon, tag, value, label, tooltip }) {
  return (
    <li title={tooltip} className={`relative h-[148px] overflow-hidden rounded-[12px] bg-white ${SHADOW}`}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 -bottom-4 size-20 rounded-full bg-[#006E2A]/5 blur-[24px]"
      />
      <div className="relative p-6">
        <div className="flex h-8 items-center justify-between">
          <span aria-hidden="true" className="text-[24px] leading-none">
            {icon}
          </span>
          <span className="flex h-8 items-center rounded-full bg-[#E6EFF8] px-3 text-[16px] text-[#006E2A]">{tag}</span>
        </div>
        <p className="mt-[13px] text-[17px] leading-6 font-semibold">{value}</p>
        <p className="mt-1 text-[16px] leading-6 text-[#47464A]">{label}</p>
      </div>
    </li>
  )
}

export function ImpactGrid({ netCo2SavedKg, petrolSavedL, peakStrainSavedPct }) {
  const show = (n, digits, unit) => (n == null ? '—' : `${n.toFixed(digits)}${unit}`)
  return (
    <ul aria-label="Session impact (estimated)" className="m-0 grid list-none gap-6 p-0 md:grid-cols-3">
      <ImpactCard icon="🌿" tag="Eco Score" value={show(netCo2SavedKg, 1, ' kg')} label="CO₂ Emissions Avoided" />
      <ImpactCard icon="⛽" tag="Offset" value={show(petrolSavedL, 1, ' L')} label="Equivalent Petrol Saved" />
      <ImpactCard
        icon="🏗️"
        tag="P2P Network"
        value={show(peakStrainSavedPct, 0, '%')}
        label="Peak Grid Load Offset"
        tooltip="Peak Grid Load Offset: this charger's power draw compared with a 50 kW DC fast charger (estimate)."
      />
    </ul>
  )
}

/** Five radio inputs, so arrow keys work. Hover previews the fill, click keeps it. */
export function StarRating({ value, onChange, disabled }) {
  const [hover, setHover] = useState(0)
  const shown = hover || value

  return (
    <fieldset disabled={disabled} className="m-0 border-0 p-0">
      <legend className="sr-only">Host rating</legend>
      <div className="flex gap-1.5" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((star) => (
          <label
            key={star}
            onMouseEnter={() => !disabled && setHover(star)}
            className="flex size-8 cursor-pointer items-center justify-center rounded-[4px] has-[:disabled]:cursor-default has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#006E2A]"
          >
            <input
              type="radio"
              name="host-rating"
              value={star}
              checked={value === star}
              onChange={() => onChange(star)}
              className="sr-only"
            />
            <span className="sr-only">{star === 1 ? '1 star' : `${star} stars`}</span>
            <Star
              size={30}
              strokeWidth={1.5}
              aria-hidden="true"
              className={star <= shown ? 'fill-[#FBBF24] text-[#FBBF24]' : 'fill-transparent text-[#9CA3AF]'}
            />
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function HostReviewCard({ hostName, rating, onRating, comment, onComment, disabled }) {
  const initial = hostName?.trim().charAt(0).toUpperCase() || '?'
  return (
    <section aria-labelledby="host-name" className={`rounded-[12px] bg-white p-5 md:p-8 md:pb-[38px] ${SHADOW}`}>
      <div className="flex items-center gap-4">
        <div
          aria-hidden="true"
          className="flex size-14 shrink-0 items-center justify-center rounded-full bg-[#E0E9F2] text-[20px] font-semibold"
        >
          {initial}
        </div>
        <div className="min-w-0">
          <h2 id="host-name" className="truncate text-[17px] leading-6 font-semibold">
            {hostName || 'Your host'}
          </h2>
          <p className="text-[16px] leading-6 text-[#47464A]">Rate your host experience</p>
        </div>
      </div>

      <div className="mt-6">
        <StarRating value={rating} onChange={onRating} disabled={disabled} />
      </div>

      <textarea
        aria-label="Review comment"
        value={comment}
        onChange={(e) => onComment(e.target.value)}
        disabled={disabled}
        maxLength={255}
        placeholder="Driveway was spacious, host was friendly..."
        className="mt-7 box-border block h-[104px] w-full resize-none rounded-[8px] border-0 bg-[#ECF5FE] px-4 py-5 [font-family:inherit] text-[16px] leading-6 text-[#141D23] placeholder:text-[#9CA3AF] focus-visible:outline-2 focus-visible:outline-[#006E2A]"
      />
    </section>
  )
}
