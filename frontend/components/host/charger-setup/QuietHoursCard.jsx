'use client'

import { CircleAlert, Moon, ShieldCheck, Sun } from 'lucide-react'
import { ALL_DAYS, EVERY_DAY, toMinutes } from './setupRules'

export const card = 'rounded-[12px] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
export const label = 'text-[13px] font-semibold text-[#141D23]'
export const control =
  'box-border w-full rounded-[8px] border border-solid bg-[#ECF5FE] px-3.5 text-[14px] text-[#141D23] outline-none focus:border-[#006E2A]'
export const borderFor = (error) => (error ? 'border-[#BA1A1A]' : 'border-transparent')

export function ErrorText({ id, children }) {
  if (!children) return null
  return (
    <p id={id} role="alert" className="mt-1.5 flex items-center gap-1.5 text-[12px] text-[#BA1A1A]">
      <CircleAlert size={13} className="shrink-0" aria-hidden="true" />
      {children}
    </p>
  )
}

export function CardHeader({ Icon, title, subtitle, dark = false, trailing }) {
  return (
    <div className="mb-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-2">
        <span
          className={`flex shrink-0 items-center justify-center ${
            dark ? 'size-10 rounded-full bg-black text-white' : 'size-8 rounded-[8px] bg-[#ECF5FE] text-[#141D23]'
          }`}
        >
          <Icon size={dark ? 18 : 16} aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-[16px] font-semibold">{title}</h2>
          <p className="text-[12px] text-[#47464A]">{subtitle}</p>
        </div>
      </div>
      {trailing}
    </div>
  )
}

function TimeCard({ id, title, caption, Icon, value, onChange, error }) {
  const minutes = toMinutes(value)
  const hour = minutes === null ? null : Math.floor(minutes / 60)
  const clock =
    hour === null
      ? '--:--'
      : `${String(hour % 12 || 12).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`

  return (
    <div className={`rounded-[12px] border border-solid bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.05)] ${borderFor(error)}`}>
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-[12px] text-[#47464A]">
          {title}
        </label>
        <Icon size={16} className="text-[#47464A]" aria-hidden="true" />
      </div>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1" aria-hidden="true">
          <span className="text-[28px] leading-tight font-bold">{clock}</span>
          {hour !== null && (
            <span className="rounded-[4px] bg-[#E6EFF8] px-1.5 py-0.5 text-[11px] font-semibold">
              {hour < 12 ? 'AM' : 'PM'}
            </span>
          )}
        </p>
        <input
          id={id}
          type="time"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
          className="h-[30px] rounded-[8px] border-0 bg-[#ECF5FE] px-2 text-[13px] text-[#141D23]"
        />
      </div>
      <p className="mt-1 text-[12px] text-[#47464A]">{caption}</p>
    </div>
  )
}

function DayPills({ days, onChange, error }) {
  const everyDay = days.length === EVERY_DAY.length
  const toggle = (id) =>
    onChange(days.includes(id) ? days.filter((d) => d !== id) : [...days, id].sort((a, b) => a - b))

  return (
    <fieldset className="m-0 mt-5 border-0 p-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <legend className={`${label} float-left p-0`}>Active Quiet Days</legend>
        <label className="flex cursor-pointer items-center gap-1.5 text-[12px]">
          <input
            type="checkbox"
            checked={everyDay}
            onChange={() => onChange(everyDay ? [] : EVERY_DAY)}
            className="m-0 size-4 accent-black"
          />
          Everyday (All 7 Days)
        </label>
      </div>
      <div className="mt-2 grid grid-cols-4 gap-1 sm:grid-cols-7">
        {ALL_DAYS.map((day) => {
          const active = days.includes(day.id)
          return (
            <button
              key={day.id}
              type="button"
              onClick={() => toggle(day.id)}
              aria-pressed={active}
              className={`h-12 rounded-[12px] text-[13px] font-medium ${
                active ? 'bg-black text-white' : 'bg-white text-[#47464A]'
              }`}
            >
              {day.short}
            </button>
          )
        })}
      </div>
      <ErrorText>{error}</ErrorText>
    </fieldset>
  )
}

/** Shared quiet-hours toggle, time window, and active days card. */
export default function QuietHoursCard({ form, errors, onChange, showOperatingWindow = false }) {
  const on = form.quietEnabled
  return (
    <section className="rounded-[12px] bg-[#E6EFF8] p-6 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
      <CardHeader
        Icon={Moon}
        dark
        title="Host Quiet Hours Exclusions"
        subtitle="Automatically block public reservations during night hours to preserve residential neighbourhood peace."
        trailing={
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-[12px] font-medium">{on ? 'Active' : 'Off'}</span>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-label="Quiet hours"
              onClick={() => onChange('quietEnabled', !on)}
              className={`flex h-7 w-12 items-center rounded-full px-0.5 ${on ? 'justify-end bg-[#006E2A]' : 'justify-start bg-[#858386]'}`}
            >
              <span className="size-6 rounded-full bg-white shadow-[0_2px_4px_rgba(0,0,0,0.1)]" />
            </button>
          </div>
        }
      />

      {on && (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <TimeCard
              id="quiet-start"
              title="Lock Out Starts"
              caption="Gates locked / driveway inactive"
              Icon={Moon}
              value={form.quietStart}
              onChange={(v) => onChange('quietStart', v)}
              error={errors.quietRange}
            />
            <TimeCard
              id="quiet-end"
              title="Slots Resume Morning"
              caption="Accept morning commuters"
              Icon={Sun}
              value={form.quietEnd}
              onChange={(v) => onChange('quietEnd', v)}
              error={errors.quietRange}
            />
          </div>
          <ErrorText>{errors.quietRange}</ErrorText>
        </>
      )}

      {showOperatingWindow && (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-[13px]">
            <span className="font-semibold">Bookable window</span>
            {[
              ['operatingStart', 'Bookable from'],
              ['operatingEnd', 'Bookable until'],
            ].map(([key, name], index) => (
              <span key={key} className="flex items-center gap-2">
                {index === 1 && <span className="text-[#47464A]">to</span>}
                <input
                  type="time"
                  aria-label={name}
                  value={form[key]}
                  onChange={(e) => onChange(key, e.target.value)}
                  className={`h-[30px] rounded-[8px] border border-solid bg-white px-2 text-[13px] ${borderFor(errors.operatingRange)}`}
                />
              </span>
            ))}
          </div>
          <ErrorText>{errors.operatingRange}</ErrorText>
        </>
      )}

      {on && (
        <>
          <div className="mt-4 flex items-start gap-2 rounded-[12px] bg-[#ECF5FE] p-3.5">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#006E2A]" aria-hidden="true" />
            <div>
              <p className="text-[13px] font-semibold">Protection Guarantee</p>
              <p className="text-[12px] text-[#47464A]">
                Drivers cannot book times that overlap{' '}
                <strong>
                  {form.quietStart || '--:--'} – {form.quietEnd || '--:--'}
                </strong>{' '}
                on your selected quiet days.
              </p>
            </div>
          </div>
          <DayPills days={form.quietDays} onChange={(v) => onChange('quietDays', v)} error={errors.quietDays} />
        </>
      )}
    </section>
  )
}
