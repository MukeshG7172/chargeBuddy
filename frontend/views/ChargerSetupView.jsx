'use client'

/**
 * Charger setup: add (`/host/chargers/new`, `/host/chargers/setup`) and
 * edit (`/host/chargers/[id]/setup`).
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  CircleAlert,
  CircleGauge,
  Info,
  KeyRound,
  MapPin,
  Moon,
  Plug,
  ShieldCheck,
  Sun,
  X,
  Zap,
} from 'lucide-react'
import '@/app/driver-tailwind.css'
import { useAuth } from '@/context/AuthContext'
import { apiGet, apiPost, apiPut } from '@/lib/api'
import { HostFooter, HostHeader } from '@/components/host/dashboard/HostChrome'
import useHostDashboard from '@/components/host/dashboard/useHostDashboard'
import { formatTime, groupBookings, isCheckable } from '@/components/host/dashboard/dashboardData'
import {
  ACCESS_NOTE_PRESETS,
  ALL_DAYS,
  CONNECTORS,
  DEFAULT_FORM,
  EVERY_DAY,
  POWER_LIMITS,
  POWER_PRESETS,
  QUIET_FIELDS,
  RATE_LIMITS,
  SLOT_FIELDS,
  buildPayload,
  deriveGridArea,
  formFromCharger,
  toMinutes,
  validateHardwareStep,
  validateLocationStep,
} from '@/components/host/charger-setup/setupRules'

const LocationPicker = dynamic(() => import('@/components/map/LocationPickerMap'), {
  ssr: false,
  loading: () => <p className="py-24 text-center text-[13px] text-[#47464A]">Loading map…</p>,
})

const STEP_LABELS = ['Hardware & Rules', 'Location & Access']
const CONNECTOR_TILES = [
  { value: 'TYPE_2', Icon: Plug },
  { value: 'CCS_2', Icon: Zap },
  { value: 'BHARAT_AC001', Icon: CircleGauge },
]

const PRICING_OPTIONS = [
  {
    value: 'PER_KWH',
    label: 'Per kWh Consumed',
    desc: 'Calibrated automatically via smart energy metering.',
    recommended: true,
  },
  { value: 'PER_HOUR', label: 'Per Hour Parked', desc: 'Flat hourly tariff regardless of total units pulled.' },
]

const card = 'rounded-[12px] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
const label = 'text-[13px] font-semibold text-[#141D23]'
const control =
  'box-border w-full rounded-[8px] border border-solid bg-[#ECF5FE] px-3.5 text-[14px] text-[#141D23] outline-none focus:border-[#006E2A]'
const borderFor = (error) => (error ? 'border-[#BA1A1A]' : 'border-transparent')

function ErrorText({ id, children }) {
  if (!children) return null
  return (
    <p id={id} role="alert" className="mt-1.5 flex items-center gap-1.5 text-[12px] text-[#BA1A1A]">
      <CircleAlert size={13} className="shrink-0" aria-hidden="true" />
      {children}
    </p>
  )
}

function CardHeader({ Icon, title, subtitle, dark = false, trailing }) {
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

/* ── Step 1: hardware and tariff ─────────────────────────────────────────── */

function ConnectorField({ value, onChange, error }) {
  return (
    <div className="mt-5">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="connector-type" className={label}>
          Connector Type
        </label>
        <span className="text-[12px] font-medium text-[#006E2A]">Standards Compliant</span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {CONNECTOR_TILES.map(({ value: tile, Icon }) => {
          const active = value === tile
          const option = CONNECTORS.find((c) => c.value === tile)
          return (
            <button
              key={tile}
              type="button"
              onClick={() => onChange(tile)}
              aria-pressed={active}
              className={`flex min-h-24 flex-col items-start gap-1 rounded-[8px] p-3 text-left ${
                active ? 'bg-black text-white' : 'bg-[#ECF5FE] text-[#141D23]'
              }`}
            >
              <span className="flex w-full items-center justify-between">
                <Icon size={18} aria-hidden="true" />
                {active && <Check size={15} aria-hidden="true" />}
              </span>
              <span className="text-[13px] font-semibold">{option.label}</span>
              <span className={`text-[11px] ${active ? 'text-white/60' : 'text-[#47464A]'}`}>{option.spec}</span>
            </button>
          )
        })}
      </div>
      <select
        id="connector-type"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${control} ${borderFor(error)} mt-2 h-9`}
      >
        {CONNECTORS.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>
      <ErrorText>{error}</ErrorText>
    </div>
  )
}

function PowerField({ value, onChange, error }) {
  return (
    <div className="mt-5">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="power-kw" className={label}>
          Power Output Rating (kW)
        </label>
        <span className="text-[12px] text-[#47464A]">
          {POWER_LIMITS.min}–{POWER_LIMITS.max} kW
        </span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-0.5 rounded-[12px] bg-[#ECF5FE] p-1">
        {POWER_PRESETS.map((preset) => {
          const active = Number(value) === preset.value
          return (
            <button
              key={preset.value}
              type="button"
              onClick={() => onChange(preset.value)}
              aria-pressed={active}
              className={`min-h-9 rounded-[8px] px-1 text-[13px] ${
                active ? 'bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)]' : 'text-[#47464A]'
              }`}
            >
              <span className={active ? 'font-semibold' : ''}>{preset.value} kW</span>{' '}
              <span className="text-[11px] text-[#47464A]">({preset.note})</span>
            </button>
          )
        })}
      </div>
      <input
        id="power-kw"
        type="number"
        inputMode="decimal"
        min={POWER_LIMITS.min}
        max={POWER_LIMITS.max}
        step="0.1"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'power-error' : undefined}
        className={`${control} ${borderFor(error)} mt-2 h-9`}
      />
      <ErrorText id="power-error">{error}</ErrorText>
    </div>
  )
}

function TariffBlock({ form, errors, onChange }) {
  const limits = RATE_LIMITS[form.pricingModel]
  return (
    <div className="mt-5">
      <div className="flex items-center justify-between gap-3">
        <p className={label}>Tariff &amp; Billing Rules</p>
        <span className="flex items-center gap-1 text-[12px] font-medium text-[#006E2A]">
          <BadgeCheck size={14} aria-hidden="true" /> Direct UPI Settlement
        </span>
      </div>

      <div className="mt-2 grid items-start gap-4 md:grid-cols-2">
        <div className="rounded-[12px] bg-[#ECF5FE] p-4">
          <label htmlFor="base-rate" className={label}>
            Base Rate
          </label>
          <div
            className={`mt-2 flex h-12 items-center gap-1 rounded-[8px] border border-solid bg-white px-3.5 focus-within:border-[#006E2A] ${borderFor(errors.baseRate)}`}
          >
            <span className="text-[22px] font-semibold">₹</span>
            <input
              id="base-rate"
              type="number"
              inputMode="decimal"
              min={limits.min}
              max={limits.max}
              step={limits.step}
              value={form.baseRate}
              onChange={(e) => onChange('baseRate', e.target.value)}
              aria-invalid={Boolean(errors.baseRate)}
              className="w-full min-w-0 border-0 bg-transparent p-0 text-[24px] font-bold text-[#141D23] outline-none"
            />
            <span className="text-[12px] whitespace-nowrap text-[#47464A]">{limits.unit}</span>
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-[12px] text-[#47464A]">
            <Info size={13} aria-hidden="true" />
            Allowed range: ₹{limits.min} – ₹{limits.max} {limits.unit}
          </p>
          <ErrorText>{errors.baseRate}</ErrorText>
        </div>

        <div className="flex flex-col gap-2">
          {PRICING_OPTIONS.map((option) => {
            const active = form.pricingModel === option.value
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onChange('pricingModel', option.value)}
                aria-pressed={active}
                className={`flex items-start gap-3.5 rounded-[12px] p-3.5 text-left ${
                  active ? 'bg-white shadow-[0_1px_4px_rgba(0,0,0,0.08)]' : 'bg-[#ECF5FE]'
                }`}
              >
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full ${
                    active ? 'bg-black text-white' : 'bg-[#E6EFF8]'
                  }`}
                >
                  {active && <Check size={14} aria-hidden="true" />}
                </span>
                <span>
                  <span className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold text-[#141D23]">
                    {option.label}
                    {option.recommended && (
                      <span className="rounded-full bg-[#5CFD80] px-2 py-0.5 text-[11px] font-medium text-[#00732C]">
                        Recommended
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-[12px] text-[#47464A]">{option.desc}</span>
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-4 flex min-h-10 items-center gap-2 rounded-[8px] bg-[#ECF5FE] px-2 py-2 text-[12px]">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#006E2A] text-white">
          <Zap size={13} aria-hidden="true" />
        </span>
        <p>
          <strong>0% commission</strong> applied to your first 30 days of hosting with ChargeBuddy Partner Launch.
        </p>
      </div>
    </div>
  )
}

function HardwareCard({ form, errors, onChange }) {
  return (
    <section className={card}>
      <CardHeader
        Icon={Zap}
        title="Hardware & Power Specifications"
        subtitle="Identify your EV wallbox to accurately match with compatible drivers"
        trailing={
          <span className="hidden rounded-full bg-[#E6EFF8] px-2.5 py-1 text-[12px] whitespace-nowrap sm:block">
            Residential Tier
          </span>
        }
      />
      <label htmlFor="charger-title" className={label}>
        Charger Title / Name
      </label>
      <input
        id="charger-title"
        type="text"
        value={form.title}
        placeholder="e.g. Kovilambakkam Home Wallbox Pro"
        onChange={(e) => onChange('title', e.target.value)}
        aria-invalid={Boolean(errors.title)}
        className={`${control} ${borderFor(errors.title)} mt-2 h-9`}
      />
      <p className="mt-1.5 text-[12px] text-[#47464A]">Public listing title shown on driver discovery maps.</p>
      <ErrorText>{errors.title}</ErrorText>

      <ConnectorField value={form.connectorType} onChange={(v) => onChange('connectorType', v)} error={errors.connectorType} />
      <PowerField value={form.powerOutputKw} onChange={(v) => onChange('powerOutputKw', v)} error={errors.powerOutputKw} />
      <TariffBlock form={form} errors={errors} onChange={onChange} />
    </section>
  )
}

/* ── Step 1: quiet hours ─────────────────────────────────────────────────── */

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

function QuietHoursCard({ form, errors, onChange }) {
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

/* ── Step 2: location and access ─────────────────────────────────────────── */

function LocationStep({ form, errors, onChange, onMapChange }) {
  return (
    <>
      <section className={card}>
        <CardHeader
          Icon={MapPin}
          title="Installation Address"
          subtitle="Pin the parking bay or gate. Drivers get directions to this exact spot."
        />
        <div className="grid gap-4 md:grid-cols-[1fr_180px]">
          <div>
            <label htmlFor="charger-address" className={label}>
              Street Address
            </label>
            <input
              id="charger-address"
              type="text"
              value={form.address}
              placeholder="Door No, Street Name, Area"
              onChange={(e) => onChange('address', e.target.value)}
              aria-invalid={Boolean(errors.address)}
              className={`${control} ${borderFor(errors.address)} mt-2 h-9`}
            />
            <ErrorText>{errors.address}</ErrorText>
          </div>
          <div>
            <label htmlFor="charger-pincode" className={label}>
              Postal PIN Code
            </label>
            <input
              id="charger-pincode"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={form.pincode}
              placeholder="600040"
              onChange={(e) => onChange('pincode', e.target.value.replace(/\D/g, ''))}
              aria-invalid={Boolean(errors.pincode)}
              className={`${control} ${borderFor(errors.pincode)} mt-2 h-9`}
            />
            <ErrorText>{errors.pincode}</ErrorText>
          </div>
        </div>
        <div className="mt-4">
          <LocationPicker
            variant="light"
            initialLat={Number(form.lat)}
            initialLng={Number(form.lng)}
            onLocationChange={onMapChange}
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[8px] bg-[#ECF5FE] p-3">
          <div>
            <p className="text-[12px] text-[#47464A]">Detected Grid Area</p>
            <p className="text-[13px] font-semibold">{form.gridArea}</p>
          </div>
          <span className="text-[12px] text-[#47464A]">
            {Number(form.lat).toFixed(5)}, {Number(form.lng).toFixed(5)}
          </span>
        </div>
      </section>

      <section className={card}>
        <CardHeader Icon={KeyRound} title="Access Instructions" subtitle="Shown to drivers before they arrive." />
        <label htmlFor="charger-access" className={label}>
          Gate Access &amp; Start Instructions
        </label>
        <textarea
          id="charger-access"
          rows={3}
          value={form.accessNotes}
          placeholder="Gate timings, which bell to ring, wallbox passcode instructions…"
          onChange={(e) => onChange('accessNotes', e.target.value)}
          aria-invalid={Boolean(errors.accessNotes)}
          className={`${control} ${borderFor(errors.accessNotes)} mt-2 resize-y py-2.5 font-[inherit]`}
        />
        <ErrorText>{errors.accessNotes}</ErrorText>
        <div className="mt-2 flex flex-wrap gap-2">
          {ACCESS_NOTE_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onChange('accessNotes', preset)}
              className={`rounded-full px-3 py-1 text-[12px] ${
                form.accessNotes === preset ? 'bg-black text-white' : 'bg-[#E6EFF8] text-[#47464A]'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
      </section>
    </>
  )
}

/* ── Page ────────────────────────────────────────────────────────────────── */

export default function ChargerSetupView({
  chargerId = null,
  activeChargerId,
  onChangeCharger,
  kycStatus,
  toast,
  onShowToast,
  onDismissToast,
}) {
  const router = useRouter()
  const { user, logout } = useAuth()
  const { chargers, bookings } = useHostDashboard()
  const isEdit = Boolean(chargerId)

  const [step, setStep] = useState(1)
  const [form, setForm] = useState(DEFAULT_FORM)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)
  const [loadState, setLoadState] = useState(isEdit ? 'loading' : 'ready') // 'loading' | 'ready' | 'failed'
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [changed, setChanged] = useState({ quiet: false, slots: false })
  const submitting = useRef(false)

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(onDismissToast, 5000)
    return () => clearTimeout(timer)
  }, [toast, onDismissToast])

  // Load the listing being edited. A failed load never falls back to defaults,
  // since saving those would overwrite the real charger.
  useEffect(() => {
    setStep(1)
    setErrors({})
    setSubmitError('')
    setChanged({ quiet: false, slots: false })
    if (!chargerId) {
      setForm(DEFAULT_FORM)
      setLoadState('ready')
      return undefined
    }
    let active = true
    setLoadState('loading')
    apiGet(`/chargers/${encodeURIComponent(chargerId)}`)
      .then((res) => {
        const data = res?.data
        if (!data) throw new Error('Charger not found')
        if (!active) return
        setForm(formFromCharger(data))
        setLoadState('ready')
      })
      .catch(() => active && setLoadState('failed'))
    return () => {
      active = false
    }
  }, [chargerId, loadAttempt])

  const setField = useCallback((key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (QUIET_FIELDS.includes(key)) setChanged((c) => ({ ...c, quiet: true }))
    if (SLOT_FIELDS.includes(key)) setChanged((c) => ({ ...c, slots: true }))
    setErrors((prev) => {
      const next = { ...prev }
      delete next[key]
      if (QUIET_FIELDS.includes(key) || SLOT_FIELDS.includes(key)) {
        delete next.quietRange
        delete next.operatingRange
      }
      if (key === 'pricingModel') delete next.baseRate
      if (key === 'lat' || key === 'lng') delete next.address
      return next
    })
  }, [])

  const handleMapChange = useCallback(({ lat, lng, address }) => {
    setForm((prev) => ({
      ...prev,
      lat,
      lng,
      ...(address ? { address, gridArea: deriveGridArea(address) } : {}),
    }))
  }, [])

  const checkSchedule = !isEdit || changed.quiet || changed.slots

  const goToStep = (next) => {
    setStep(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const hardware = validateHardwareStep(form, { checkSchedule })

    if (step === 1) {
      setErrors(hardware)
      setSubmitError('')
      if (Object.keys(hardware).length === 0) goToStep(2)
      return
    }

    const location = validateLocationStep(form)
    setErrors({ ...hardware, ...location })
    if (Object.keys(hardware).length > 0) {
      setSubmitError('Please fix the highlighted hardware and quiet-hour fields.')
      goToStep(1)
      return
    }
    if (Object.keys(location).length > 0) {
      setSubmitError('Please fix the highlighted fields before publishing your charger.')
      return
    }

    if (submitting.current) return
    submitting.current = true
    setSaving(true)
    setSubmitError('')
    try {
      const payload = buildPayload(form, {
        includeSlots: !isEdit || changed.slots,
        includeQuiet: !isEdit || changed.quiet,
      })
      if (isEdit) {
        await apiPut(`/chargers/${encodeURIComponent(chargerId)}`, payload)
        onShowToast?.('Charger updated successfully.', 'success')
      } else {
        await apiPost('/chargers', payload)
        onShowToast?.(`Charger "${payload.title}" published successfully!`, 'success')
      }
      router.push('/host/chargers')
    } catch (err) {
      const message = err.message || 'Failed to save charger. Please try again.'
      setSubmitError(message)
      onShowToast?.(message, 'error')
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  const leave = () => router.push('/host')
  const goBack = () => (step === 2 ? goToStep(1) : router.push('/host/chargers'))

  const headerCharger =
    chargers.find((c) => c.id === (chargerId || activeChargerId)) || chargers[0] || null
  const now = new Date()
  const alerts = groupBookings(bookings, now)
    .today.filter((b) => isCheckable(b) && new Date(b.endTime) > now)
    .map((b) => ({
      id: b.id,
      title: `${b.driverName || 'Driver'} arrives ${formatTime(b.startTime)}`,
      detail: b.chargerTitle,
    }))

  return (
    <div className="driver-ui flex min-h-screen w-full flex-col bg-[#F6FAFF] text-[#141D23]">
      <HostHeader
        user={user}
        onLogout={() => {
          logout?.()
          router.push('/login')
        }}
        kycStatus={kycStatus}
        chargers={chargers}
        charger={headerCharger}
        onSelectCharger={onChangeCharger}
        alerts={alerts}
        activeHref="/host/chargers/setup"
      />

      <main className="mx-auto box-border flex w-full max-w-[896px] flex-col px-4 pt-8 pb-10">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={goBack}
            aria-label="Go back"
            className="flex size-10 items-center justify-center rounded-full bg-white text-[#141D23] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
          <span className="flex h-6 items-center gap-2 rounded-full bg-[#5CFD80] px-3.5 text-[12px] font-medium text-[#00732C]">
            <span className="size-2 rounded-full bg-[#006E2A]" aria-hidden="true" />
            Step {step} of 2: {STEP_LABELS[step - 1]}
          </span>
        </div>

        <h1 className="mt-8 text-[24px] leading-tight font-bold tracking-[-0.3px]">
          {isEdit ? 'Update Charger & Availability Rules' : 'List New Charger & Set Availability Rules'}
        </h1>
        <p className="mt-2 max-w-[620px] text-[14px] text-[#47464A]">
          Configure technical hardware specifications, driver tariffs, and automated neighbourhood quiet hours to
          ensure peace of mind.
        </p>

        {submitError && (
          <p role="alert" className="mt-5 rounded-[12px] bg-[#FFDAD6] px-4 py-3 text-[13px] text-[#BA1A1A]">
            {submitError}
          </p>
        )}

        {loadState === 'loading' && <p className="mt-6 text-[14px] text-[#47464A]">Loading charger…</p>}

        {loadState === 'failed' && (
          <div role="alert" className={`${card} mt-6`}>
            <p className="text-[14px]">Could not load this charger, so nothing can be changed yet.</p>
            <button
              type="button"
              onClick={() => setLoadAttempt((n) => n + 1)}
              className="mt-4 h-9 rounded-full bg-black px-5 text-[14px] text-white"
            >
              Retry
            </button>
          </div>
        )}

        {loadState === 'ready' && (
          <form noValidate onSubmit={handleSubmit} className="mt-8 flex flex-col gap-6">
            {step === 1 ? (
              <>
                <HardwareCard form={form} errors={errors} onChange={setField} />
                <QuietHoursCard form={form} errors={errors} onChange={setField} />
              </>
            ) : (
              <LocationStep form={form} errors={errors} onChange={setField} onMapChange={handleMapChange} />
            )}

            <div className="mt-3 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={step === 2 ? () => goToStep(1) : leave}
                disabled={saving}
                className="h-[52px] rounded-[12px] bg-[#E6EFF8] px-6 text-[14px] font-semibold text-[#141D23] disabled:opacity-50"
              >
                {step === 2 ? 'Back' : 'Cancel & Return to Dashboard'}
              </button>
              <button
                // Separate keys stop the step 1 click from submitting step 2.
                key={step}
                type="submit"
                disabled={saving}
                className="flex h-[52px] items-center justify-center gap-2 rounded-[12px] bg-[#5CFD80] px-8 text-[14px] font-semibold text-[#00732C] shadow-[0_4px_6px_rgba(0,0,0,0.1)] disabled:opacity-60"
              >
                {step === 1
                  ? 'Continue to Location'
                  : saving
                    ? 'Saving…'
                    : isEdit
                      ? 'Save Changes'
                      : 'Publish Charger & Enable Slots'}
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </form>
        )}
      </main>

      <HostFooter />

      {toast && (
        <div
          role="status"
          className="fixed right-6 bottom-6 z-[60] flex max-w-[420px] items-center gap-3 rounded-[12px] bg-[#1B1B1D] px-4 py-3 text-[13px] text-white"
        >
          <span className={`size-2 shrink-0 rounded-full ${toast.type === 'error' ? 'bg-[#BA1A1A]' : 'bg-[#69FF87]'}`} />
          <span className="flex-1">{toast.message}</span>
          <button type="button" aria-label="Dismiss" onClick={onDismissToast} className="text-white">
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  )
}
