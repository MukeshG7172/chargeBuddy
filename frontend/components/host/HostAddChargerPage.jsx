'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import {
  ArrowLeft,
  ArrowRight,
  BatteryCharging,
  Bolt,
  Check,
  CircleAlert,
  KeyRound,
  MapPin,
  Moon,
  Plug,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react'
import { apiGet, apiPost, apiPut } from '@/lib/api'
import styles from './HostAddChargerPage.module.css'

const DynamicLocationPicker = dynamic(() => import('@/components/map/LocationPickerMap'), {
  ssr: false,
  loading: () => <div className={styles.mapLoading}>Loading map pin selector…</div>,
})

/* ─── Constants ──────────────────────────────────────────────────────────── */

const ALL_DAYS = [
  { id: 1, short: 'Mon', full: 'Monday' },
  { id: 2, short: 'Tue', full: 'Tuesday' },
  { id: 3, short: 'Wed', full: 'Wednesday' },
  { id: 4, short: 'Thu', full: 'Thursday' },
  { id: 5, short: 'Fri', full: 'Friday' },
  { id: 6, short: 'Sat', full: 'Saturday' },
  { id: 7, short: 'Sun', full: 'Sunday' },
]

const STEPS = [
  { id: 1, label: 'Hardware & Rules' },
  { id: 2, label: 'Location & Access' },
]

/** Connector tiles map 1:1 onto the backend `ConnectorType` enum. */
const CONNECTOR_OPTIONS = [
  { value: 'TYPE_2', label: 'Type 2 AC', spec: 'Mennekes · AC charging', chip: 'AC · TIER 2', Icon: Plug },
  { value: 'CCS_2', label: 'CCS2 Fast DC', spec: 'Combined · DC fast', chip: 'DC FAST', Icon: Zap },
  {
    value: 'BHARAT_AC001',
    label: 'GB/T Standard',
    spec: 'Bharat AC 001 · 2W/4W',
    chip: 'GB/T · AC001',
    Icon: BatteryCharging,
  },
]

const POWER_OPTIONS = [
  { value: 7.4, label: '7.4 kW', note: 'Home AC' },
  { value: 11, label: '11 kW', note: 'Three-phase' },
  { value: 22, label: '22 kW', note: 'Fast AC' },
]

const PRICING_OPTIONS = [
  {
    value: 'PER_KWH',
    label: 'Per kWh',
    desc: 'Billed on the energy actually delivered.',
    recommended: true,
  },
  {
    value: 'PER_HOUR',
    label: 'Per hour',
    desc: 'Billed on the time the vehicle stays plugged in.',
    recommended: false,
  },
]

/** Base-rate bounds depend on the pricing model (₹). */
const BASE_RATE_LIMITS = {
  PER_KWH: { min: 5, max: 50, unit: '/ kWh', step: 0.5 },
  PER_HOUR: { min: 5, max: 500, unit: '/ hour', step: 1 },
}

const POWER_MIN_KW = 1
const POWER_MAX_KW = 350

const ACCESS_NOTE_PRESETS = [
  'Ring the bell beside the gate',
  'Enter 6-digit PIN on wallbox screen',
  'Driveway gate open 06:00 to 22:00',
  'Park inside the gate, not on the road',
]

/** Defaults mirror the values carried by the previous add-charger flow. */
const DEFAULT_FORM = {
  // ── Step 1: Hardware & rules ──
  title: '',
  connectorType: 'TYPE_2',
  powerOutputKw: 7.4,
  pricingModel: 'PER_KWH',
  baseRate: 12.5,
  quietEnabled: true,
  quietStart: '22:00',
  quietEnd: '06:00',
  // ── Step 2: Location & access ──
  address: 'Plot 42, 2nd Avenue, Anna Nagar East, Chennai',
  pincode: '600040',
  lat: 13.08502,
  lng: 80.21014,
  gridArea: 'Chennai West - Anna Nagar East (Zone 8)',
  accessNotes: 'Enter 6-digit PIN on wallbox screen. Driveway gate open 06:00 to 22:00.',
  // ── Carried (not rendered) fields ──
  checkinPasscode: '2026',
  status: 'AVAILABLE',
  operatingStart: '06:00',
  operatingEnd: '22:00',
  availableDays: [1, 2, 3, 4, 5, 6, 7],
  quietReason: 'Residential quiet hours',
}

const DEFAULT_QUIET_DAYS = [1, 2, 3, 4, 5, 6, 7]

/* ─── Helpers ────────────────────────────────────────────────────────────── */

const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm || '')
    .split(':')
    .map((n) => Number(n))
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0
  return h * 60 + m
}

/**
 * Turns a clock window into linear [start, end) intervals on a 24h arc so
 * overnight windows (22:00 → 06:00) can be compared against day windows.
 */
const toArc = (startMin, endMin) => {
  if (startMin === endMin) return []
  if (startMin < endMin) return [[startMin, endMin]]
  return [
    [startMin, 1440],
    [0, endMin],
  ]
}

const arcsOverlap = (a, b) =>
  a.some(([s1, e1]) => b.some(([s2, e2]) => s1 < e2 && s2 < e1))

const nearestPowerOption = (kw) => {
  const value = Number(kw)
  if (!Number.isFinite(value)) return POWER_OPTIONS[0].value
  return POWER_OPTIONS.reduce((best, option) =>
    Math.abs(option.value - value) < Math.abs(best.value - value) ? option : best
  ).value
}

const normaliseConnector = (raw) => {
  const conn = String(raw || '').toUpperCase()
  if (conn.includes('CCS')) return 'CCS_2'
  if (conn.includes('CHADEMO')) return 'CHADEMO'
  if (conn.includes('BHARAT') || conn.includes('GB')) return 'BHARAT_AC001'
  if (conn.includes('THREE_PIN') || conn.includes('3-PIN')) return 'THREE_PIN'
  if (conn.includes('TYPE_2') || conn.includes('TYPE 2')) return 'TYPE_2'
  return 'TYPE_2'
}

/** Derives a human grid-area label from a reverse-geocoded address. */
const deriveGridArea = (address) => {
  const parts = String(address || '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
  if (parts.length < 2) return 'Pinned location'
  return `Chennai West - ${parts[1]} (Zone 8)`
}

/* ─── Validation ─────────────────────────────────────────────────────────── */

/**
 * Validates the hardware & rules step.
 * @returns {Object<string,string>} field -> message
 */
export function validateHardwareStep(form, quietDays) {
  const errors = {}

  if (!String(form.title || '').trim()) {
    errors.title = 'Give your charger a name drivers will recognise.'
  }

  const power = Number(form.powerOutputKw)
  if (!Number.isFinite(power) || power <= 0 || power > POWER_MAX_KW) {
    errors.powerOutputKw = `Power output must be between ${POWER_MIN_KW} and ${POWER_MAX_KW} kW.`
  } else if (!POWER_OPTIONS.some((option) => option.value === power)) {
    errors.powerOutputKw = 'Choose one of the offered power ratings.'
  }

  const limits = BASE_RATE_LIMITS[form.pricingModel] || BASE_RATE_LIMITS.PER_KWH
  const rate = Number(form.baseRate)
  if (!Number.isFinite(rate) || rate < limits.min || rate > limits.max) {
    errors.baseRate = `Base rate must be between ₹${limits.min} and ₹${limits.max}${
      form.pricingModel === 'PER_HOUR' ? ' per hour' : ' per kWh'
    }.`
  }

  if (form.quietEnabled) {
    const quietStart = toMinutes(form.quietStart)
    const quietEnd = toMinutes(form.quietEnd)

    if (form.quietStart === form.quietEnd) {
      errors.quietRange = 'Quiet hours cannot start and end at the same time.'
    } else if (
      arcsOverlap(
        toArc(quietStart, quietEnd),
        toArc(toMinutes(form.operatingStart), toMinutes(form.operatingEnd))
      )
    ) {
      errors.quietRange = `Quiet hours (${form.quietStart}–${form.quietEnd}) overlap your bookable window (${form.operatingStart}–${form.operatingEnd}).`
    }

    if (!quietDays || quietDays.length === 0) {
      errors.quietDays = 'Select at least one day for quiet hours.'
    }
  }

  return errors
}

/**
 * Validates the location & access step.
 * @returns {Object<string,string>} field -> message
 */
export function validateLocationStep(form) {
  const errors = {}

  if (!String(form.address || '').trim()) {
    errors.address = 'Street address is required.'
  }
  if (!/^\d{6}$/.test(String(form.pincode || '').trim())) {
    errors.pincode = 'Valid 6-digit postal PIN is required.'
  }
  if (!String(form.accessNotes || '').trim()) {
    errors.accessNotes = 'Gate access and start instructions are required.'
  }
  if (!Number.isFinite(Number(form.lat)) || !Number.isFinite(Number(form.lng))) {
    errors.address = 'Drop the pin on the map to set your charger location.'
  }

  return errors
}

/* ─── Sub-components ─────────────────────────────────────────────────────── */

function SetupHeader({ step, onBack }) {
  return (
    <div className={styles.topRow}>
      <button type="button" className={styles.backButton} onClick={onBack} aria-label="Go back">
        <ArrowLeft size={17} />
      </button>
      <span className={styles.stepBadge}>
        <span className={styles.stepDot} />
        Step {step} of 2: {STEPS[step - 1].label}
      </span>
    </div>
  )
}

function Stepper({ step }) {
  return (
    <div className={styles.stepper}>
      {STEPS.map((item, index) => {
        const isActive = step === item.id
        const isDone = step > item.id
        return (
          <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
            <div className={styles.stepItem}>
              <span
                className={`${styles.stepIndex} ${
                  isActive ? styles.stepIndexActive : isDone ? styles.stepIndexDone : ''
                }`}
              >
                {isDone ? <Check size={13} strokeWidth={3} /> : item.id}
              </span>
              <span className={`${styles.stepLabel} ${isActive ? styles.stepLabelActive : ''}`}>
                {item.label}
              </span>
            </div>
            {index < STEPS.length - 1 && (
              <span className={`${styles.stepLine} ${isDone ? styles.stepLineDone : ''}`} />
            )}
          </div>
        )
      })}
    </div>
  )
}

function TitleBlock({ step, isEdit }) {
  if (step === 2) {
    return (
      <div>
        <h1 className={styles.title}>Where is your charger?</h1>
        <p className={styles.subtitle}>
          Drivers get turn-by-turn directions to this exact spot, so pin the parking bay or gate —
          not the building.
        </p>
      </div>
    )
  }
  return (
    <div>
      <h1 className={styles.title}>{isEdit ? 'Update charger hardware' : 'Set up your charger'}</h1>
      <p className={styles.subtitle}>
        Drivers filter on connector type, power rating and price. Get these right and the right
        vehicles book your slot — while your quiet hours keep the neighbourhood happy.
      </p>
    </div>
  )
}

function SectionHeader({ Icon, title, subtitle, chip, iconShape = 'tile', trailing }) {
  const IconWrap = iconShape === 'disc' ? styles.iconDisc : styles.iconTile
  return (
    <div className={styles.cardHead}>
      <div className={styles.cardHeadMain}>
        <span className={IconWrap}>
          <Icon size={19} />
        </span>
        <div>
          <h2 className={styles.cardTitle}>{title}</h2>
          <p className={styles.cardSub}>{subtitle}</p>
        </div>
      </div>
      {trailing || (chip ? <span className={styles.tierChip}>{chip}</span> : null)}
    </div>
  )
}

function ConnectorTypePicker({ value, onChange }) {
  return (
    <div className={styles.connectorGrid}>
      {CONNECTOR_OPTIONS.map((option) => {
        const active = value === option.value
        const { Icon } = option
        return (
          <button
            key={option.value}
            type="button"
            className={`${styles.connectorTile} ${active ? styles.connectorTileActive : ''}`}
            onClick={() => onChange(option.value)}
            aria-pressed={active}
          >
            <span className={styles.connectorIcon}>
              <Icon size={18} />
            </span>
            <p className={styles.connectorName}>{option.label}</p>
            <p className={styles.connectorSpec}>{option.spec}</p>
            {active && (
              <span className={styles.connectorCheck}>
                <Check size={11} strokeWidth={3} />
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

function PowerSegmentedControl({ value, onChange, error }) {
  return (
    <div className={styles.field}>
      <div className={styles.label}>
        <span>Power Output</span>
        <span className={styles.labelHint}>
          {POWER_MIN_KW}–{POWER_MAX_KW} kW supported
        </span>
      </div>
      <div className={styles.segmented}>
        {POWER_OPTIONS.map((option) => {
          const active = Number(value) === option.value
          return (
            <button
              key={option.value}
              type="button"
              className={`${styles.segment} ${active ? styles.segmentActive : ''}`}
              onClick={() => onChange(option.value)}
              aria-pressed={active}
            >
              <span>{option.label}</span>
              <span className={styles.segmentNote}>{option.note}</span>
            </button>
          )
        })}
      </div>
      {error && (
        <span className={styles.errorText}>
          <CircleAlert size={13} />
          {error}
        </span>
      )}
    </div>
  )
}

function PricingModelPicker({ value, onChange }) {
  return (
    <div className={styles.field}>
      <span className={styles.label}>Pricing Model</span>
      <div className={styles.pricingPicker}>
        {PRICING_OPTIONS.map((option) => {
          const active = value === option.value
          return (
            <button
              key={option.value}
              type="button"
              className={`${styles.pricingOption} ${active ? styles.pricingOptionActive : ''}`}
              onClick={() => onChange(option.value)}
              aria-pressed={active}
            >
              <span className={`${styles.radioDot} ${active ? styles.radioDotActive : ''}`}>
                {active && <span className={styles.radioDotInner} />}
              </span>
              <span>
                <span className={styles.pricingName}>
                  {option.label}
                  {option.recommended && <span className={styles.recommendedChip}>Recommended</span>}
                </span>
                <span className={styles.pricingDesc}>{option.desc}</span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function TariffSection({ form, errors, onChange }) {
  const limits = BASE_RATE_LIMITS[form.pricingModel] || BASE_RATE_LIMITS.PER_KWH
  return (
    <>
      <div className={styles.divider} />
      <h3 className={styles.cardTitle}>Pricing &amp; Commission</h3>
      <p className={styles.cardSub} style={{ marginBottom: 16 }}>
        Set the rate drivers pay. You keep 88% of every session — the rest covers grid and platform
        costs.
      </p>

      <div className={styles.tariffGrid}>
        <div className={styles.ratePanel}>
          <span className={styles.ratePanelLabel}>Base Rate</span>
          <p className={styles.ratePanelHint}>
            ₹{limits.min} – ₹{limits.max}{' '}
            {form.pricingModel === 'PER_HOUR' ? 'per hour' : 'per kWh'}
          </p>
          <div className={styles.rateRow}>
            <input
              type="number"
              className={`${styles.rateInput} ${errors.baseRate ? styles.rateInputError : ''}`}
              value={form.baseRate}
              min={limits.min}
              max={limits.max}
              step={limits.step}
              onChange={(e) => onChange('baseRate', e.target.value)}
              aria-label="Base rate"
            />
            <span className={styles.rateUnit}>{limits.unit}</span>
          </div>
          {errors.baseRate && (
            <span className={styles.errorText} style={{ marginTop: 8 }}>
              <CircleAlert size={13} />
              {errors.baseRate}
            </span>
          )}
        </div>

        <PricingModelPicker
          value={form.pricingModel}
          onChange={(v) => onChange('pricingModel', v)}
        />
      </div>

      <div className={styles.commissionBanner}>
        <Sparkles size={15} />
        <span>
          ChargeBuddy retains a 12% platform commission, automatically deducted from each session.
          Payouts land in your bank account every week.
        </span>
      </div>
    </>
  )
}

function ToggleSwitch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`${styles.toggle} ${checked ? styles.toggleOn : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className={`${styles.toggleKnob} ${checked ? styles.toggleKnobOn : ''}`} />
    </button>
  )
}

function QuietDaysPicker({ value, onChange, error }) {
  return (
    <div className={styles.field} style={{ marginTop: 18 }}>
      <div className={styles.label}>
        <span>Active Quiet Days</span>
        <span className={styles.labelHint}>Tap a day to toggle it</span>
      </div>
      <div className={styles.daysGrid}>
        {ALL_DAYS.map((day) => {
          const active = value.includes(day.id)
          return (
            <button
              key={day.id}
              type="button"
              className={`${styles.dayPill} ${active ? styles.dayPillActive : ''}`}
              onClick={() =>
                onChange(
                  active
                    ? value.filter((d) => d !== day.id)
                    : [...value, day.id].sort((a, b) => a - b)
                )
              }
              aria-pressed={active}
            >
              {day.short}
            </button>
          )
        })}
      </div>
      {error && (
        <span className={styles.errorText}>
          <CircleAlert size={13} />
          {error}
        </span>
      )}
    </div>
  )
}

/* ── Step 1 — Hardware & rules ──────────────────────────────────────────── */

function HardwareStep({ form, quietDays, errors, onChange, onToggleQuietDay }) {
  const selectedConnector =
    CONNECTOR_OPTIONS.find((option) => option.value === form.connectorType) || CONNECTOR_OPTIONS[0]

  return (
    <>
      <section className={styles.card}>
        <SectionHeader
          Icon={Bolt}
          title="Hardware &amp; Power Specifications"
          subtitle="What the wallbox can deliver. Drivers only see chargers their car can plug into."
          chip={selectedConnector.chip}
        />

        <div className={styles.field} style={{ marginBottom: 22 }}>
          <label className={styles.label} htmlFor="charger-title">
            <span>Charger Title</span>
            <span className={styles.labelHint}>Shown on driver search cards</span>
          </label>
          <input
            id="charger-title"
            type="text"
            className={`${styles.input} ${errors.title ? styles.inputError : ''}`}
            value={form.title}
            placeholder="e.g. Anna Nagar Home Wallbox #1"
            onChange={(e) => onChange('title', e.target.value)}
          />
          {errors.title && (
            <span className={styles.errorText}>
              <CircleAlert size={13} />
              {errors.title}
            </span>
          )}
        </div>

        <div className={styles.field} style={{ marginBottom: 22 }}>
          <span className={styles.label}>Connector Socket</span>
          <ConnectorTypePicker
            value={form.connectorType}
            onChange={(value) => onChange('connectorType', value)}
          />
        </div>

        <PowerSegmentedControl
          value={form.powerOutputKw}
          onChange={(value) => onChange('powerOutputKw', value)}
          error={errors.powerOutputKw}
        />

        <TariffSection form={form} errors={errors} onChange={onChange} />
      </section>

      <section className={styles.card}>
        <SectionHeader
          Icon={Moon}
          iconShape="disc"
          title="Host Quiet Hours Exclusions"
          subtitle="Block out rest hours so no driver pulls into your driveway at 2am."
          trailing={
            <ToggleSwitch
              checked={form.quietEnabled}
              onChange={(checked) => onChange('quietEnabled', checked)}
              label="Enable quiet hours"
            />
          }
        />

        {form.quietEnabled && (
          <>
            <div className={styles.timeGrid}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="quiet-start">
                  <span>Quiet Starts</span>
                </label>
                <input
                  id="quiet-start"
                  type="time"
                  className={`${styles.input} ${errors.quietRange ? styles.inputError : ''}`}
                  value={form.quietStart}
                  onChange={(e) => onChange('quietStart', e.target.value)}
                />
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="quiet-end">
                  <span>Quiet Ends</span>
                </label>
                <input
                  id="quiet-end"
                  type="time"
                  className={`${styles.input} ${errors.quietRange ? styles.inputError : ''}`}
                  value={form.quietEnd}
                  onChange={(e) => onChange('quietEnd', e.target.value)}
                />
              </div>
            </div>
            {errors.quietRange && (
              <span className={styles.errorText} style={{ marginTop: 8 }}>
                <CircleAlert size={13} />
                {errors.quietRange}
              </span>
            )}

            <div className={styles.protection}>
              <ShieldCheck size={15} />
              <span>
                Your charger is automatically paused between these hours — bookings cannot overlap
                your quiet window. Overnight ranges (22:00 → 06:00) are supported.
              </span>
            </div>

            <QuietDaysPicker
              value={quietDays}
              onChange={onToggleQuietDay}
              error={errors.quietDays}
            />
          </>
        )}
      </section>
    </>
  )
}

/* ── Step 2 — Location & access ─────────────────────────────────────────── */

function LocationStep({ form, errors, onChange, onMapChange }) {
  return (
    <>
      <section className={styles.card}>
        <SectionHeader
          Icon={MapPin}
          title="Installation Address"
          subtitle="Drivers in your neighbourhood grid area get matched to this exact coordinate."
        />

        <div className={styles.addressGrid}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="charger-address">
              <span>Street Address</span>
              <span className={styles.labelHint}>Used for driver directions</span>
            </label>
            <input
              id="charger-address"
              type="text"
              className={`${styles.input} ${errors.address ? styles.inputError : ''}`}
              value={form.address}
              placeholder="Door No, Street Name, Area"
              onChange={(e) => onChange('address', e.target.value)}
            />
            {errors.address && (
              <span className={styles.errorText}>
                <CircleAlert size={13} />
                {errors.address}
              </span>
            )}
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="charger-pincode">
              <span>Postal PIN Code</span>
            </label>
            <input
              id="charger-pincode"
              type="text"
              inputMode="numeric"
              maxLength={6}
              className={`${styles.input} ${errors.pincode ? styles.inputError : ''}`}
              value={form.pincode}
              placeholder="600040"
              onChange={(e) => onChange('pincode', e.target.value.replace(/[^0-9]/g, ''))}
            />
            {errors.pincode && (
              <span className={styles.errorText}>
                <CircleAlert size={13} />
                {errors.pincode}
              </span>
            )}
          </div>
        </div>

        <div className={styles.mapShell}>
          <DynamicLocationPicker
            variant="light"
            initialLat={Number(form.lat)}
            initialLng={Number(form.lng)}
            onLocationChange={onMapChange}
          />
        </div>

        <div className={styles.gridReadout}>
          <MapPin size={16} />
          <div>
            <div className={styles.readoutLabel}>Detected Grid Area</div>
            <div className={styles.readoutValue}>{form.gridArea}</div>
          </div>
          <span className={styles.readoutCoords}>
            {Number(form.lat).toFixed(5)}, {Number(form.lng).toFixed(5)}
          </span>
        </div>
      </section>

      <section className={styles.card}>
        <SectionHeader
          Icon={KeyRound}
          iconShape="disc"
          title="Access Instructions"
          subtitle="Shown to drivers before they arrive, so nobody buzzes the wrong flat at 9pm."
        />

        <div className={styles.field}>
          <label className={styles.label} htmlFor="charger-access">
            <span>Gate Access &amp; Start Instructions</span>
            <span className={styles.labelHint}>Required</span>
          </label>
          <textarea
            id="charger-access"
            rows={3}
            className={`${styles.textarea} ${errors.accessNotes ? styles.textareaError : ''}`}
            value={form.accessNotes}
            placeholder="Gate timings, which bell to ring, wallbox touchscreen passcode instructions…"
            onChange={(e) => onChange('accessNotes', e.target.value)}
          />
          {errors.accessNotes && (
            <span className={styles.errorText}>
              <CircleAlert size={13} />
              {errors.accessNotes}
            </span>
          )}
          <div className={styles.chipRow}>
            {ACCESS_NOTE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`${styles.chip} ${
                  form.accessNotes === preset ? styles.chipActive : ''
                }`}
                onClick={() => onChange('accessNotes', preset)}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

/* ─── Action bar ─────────────────────────────────────────────────────────── */

function ActionBar({ step, onBack, onCancel, onNext, onPublish, saving, isEdit }) {
  return (
    <div className={styles.actionBar}>
      {step === 1 ? (
        <>
          <button type="button" className={styles.btnCancel} onClick={onCancel} disabled={saving}>
            Cancel
          </button>
          <button type="button" className={styles.btnPublish} onClick={onNext} disabled={saving}>
            Continue to Location
            <ArrowRight size={16} />
          </button>
        </>
      ) : (
        <>
          <button type="button" className={styles.btnCancel} onClick={onBack} disabled={saving}>
            <ArrowLeft size={15} />
            Back
          </button>
          <button type="button" className={styles.btnPublish} onClick={onPublish} disabled={saving}>
            {saving ? (
              <>
                <Bolt size={16} />
                {isEdit ? 'Saving…' : 'Publishing…'}
              </>
            ) : (
              <>
                {isEdit ? 'Save changes' : 'Publish charger'}
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </>
      )}
    </div>
  )
}

/* ─── Main page ──────────────────────────────────────────────────────────── */

export default function HostAddChargerPage({ chargerId = null, onShowToast }) {
  const router = useRouter()
  const isEdit = Boolean(chargerId)

  const [step, setStep] = useState(1)
  const [form, setForm] = useState(DEFAULT_FORM)
  const [quietDays, setQuietDays] = useState(DEFAULT_QUIET_DAYS)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(isEdit)

  const notify = useCallback(
    (message, type = 'success') => {
      if (typeof onShowToast === 'function') onShowToast(message, type)
    },
    [onShowToast]
  )

  /* ── Hydrate an existing charger when editing ── */
  useEffect(() => {
    if (!isEdit) return
    let isMounted = true

    async function loadCharger() {
      try {
        const res = await apiGet(`/chargers/${chargerId}`)
        const data = res?.data || res
        if (!data || !isMounted) return

        const slots = data.availabilitySlots || data.slots || []
        const firstSlot = slots[0] || {}
        const qhList = data.quietHours || []
        const firstQuiet = qhList[0] || {}

        const pricingModel = data.pricingModel === 'PER_HOUR' ? 'PER_HOUR' : 'PER_KWH'
        const baseRate =
          pricingModel === 'PER_HOUR'
            ? Number(data.pricePerHour) || BASE_RATE_LIMITS.PER_HOUR.min
            : Number(data.pricePerKwh) || BASE_RATE_LIMITS.PER_KWH.min

        const days = [
          ...new Set(slots.map((s) => Number(s.dayOfWeek ?? s.day)).filter(Boolean)),
        ].sort((a, b) => a - b)
        const qhDays = [
          ...new Set(qhList.map((q) => Number(q.dayOfWeek ?? q.day)).filter(Boolean)),
        ].sort((a, b) => a - b)

        setForm((prev) => ({
          ...prev,
          title: data.title || data.name || '',
          connectorType: normaliseConnector(data.connectorType),
          powerOutputKw: nearestPowerOption(data.powerOutputKw),
          pricingModel,
          baseRate,
          address: data.address || prev.address,
          lat: data.latitude ?? prev.lat,
          lng: data.longitude ?? prev.lng,
          gridArea: deriveGridArea(data.address),
          accessNotes:
            data.accessInstructions || data.accessNotes || prev.accessNotes,
          checkinPasscode: data.checkinPasscode || prev.checkinPasscode,
          status: data.status || prev.status,
          operatingStart: firstSlot.startTime || firstSlot.start || prev.operatingStart,
          operatingEnd: firstSlot.endTime || firstSlot.end || prev.operatingEnd,
          availableDays: days.length > 0 ? days : prev.availableDays,
          quietEnabled: qhList.length > 0,
          quietStart: firstQuiet.quietStart || prev.quietStart,
          quietEnd: firstQuiet.quietEnd || prev.quietEnd,
          quietReason: firstQuiet.reason || prev.quietReason,
        }))

        if (qhDays.length > 0) setQuietDays(qhDays)
      } catch (err) {
        console.warn('HostAddChargerPage: could not load charger for editing:', err)
        notify('Could not load this charger. Starting from the default setup.', 'error')
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadCharger()
    return () => {
      isMounted = false
    }
  }, [chargerId, isEdit, notify])

  /* ── Field handlers ── */
  const setField = useCallback((key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }, [])

  const toggleQuietDays = useCallback((next) => {
    setQuietDays(next)
    setErrors((prev) => {
      if (!prev.quietDays) return prev
      const rest = { ...prev }
      delete rest.quietDays
      return rest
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

  /* ── Payload ── */
  const buildPayload = useCallback(() => {
    const perHour = form.pricingModel === 'PER_HOUR'
    return {
      title: String(form.title || '').trim(),
      address: String(form.address || '').trim(),
      latitude: Number(form.lat),
      longitude: Number(form.lng),
      connectorType: form.connectorType,
      powerOutputKw: Number(form.powerOutputKw),
      pricingModel: form.pricingModel,
      pricePerKwh: perHour ? 0 : Number(form.baseRate),
      pricePerHour: perHour ? Number(form.baseRate) : 0,
      accessInstructions: String(form.accessNotes || '').trim(),
      checkinPasscode: form.checkinPasscode,
      status: form.status || 'AVAILABLE',
      slots: (form.availableDays || []).map((day) => ({
        dayOfWeek: day,
        startTime: form.operatingStart,
        endTime: form.operatingEnd,
      })),
      quietHours: form.quietEnabled
        ? quietDays.map((day) => ({
            dayOfWeek: day,
            quietStart: form.quietStart,
            quietEnd: form.quietEnd,
            reason: form.quietReason || 'Residential quiet hours',
          }))
        : [],
    }
  }, [form, quietDays])

  /* ── Step navigation ── */
  const handleNext = () => {
    const found = validateHardwareStep(form, quietDays)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    setSubmitError('')
    setStep(2)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleBack = () => {
    setErrors({})
    setSubmitError('')
    setStep(1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  /* ── Submit ── */
  const handlePublish = async () => {
    const found = {
      ...validateHardwareStep(form, quietDays),
      ...validateLocationStep(form),
    }
    setErrors(found)
    setSubmitError('')

    if (Object.keys(found).length > 0) {
      setSubmitError('Please fix the highlighted fields before publishing your charger.')
      return
    }

    setSaving(true)
    try {
      const payload = buildPayload()
      if (isEdit) {
        await apiPut(`/chargers/${chargerId}`, payload)
        notify('Charger updated successfully.')
      } else {
        await apiPost('/chargers', payload)
        notify(`Charger "${payload.title}" published successfully!`)
      }
      router.push('/host/chargers')
    } catch (err) {
      const message = err.message || 'Failed to publish charger. Please try again.'
      setSubmitError(message)
      notify(message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const goToChargers = () => router.push('/host/chargers')

  const headerBack = () => {
    if (step === 2) handleBack()
    else goToChargers()
  }

  if (loading) {
    return (
      <div className={styles.root}>
        <div className={styles.column}>
          <p className={styles.subtitle}>Loading charger…</p>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.root}>
      <div className={styles.column}>
        <SetupHeader step={step} onBack={headerBack} />
        <Stepper step={step} />
        <TitleBlock step={step} isEdit={isEdit} />

        {submitError && (
          <div className={styles.alertBanner} role="alert">
            <CircleAlert size={16} />
            <span>{submitError}</span>
          </div>
        )}

        {step === 1 ? (
          <HardwareStep
            form={form}
            quietDays={quietDays}
            errors={errors}
            onChange={setField}
            onToggleQuietDay={toggleQuietDays}
          />
        ) : (
          <LocationStep
            form={form}
            errors={errors}
            onChange={setField}
            onMapChange={handleMapChange}
          />
        )}

        <ActionBar
          step={step}
          onBack={handleBack}
          onCancel={goToChargers}
          onNext={handleNext}
          onPublish={handlePublish}
          saving={saving}
          isEdit={isEdit}
        />
      </div>
    </div>
  )
}
