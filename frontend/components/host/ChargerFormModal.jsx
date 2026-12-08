'use client'

import { useState } from 'react'
import { LocateFixed } from 'lucide-react'
import { createCharger, updateCharger } from '@/lib/api'
import { Pills, Sheet, Spinner, cx, field, inset, primaryButton, secondaryButton } from '@/components/common/ui'
import {
  ALL_DAYS,
  CONNECTORS,
  DEFAULT_FORM,
  POWER_PRESETS,
  QUIET_FIELDS,
  buildPayload,
  formFromCharger,
  getRateLimits,
  validateHardwareStep,
} from './charger-setup/setupRules'

// GB/T is `BHARAT_AC001` in the backend enum.
const MAIN_CONNECTORS = ['TYPE_2', 'CCS_2', 'BHARAT_AC001']

const BLANK = {
  ...DEFAULT_FORM,
  title: '',
  powerOutputKw: '',
  baseRate: '',
  quietEnabled: false,
  address: '',
  lat: '',
  lng: '',
  accessNotes: '',
}

const initialForm = (charger) =>
  charger
    ? {
        ...formFromCharger(charger),
        lat: charger.latitude ?? '',
        lng: charger.longitude ?? '',
        accessNotes: charger.accessInstructions || '',
      }
    : BLANK

/** True when the stored quiet hours cannot be shown as one window. */
const hasMixedWindows = (charger) =>
  new Set((charger?.quietHours || []).map((q) => `${q.quietStart}-${q.quietEnd}`)).size > 1

function validate(form) {
  const errors = validateHardwareStep(form, { checkSchedule: false })
  if (!form.address.trim()) errors.address = 'Street address is required.'
  const inRange = (value, limit) => String(value).trim() !== '' && Math.abs(Number(value)) <= limit
  if (!inRange(form.lat, 90)) errors.lat = 'Enter a latitude between -90 and 90.'
  if (!inRange(form.lng, 180)) errors.lng = 'Enter a longitude between -180 and 180.'
  if (form.quietEnabled) {
    if (!form.quietStart || !form.quietEnd) errors.quietRange = 'Set both a start and an end time.'
    else if (form.quietStart === form.quietEnd) errors.quietRange = 'Start and end times must differ.'
    if (!form.quietDays.length) errors.quietDays = 'Select at least one day.'
  }
  return errors
}

function Field({ label, error, children, className }) {
  return (
    <label className={cx('flex min-w-0 flex-col gap-1.5 text-[13px] font-semibold', className)}>
      {label}
      {children}
      {error && (
        <span role="alert" className="text-[12px] font-medium text-[#E53935]">
          {error}
        </span>
      )}
    </label>
  )
}

/** Add (`charger` is null) or edit a listing. */
export default function ChargerFormModal({ charger = null, onClose, onSaved }) {
  const editing = Boolean(charger)
  const [original] = useState(() => initialForm(charger))
  const [form, setForm] = useState(original)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)
  const [locating, setLocating] = useState(false)

  const set = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined, quietRange: undefined }))
  }
  const bind = (key) => ({ value: form[key], onChange: (event) => set(key, event.target.value) })

  const connectors = CONNECTORS.filter(
    (c) => MAIN_CONNECTORS.includes(c.value) || c.value === original.connectorType
  )
  const rate = getRateLimits(form.pricingModel, form.connectorType)

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setSubmitError('This browser cannot share a location.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        set('lat', coords.latitude.toFixed(6))
        set('lng', coords.longitude.toFixed(6))
        setLocating(false)
      },
      () => {
        setSubmitError('Location was not shared. Enter the coordinates by hand.')
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const toggleDay = (day) =>
    set(
      'quietDays',
      form.quietDays.includes(day)
        ? form.quietDays.filter((d) => d !== day)
        : [...form.quietDays, day].sort((a, b) => a - b)
    )

  const submit = async (event) => {
    event.preventDefault()
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length) {
      setSubmitError('Check the highlighted fields.')
      return
    }
    setSaving(true)
    setSubmitError('')
    // Opening hours are edited elsewhere, so `slots` is never sent from here.
    // Untouched quiet hours are left out so the stored windows survive.
    const quietChanged = QUIET_FIELDS.some((key) => String(form[key]) !== String(original[key]))
    const payload = buildPayload(form, { includeSlots: false, includeQuiet: !editing || quietChanged })
    delete payload.checkinPasscode
    // Status has its own switch. Sending it here could overwrite BUSY.
    if (editing) delete payload.status
    try {
      const saved = editing ? await updateCharger(charger.id, payload) : await createCharger(payload)
      onSaved(saved, editing)
    } catch (err) {
      setSubmitError(err.message || 'Could not save the charger.')
      setSaving(false)
    }
  }

  return (
    <Sheet title={editing ? 'Edit charger' : 'Add charger'} onClose={onClose} wide>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label="Charger name" error={errors.title}>
          <input className={field} type="text" maxLength={120} {...bind('title')} />
        </Field>

        <Field label="Address" error={errors.address}>
          <input className={field} type="text" autoComplete="street-address" {...bind('address')} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Latitude" error={errors.lat}>
            <input className={cx(field, 'cb-num')} type="number" step="any" {...bind('lat')} />
          </Field>
          <Field label="Longitude" error={errors.lng}>
            <input className={cx(field, 'cb-num')} type="number" step="any" {...bind('lng')} />
          </Field>
        </div>
        <button type="button" onClick={useMyLocation} disabled={locating} className={cx(secondaryButton, 'self-start')}>
          {locating ? <Spinner /> : <LocateFixed size={15} aria-hidden="true" />}
          Use my location
        </button>

        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold">Connector type</span>
          <Pills
            label="Connector type"
            options={connectors}
            value={form.connectorType}
            onChange={(value) => set('connectorType', value)}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Field label="Power output (kW)" error={errors.powerOutputKw}>
            <input className={cx(field, 'cb-num')} type="number" step="0.1" min="1" {...bind('powerOutputKw')} />
          </Field>
          <Pills
            label="Power presets"
            options={POWER_PRESETS.map((p) => ({ value: p.value, label: `${p.value} kW` }))}
            value={Number(form.powerOutputKw)}
            onChange={(value) => set('powerOutputKw', value)}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold">Pricing model</span>
          <Pills
            label="Pricing model"
            options={[
              { value: 'PER_KWH', label: 'Per kWh' },
              { value: 'PER_HOUR', label: 'Per hour' },
            ]}
            value={form.pricingModel}
            onChange={(value) => set('pricingModel', value)}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Field label={`Base rate (₹ ${rate.unit})`} error={errors.baseRate}>
            <input
              className={cx(field, 'cb-num')}
              type="number"
              step={rate.step}
              min={rate.min}
              max={rate.max}
              placeholder={`₹${rate.min} – ₹${rate.max}`}
              {...bind('baseRate')}
            />
          </Field>
          <p className="text-[12px] text-[#6B7280]">
            Govt. permitted range (MoP / TNERC): ₹{rate.min} – ₹{rate.max} {rate.unit}
          </p>
        </div>

        <fieldset className={cx(inset, 'm-0 flex min-w-0 flex-col gap-3 border-0')}>
          <label className="flex items-center justify-between gap-3 text-[14px] font-semibold">
            Quiet hours (no bookings)
            <input
              type="checkbox"
              className="size-5 accent-[#0F0F11]"
              checked={form.quietEnabled}
              onChange={(event) => set('quietEnabled', event.target.checked)}
            />
          </label>
          {form.quietEnabled && (
            <>
              {hasMixedWindows(charger) && (
                <p className="text-[12px] text-[#8A5A00]">
                  This charger has different windows on different days. Changing anything here replaces them all.
                </p>
              )}
              <div className="grid grid-cols-2 gap-3">
                <Field label="From">
                  <input className={cx(field, 'cb-num')} type="time" {...bind('quietStart')} />
                </Field>
                <Field label="To">
                  <input className={cx(field, 'cb-num')} type="time" {...bind('quietEnd')} />
                </Field>
              </div>
              {errors.quietRange && (
                <p role="alert" className="text-[12px] text-[#E53935]">
                  {errors.quietRange}
                </p>
              )}
              <div role="group" aria-label="Quiet days" className="flex flex-wrap gap-2">
                {ALL_DAYS.map((day) => {
                  const active = form.quietDays.includes(day.id)
                  return (
                    <button
                      key={day.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleDay(day.id)}
                      className={cx(
                        'min-h-9 min-w-12 rounded-full border border-solid px-3 text-[12px] font-semibold',
                        active ? 'border-[#0F0F11] bg-[#0F0F11] text-white' : 'border-[#E5E7EB] bg-white text-[#111111]'
                      )}
                    >
                      {day.short}
                    </button>
                  )
                })}
              </div>
              {errors.quietDays && (
                <p role="alert" className="text-[12px] text-[#E53935]">
                  {errors.quietDays}
                </p>
              )}
            </>
          )}
        </fieldset>

        <Field label="Access instructions (optional)">
          <textarea className={cx(field, 'resize-y py-2.5')} rows={3} {...bind('accessNotes')} />
        </Field>

        {submitError && (
          <p role="alert" className="text-[13px] text-[#E53935]">
            {submitError}
          </p>
        )}

        <button type="submit" disabled={saving} className={cx(primaryButton, 'w-full')}>
          {saving && <Spinner />}
          {editing ? 'Save changes' : 'Add charger'}
        </button>
      </form>
    </Sheet>
  )
}
