'use client'

import { AlertTriangle, Clock, PlugZap, RefreshCw, Sparkles, Zap } from 'lucide-react'
import { CONNECTOR_LABELS } from '@/components/driver/ChargerCard'
import { formatDay, formatRange, formatTime, toDateKey, addDays } from '@/components/driver/booking/slotRules'

const CARD = 'rounded-[12px] bg-[#ECF5FE] p-4 shadow-[0_8px_24px_rgba(15,15,17,0.04)] md:p-[26px]'
const FIELD =
  'box-border h-10 w-full rounded-[8px] border border-solid border-[#DBE4ED] bg-white px-3 text-[13px] text-[#141D23]'
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export const formatRupees = (value) =>
  `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export function rateText(charger) {
  const hourly = charger.pricingModel === 'PER_HOUR'
  const rate = hourly ? charger.pricePerHour : charger.pricePerKwh
  return rate != null ? `₹${Number(rate).toFixed(2)} / ${hourly ? 'hr' : 'kWh'}` : '—'
}

function Spec({ label, value }) {
  return (
    <div className="rounded-[8px] bg-white px-[13px] py-3">
      <p className="text-[12px] text-[#47464A]">{label}</p>
      <p className="mt-1 text-[16px] font-semibold break-words">{value}</p>
    </div>
  )
}

export function ChargerSummary({ charger, distanceKm, options, onSwitch, disabled }) {
  const connector = CONNECTOR_LABELS[charger.connectorType] ?? charger.connectorType ?? ''
  const power = charger.powerOutputKw != null ? `${charger.powerOutputKw} kW` : '—'
  const subtitle = [
    `Host: ${charger.hostName || '—'}`,
    distanceKm != null ? `${Number(distanceKm).toFixed(1)} km away` : null,
  ]
    .filter(Boolean)
    .join(' • ')

  return (
    <section className={CARD}>
      <div className="flex flex-wrap items-center gap-4 border-0 border-b border-solid border-[#DBE4ED]/60 pb-6 md:gap-7">
        <div className="flex size-[60px] shrink-0 items-center justify-center rounded-[12px] bg-[#1B1B1D] text-white">
          <PlugZap size={26} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-[18px] font-semibold break-words">{charger.title || 'Unnamed charger'}</h2>
          <p className="mt-0.5 text-[12px] text-[#47464A]">{subtitle}</p>
        </div>
        <label className="flex w-full flex-col gap-1 text-[12px] text-[#47464A] md:w-[200px]">
          Switch charger
          <select
            className={FIELD}
            value={charger.id}
            onChange={(e) => onSwitch(e.target.value)}
            disabled={disabled}
          >
            {options.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title || 'Unnamed charger'}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-[18px] grid gap-3 sm:grid-cols-3">
        <Spec label="Power Output" value={`${power} ${connector}`.trim()} />
        <Spec label="Energy Rate" value={rateText(charger)} />
        <Spec label="Location" value={charger.address || 'Not provided'} />
      </div>
    </section>
  )
}

function SocSlider({ id, label, value, onChange, disabled }) {
  return (
    <div className="mt-6">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-[15px] text-[#47464A]">
          {label}
        </label>
        <span className="text-[18px] font-semibold">{value}%</span>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-3 h-2 w-full cursor-pointer accent-[#006E2A]"
      />
    </div>
  )
}

function Result({ icon: Icon, label, value, note }) {
  return (
    <div className="flex items-center gap-4 rounded-[12px] bg-white p-4">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-[8px] bg-[#E6EFF8] text-[#006E2A]">
        <Icon size={20} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="text-[12px] text-[#47464A]">{label}</p>
        <p className="mt-0.5 text-[16px] font-semibold">
          {value} {note && <span className="text-[12px] font-normal text-[#47464A]">{note}</span>}
        </p>
      </div>
    </div>
  )
}

export function SocCalculator({ soc, onChange, need, slot, disabled }) {
  return (
    <section className={CARD}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[18px] font-semibold">Smart SoC Calculator</h2>
        <label className="flex items-center gap-2 text-[12px] text-[#47464A]">
          <span className="whitespace-nowrap">Battery capacity (kWh)</span>
          <input
            type="number"
            min={1}
            max={250}
            step="0.1"
            value={soc.batteryKwh}
            disabled={disabled}
            onChange={(e) => onChange({ batteryKwh: e.target.value })}
            className={`${FIELD} w-[88px]`}
          />
        </label>
      </div>

      <SocSlider
        id="soc-current"
        label="Current SoC"
        value={soc.currentSoc}
        disabled={disabled}
        onChange={(currentSoc) => onChange({ currentSoc })}
      />
      <SocSlider
        id="soc-target"
        label="Target SoC"
        value={soc.targetSoc}
        disabled={disabled}
        onChange={(targetSoc) => onChange({ targetSoc })}
      />

      <div className="mt-6 border-0 border-t border-solid border-[#DBE4ED]/60 pt-[18px]">
        {need.error ? (
          <p role="alert" className="text-[13px] text-[#BA1A1A]">
            {need.error}
          </p>
        ) : (
          <div className="grid gap-[18px] sm:grid-cols-2">
            <Result
              icon={Zap}
              label="Required Energy"
              value={`${need.kwh.toFixed(1)} kWh`}
              note={`(~${need.hours.toFixed(1)} hrs)`}
            />
            <Result
              icon={Clock}
              label="Target Finish Time"
              value={slot ? `${formatDay(slot.end)} by ${formatTime(slot.end)}` : '—'}
            />
          </div>
        )}
      </div>
    </section>
  )
}

function Pill({ active, warn, children, ...props }) {
  const tone = active
    ? 'bg-[#0F0F11] text-white border-[#0F0F11]'
    : warn
      ? 'bg-[#FFF4E5] text-[#8B5000] border-[#F5C26B]'
      : 'bg-white text-[#141D23] border-[#DBE4ED]'
  return (
    <button
      type="button"
      aria-pressed={active}
      className={`rounded-full border border-solid px-3 py-1.5 text-[12px] whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50 ${tone}`}
      {...props}
    >
      {children}
    </button>
  )
}

function SlotPicker({ dateKey, onDate, slots, selected, onPick, disabled }) {
  const now = new Date()
  const quickDays = [now, addDays(now, 1)]
  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        {quickDays.map((day) => (
          <Pill key={toDateKey(day)} active={toDateKey(day) === dateKey} disabled={disabled} onClick={() => onDate(toDateKey(day))}>
            {formatDay(day)}
          </Pill>
        ))}
        <input
          type="date"
          aria-label="Booking date"
          value={dateKey}
          min={toDateKey(now)}
          disabled={disabled}
          onChange={(e) => e.target.value && onDate(e.target.value)}
          className={`${FIELD} !h-8 !w-auto`}
        />
      </div>
      {slots.length === 0 ? (
        <p className="mt-3 text-[12px] text-[#47464A]">No time left on this day.</p>
      ) : (
        <div role="group" aria-label="Time slots" className="mt-3 flex max-h-[176px] flex-wrap content-start gap-2 overflow-y-auto">
          {slots.map((slot) => (
            <Pill
              key={slot.time}
              active={selected?.time === slot.time}
              warn={slot.issues.length > 0}
              title={slot.issues.map((i) => i.message).join(' ') || undefined}
              disabled={disabled}
              onClick={() => onPick(slot.time)}
            >
              {formatRange(slot.start, slot.end)}
              {slot.issues.length > 0 && <span className="sr-only"> (has a conflict)</span>}
            </Pill>
          ))}
        </div>
      )}
    </div>
  )
}

export function SmartSuggestion({ suggested, selected, total, need, open, onToggle, onUseSuggested, pickerProps }) {
  const isSuggested = Boolean(selected && suggested && selected.time === suggested.time)
  return (
    <section className="rounded-[12px] border-0 border-l-4 border-solid border-[#00C853] bg-[#E8F5E9] p-4 shadow-[0_8px_24px_rgba(15,15,17,0.04)] md:p-7">
      <div className="flex items-center gap-2.5">
        <Sparkles size={22} className="text-[#006E2A]" aria-hidden="true" />
        <h2 className="text-[18px] font-semibold">
          {isSuggested || !selected ? 'Optimal Slot Suggested' : 'Your Selected Slot'}
        </h2>
      </div>
      <p className="mt-2 text-[12px] text-[#47464A]">
        Earliest slot that fits host hours, quiet hours and your bookings.
      </p>

      <div className="mt-3 rounded-[12px] bg-white px-[17px]">
        <div className="flex items-center justify-between gap-3 border-0 border-b border-solid border-[#DBE4ED]/60 py-5">
          <span className="text-[12px] text-[#47464A]">{isSuggested || !selected ? 'Recommended Time' : 'Selected Time'}</span>
          <span className="text-right text-[17px] font-semibold">
            {selected ? formatRange(selected.start, selected.end) : 'No open slot'}
            {selected && <span className="block text-[12px] font-normal text-[#47464A]">{formatDay(selected.start)}</span>}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 py-4">
          <span className="text-[12px] text-[#47464A]">Estimated Total</span>
          <span className="text-right">
            <span className="text-[17px] font-semibold text-[#006E2A]">{total != null ? formatRupees(total) : '—'}</span>{' '}
            {!need.error && <span className="text-[12px] text-[#47464A]">({need.kwh.toFixed(1)} kWh)</span>}
          </span>
        </div>
      </div>

      {!isSuggested && suggested && (
        <button type="button" onClick={onUseSuggested} className="mt-3 text-[13px] font-semibold text-[#006E2A] underline">
          Use suggested {formatRange(suggested.start, suggested.end)}
        </button>
      )}

      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-[8px] bg-[#E6EFF8] text-[15px] text-[#47464A]"
      >
        <RefreshCw size={16} aria-hidden="true" />
        Change Slot / Flexible Reschedule
      </button>

      {open && <SlotPicker selected={selected} {...pickerProps} />}
    </section>
  )
}

export function SlotWarnings({ issues }) {
  if (issues.length === 0) return null
  return (
    <ul role="alert" className="m-0 flex list-none flex-col gap-2 p-0">
      {issues.map((issue) => (
        <li
          key={issue.message}
          className={`flex items-start gap-2 rounded-[8px] px-3 py-2.5 text-[13px] ${
            issue.blocking ? 'bg-[#FFDAD6] text-[#93000A]' : 'bg-[#FFF4E5] text-[#8B5000]'
          }`}
        >
          <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          {issue.message}
        </li>
      ))}
    </ul>
  )
}

function Hours({ title, entries, empty, from, to }) {
  return (
    <div className="mt-3">
      <p className="text-[12px] font-semibold">{title}</p>
      {entries.length === 0 ? (
        <p className="mt-1 text-[12px] text-[#47464A]">{empty}</p>
      ) : (
        [...entries]
          .sort((a, b) => (a.dayOfWeek ?? 0) - (b.dayOfWeek ?? 0))
          .map((entry, i) => (
            <p key={i} className="mt-1 flex justify-between gap-3 text-[12px] text-[#47464A]">
              <span>{entry.dayOfWeek == null ? 'Every day' : DAYS[entry.dayOfWeek - 1]}</span>
              <span>
                {entry[from]} – {entry[to]}
              </span>
            </p>
          ))
      )}
    </div>
  )
}

export function HostNotes({ charger, vehicleNote, onVehicleNote, disabled }) {
  return (
    <section className={CARD}>
      <h2 className="text-[17px] font-semibold">Host Notes</h2>
      <p className="mt-2 text-[12px] text-[#47464A]">
        {charger.accessInstructions || 'The host has not added access instructions.'}
      </p>
      <Hours title="Operating hours" entries={charger.availabilitySlots ?? []} empty="Open at any time." from="startTime" to="endTime" />
      <Hours title="Quiet hours" entries={charger.quietHours ?? []} empty="None." from="quietStart" to="quietEnd" />

      {onVehicleNote && (
        <label className="mt-4 flex flex-col gap-1 border-0 border-t border-solid border-[#DBE4ED]/60 pt-4 text-[12px] text-[#47464A]">
          Electric vehicle (optional)
          <input
            type="text"
            value={vehicleNote}
            disabled={disabled}
            onChange={(e) => onVehicleNote(e.target.value)}
            placeholder="Vehicle model and registration number"
            className={FIELD}
          />
          <span>Not saved with the booking yet.</span>
        </label>
      )}
    </section>
  )
}
