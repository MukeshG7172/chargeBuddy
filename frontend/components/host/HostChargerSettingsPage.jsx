'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  LocateFixed,
  Moon,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import { deleteCharger, getChargerById, updateCharger, updateChargerStatus } from '@/lib/api'
import useApi from '@/components/common/useApi'
import ErrorState from '@/components/common/ErrorState'
import {
  Badge,
  PageHeader,
  Pills,
  Sheet,
  Skeleton,
  Spinner,
  card,
  cx,
  dangerButton,
  field,
  inset,
  primaryButton,
  secondaryButton,
} from '@/components/common/ui'
import {
  ALL_DAYS,
  CONNECTORS,
  EVERY_DAY,
  POWER_PRESETS,
  buildPayload,
  formFromCharger,
  getRateLimits,
  validateHardwareStep,
} from '@/components/host/charger-setup/setupRules'
import { getDeviceLocation } from '@/components/driver/trip/geocode'

const TABS = [
  { value: 'details', label: 'Hardware & Location' },
  { value: 'pricing', label: 'Pricing & Tariffs' },
  { value: 'schedule', label: 'Schedule & Quiet Hours' },
  { value: 'danger', label: 'Status & Danger Zone' },
]

const STATUS_OPTIONS = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'OFFLINE', label: 'Offline' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
]

const STATUS_BADGE = {
  AVAILABLE: { tone: 'green', label: 'Live' },
  BUSY: { tone: 'green', label: 'Charging' },
  OFFLINE: { tone: 'slate', label: 'Offline' },
  MAINTENANCE: { tone: 'amber', label: 'Maintenance' },
}

const QUIET_REASONS = [
  'Residential quiet hours',
  'Apartment complex policy',
  'Gate locked overnight',
  'Host family sleeping hours',
]

function Field({ label, error, children, className }) {
  return (
    <label className={cx('flex min-w-0 flex-col gap-1.5 text-[13px] font-semibold text-[#111111]', className)}>
      <span>{label}</span>
      {children}
      {error && (
        <span role="alert" className="text-[12px] font-medium text-[#E53935]">
          {error}
        </span>
      )}
    </label>
  )
}

function validateForm(form) {
  const errors = validateHardwareStep(form, { checkSchedule: true })
  if (!String(form.address || '').trim()) {
    errors.address = 'Street address is required.'
  }
  const lat = Number(form.lat)
  const lng = Number(form.lng)
  if (!Number.isFinite(lat) || Math.abs(lat) > 90) {
    errors.lat = 'Enter a valid latitude between -90 and 90.'
  }
  if (!Number.isFinite(lng) || Math.abs(lng) > 180) {
    errors.lng = 'Enter a valid longitude between -180 and 180.'
  }
  if (!form.availableDays?.length) {
    errors.availableDays = 'Select at least one operating day.'
  }
  return errors
}

function toSettingsForm(charger) {
  const base = formFromCharger(charger)
  return {
    ...base,
    checkinPasscode: charger.checkinPasscode || base.checkinPasscode || '2026',
    secondaryHourlyRate: charger.pricePerHour != null ? String(charger.pricePerHour) : '0',
  }
}

export default function HostChargerSettingsPage({ chargerId, onShowToast }) {
  const router = useRouter()
  const fetcher = useCallback(() => getChargerById(chargerId), [chargerId])
  const { data: charger, setData: setCharger, error, loading, reload } = useApi(fetcher, {
    enabled: Boolean(chargerId),
  })

  const [tab, setTab] = useState('details')
  const [form, setForm] = useState(null)
  const [baseline, setBaseline] = useState(null)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [locating, setLocating] = useState(false)
  const [statusPending, setStatusPending] = useState(false)
  const [confirmStatus, setConfirmStatus] = useState(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteText, setDeleteText] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const openDeleteModal = () => {
    setDeleteText('')
    setDeleteError('')
    setDeleteOpen(true)
  }

  useEffect(() => {
    if (!charger) return
    const next = toSettingsForm(charger)
    setForm(next)
    setBaseline(next)
    setErrors({})
  }, [charger])

  const isDirty = useMemo(
    () => Boolean(form && baseline && JSON.stringify(form) !== JSON.stringify(baseline)),
    [form, baseline]
  )

  const setField = (key, value) => {
    setForm((current) => (current ? { ...current, [key]: value } : current))
    setErrors((current) => ({ ...current, [key]: undefined, quietRange: undefined, operatingRange: undefined }))
  }

  const toggleDay = (fieldKey, dayId) => {
    setForm((current) => {
      if (!current) return current
      const existing = current[fieldKey] || []
      const next = existing.includes(dayId)
        ? existing.filter((d) => d !== dayId)
        : [...existing, dayId].sort((a, b) => a - b)
      return { ...current, [fieldKey]: next }
    })
    setErrors((current) => ({ ...current, [fieldKey]: undefined }))
  }

  const handleUseLocation = async () => {
    setLocating(true)
    try {
      const fix = await getDeviceLocation()
      setForm((current) =>
        current
          ? {
              ...current,
              lat: Number(fix.lat.toFixed(6)),
              lng: Number(fix.lng.toFixed(6)),
            }
          : current
      )
      setErrors((current) => ({ ...current, lat: undefined, lng: undefined }))
      onShowToast?.('Coordinates updated from device GPS.', 'success')
    } catch (err) {
      onShowToast?.(err?.message || 'Could not detect device location.', 'error')
    } finally {
      setLocating(false)
    }
  }

  const handleDiscard = () => {
    if (!baseline) return
    setForm(baseline)
    setErrors({})
    onShowToast?.('Changes discarded.', 'info')
  }

  const handleSave = async (event) => {
    event?.preventDefault()
    if (!form) return
    const found = validateForm(form)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      if (found.title || found.address || found.lat || found.lng || found.connectorType || found.powerOutputKw) {
        setTab('details')
      } else if (found.baseRate) {
        setTab('pricing')
      } else {
        setTab('schedule')
      }
      onShowToast?.('Check the highlighted fields before saving.', 'error')
      return
    }

    setSaving(true)
    try {
      const payload = buildPayload(form, { includeSlots: true, includeQuiet: true })
      if (form.pricingModel === 'PER_KWH' && Number(form.secondaryHourlyRate) >= 0) {
        payload.pricePerHour = Number(form.secondaryHourlyRate) || 0
      }
      // Status is controlled via updateChargerStatus so BUSY sessions are not overwritten.
      delete payload.status
      const updated = await updateCharger(chargerId, payload)
      const nextCharger = updated?.id ? updated : { ...charger, ...payload }
      setCharger(nextCharger)
      const synced = toSettingsForm(nextCharger)
      setForm(synced)
      setBaseline(synced)
      onShowToast?.(`${synced.title || 'Charger'} settings saved.`, 'success')
    } catch (err) {
      onShowToast?.(err?.message || 'Could not save charger settings.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const applyStatus = async (nextStatus) => {
    setConfirmStatus(null)
    setStatusPending(true)
    try {
      const updated = await updateChargerStatus(chargerId, nextStatus)
      const resolvedStatus = updated?.status || nextStatus
      setCharger((current) => (current ? { ...current, status: resolvedStatus } : current))
      setForm((current) => (current ? { ...current, status: resolvedStatus } : current))
      setBaseline((current) => (current ? { ...current, status: resolvedStatus } : current))
      onShowToast?.(`${form?.title || 'Charger'} is now ${resolvedStatus}.`, 'success')
    } catch (err) {
      onShowToast?.(err?.message || 'Could not update charger status.', 'error')
    } finally {
      setStatusPending(false)
    }
  }

  const handleStatusClick = (nextStatus) => {
    if (!charger || nextStatus === (form?.status || charger.status)) return
    if (nextStatus === 'AVAILABLE') applyStatus(nextStatus)
    else setConfirmStatus(nextStatus)
  }

  const handleDelete = async () => {
    if (!form || deleteText !== form.title) return
    setDeleting(true)
    setDeleteError('')
    try {
      await deleteCharger(chargerId)
      onShowToast?.(`Charger "${form.title}" deleted.`, 'success')
      router.push('/host/chargers')
    } catch (err) {
      const msg = err?.message || 'Could not delete charger.'
      setDeleteError(msg)
      onShowToast?.(msg, 'error')
      setDeleting(false)
    }
  }

  if (!charger && loading) {
    return (
      <>
        <PageHeader title="Charger settings" description="Loading station configuration…" />
        <Skeleton rows={3} className="h-44" />
      </>
    )
  }

  if (error) {
    return (
      <>
        <Link
          href="/host/chargers"
          className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#111111] no-underline hover:text-[#006E2A]"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to chargers
        </Link>
        <ErrorState title="Could not load charger settings" error={error} onRetry={reload} retrying={loading} />
      </>
    )
  }

  if (!charger || !form) return null

  const badge = STATUS_BADGE[charger.status] || { tone: 'slate', label: charger.status || 'Unknown' }
  const rate = getRateLimits(form.pricingModel, form.connectorType)

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/host/chargers"
          className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#111111] no-underline hover:text-[#006E2A]"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to chargers
        </Link>
        <div className="flex flex-wrap gap-2">
          <Link href={`/host/chargers/${chargerId}/setup`} className={secondaryButton}>
            Setup wizard
          </Link>
          <Link href={`/host/chargers/${chargerId}/availability`} className={secondaryButton}>
            <CalendarClock size={15} aria-hidden="true" />
            Availability
          </Link>
        </div>
      </div>

      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span>{form.title || 'Station Settings'}</span>
            <Badge tone={badge.tone}>
              {badge.tone === 'green' && <span className="size-1.5 rounded-full bg-[#00C853]" />}
              {badge.label}
            </Badge>
          </span>
        }
        description={form.address || 'Edit hardware specifications, tariffs, schedule, and quiet hours.'}
      >
        <button type="button" disabled={!isDirty || saving} onClick={handleDiscard} className={secondaryButton}>
          <RotateCcw size={15} aria-hidden="true" />
          Discard
        </button>
        <button type="button" disabled={!isDirty || saving} onClick={handleSave} className={primaryButton}>
          {saving && <Spinner />}
          Save changes
        </button>
        <button type="button" disabled={saving || deleting} onClick={openDeleteModal} className={dangerButton}>
          <Trash2 size={15} aria-hidden="true" />
          Delete charger
        </button>
      </PageHeader>

      <Pills label="Settings sections" options={TABS} value={tab} onChange={setTab} />

      <form onSubmit={handleSave} noValidate className="flex flex-col gap-6">
        {tab === 'details' && (
          <section className={cx(card, 'flex flex-col gap-5 p-5 sm:p-6')}>
            <div>
              <h2 className="text-[18px] font-bold">Hardware & Location</h2>
              <p className="mt-1 text-[13px] text-[#6B7280]">
                Keep connector specifications and GPS coordinates accurate so drivers find your charger reliably.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label="Charger display name" error={errors.title}>
                <input
                  type="text"
                  maxLength={120}
                  className={field}
                  value={form.title}
                  onChange={(e) => setField('title', e.target.value)}
                  placeholder="e.g. Anna Nagar Home Wallbox #1"
                />
              </Field>
              <Field label="Street address" error={errors.address}>
                <input
                  type="text"
                  className={field}
                  value={form.address}
                  onChange={(e) => setField('address', e.target.value)}
                  placeholder="Door no., street, locality, city"
                />
              </Field>
            </div>

            <div className={cx(inset, 'flex flex-col gap-3')}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-[#111111]">Geo-coordinates</span>
                <button
                  type="button"
                  onClick={handleUseLocation}
                  disabled={locating}
                  className={cx(secondaryButton, 'min-h-9 px-3.5 text-[13px]')}
                >
                  {locating ? <Spinner /> : <LocateFixed size={14} aria-hidden="true" />}
                  {locating ? 'Locating…' : 'Use my location'}
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Latitude" error={errors.lat}>
                  <input
                    type="number"
                    step="any"
                    className={cx(field, 'cb-num')}
                    value={form.lat}
                    onChange={(e) => setField('lat', e.target.value)}
                  />
                </Field>
                <Field label="Longitude" error={errors.lng}>
                  <input
                    type="number"
                    step="any"
                    className={cx(field, 'cb-num')}
                    value={form.lng}
                    onChange={(e) => setField('lng', e.target.value)}
                  />
                </Field>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-semibold text-[#111111]">Connector type</span>
              <Pills
                label="Connector type"
                options={CONNECTORS.map((c) => ({ value: c.value, label: c.label }))}
                value={form.connectorType}
                onChange={(val) => setField('connectorType', val)}
              />
              {errors.connectorType && (
                <p role="alert" className="text-[12px] font-medium text-[#E53935]">
                  {errors.connectorType}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Field label="Power output (kW)" error={errors.powerOutputKw}>
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  max="350"
                  className={cx(field, 'cb-num max-w-[240px]')}
                  value={form.powerOutputKw}
                  onChange={(e) => setField('powerOutputKw', e.target.value)}
                />
              </Field>
              <Pills
                label="Power presets"
                options={POWER_PRESETS.map((p) => ({ value: p.value, label: `${p.value} kW` }))}
                value={Number(form.powerOutputKw)}
                onChange={(val) => setField('powerOutputKw', val)}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-[200px_1fr]">
              <Field label="Wallbox passcode">
                <input
                  type="text"
                  maxLength={8}
                  className={cx(field, 'cb-num')}
                  value={form.checkinPasscode}
                  onChange={(e) => setField('checkinPasscode', e.target.value)}
                  placeholder="2026"
                />
              </Field>
              <Field label="Access & ingress instructions">
                <textarea
                  rows={3}
                  className={cx(field, 'resize-y py-2.5')}
                  value={form.accessNotes}
                  onChange={(e) => setField('accessNotes', e.target.value)}
                  placeholder="Gate code, bell instructions, parking spot notes…"
                />
              </Field>
            </div>
          </section>
        )}

        {tab === 'pricing' && (
          <section className={cx(card, 'flex flex-col gap-5 p-5 sm:p-6')}>
            <div>
              <h2 className="text-[18px] font-bold">Pricing & Tariffs</h2>
              <p className="mt-1 text-[13px] text-[#6B7280]">
                Configure how drivers are billed. Existing confirmed bookings keep the tariff active when booked.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-semibold text-[#111111]">Primary billing model</span>
              <Pills
                label="Primary billing model"
                options={[
                  { value: 'PER_KWH', label: 'Per kWh (Energy Consumed)' },
                  { value: 'PER_HOUR', label: 'Per Hour (Duration Based)' },
                ]}
                value={form.pricingModel}
                onChange={(val) => setField('pricingModel', val)}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Field label={`Primary base rate (₹ ${rate.unit})`} error={errors.baseRate}>
                  <input
                    type="number"
                    step={rate.step}
                    min={rate.min}
                    max={rate.max}
                    className={cx(field, 'cb-num')}
                    value={form.baseRate}
                    onChange={(e) => setField('baseRate', e.target.value)}
                  />
                </Field>
                <p className="text-[12px] text-[#6B7280]">
                  Govt. permitted range (MoP / TNERC): ₹{rate.min} – ₹{rate.max} {rate.unit}
                </p>
              </div>
              {form.pricingModel === 'PER_KWH' && (
                <Field label="Optional idle/hourly parking rate (₹ / hour)">
                  <input
                    type="number"
                    step="1"
                    min="0"
                    max="500"
                    className={cx(field, 'cb-num')}
                    value={form.secondaryHourlyRate}
                    onChange={(e) => setField('secondaryHourlyRate', e.target.value)}
                  />
                </Field>
              )}
            </div>
          </section>
        )}

        {tab === 'schedule' && (
          <section className={cx(card, 'flex flex-col gap-6 p-5 sm:p-6')}>
            <div>
              <h2 className="text-[18px] font-bold">Schedule & Quiet Hours</h2>
              <p className="mt-1 text-[13px] text-[#6B7280]">
                Choose bookable days and hours, and optionally block overnight quiet windows.
              </p>
            </div>

            <div className={cx(inset, 'flex flex-col gap-4')}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[14px] font-bold text-[#111111]">Operating days</span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setField('availableDays', EVERY_DAY)}
                    className={cx(secondaryButton, 'min-h-8 px-3 text-[12px]')}
                  >
                    All days
                  </button>
                  <button
                    type="button"
                    onClick={() => setField('availableDays', [1, 2, 3, 4, 5])}
                    className={cx(secondaryButton, 'min-h-8 px-3 text-[12px]')}
                  >
                    Weekdays
                  </button>
                  <button
                    type="button"
                    onClick={() => setField('availableDays', [6, 7])}
                    className={cx(secondaryButton, 'min-h-8 px-3 text-[12px]')}
                  >
                    Weekends
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                {ALL_DAYS.map((day) => {
                  const active = form.availableDays?.includes(day.id)
                  return (
                    <button
                      key={day.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleDay('availableDays', day.id)}
                      className={cx(
                        'flex flex-col items-center rounded-xl border border-solid py-2.5 text-[13px] font-semibold transition-colors',
                        active
                          ? 'border-[#0F0F11] bg-[#0F0F11] text-white'
                          : 'border-[#E5E7EB] bg-white text-[#6B7280]'
                      )}
                    >
                      <span>{day.short}</span>
                      <span className="mt-0.5 text-[11px] font-normal opacity-80">{active ? 'Open' : 'Off'}</span>
                    </button>
                  )
                })}
              </div>
              {errors.availableDays && (
                <p role="alert" className="text-[12px] font-medium text-[#E53935]">
                  {errors.availableDays}
                </p>
              )}

              <div className="flex flex-wrap items-end gap-3">
                <Field label="Open from" className="w-36">
                  <input
                    type="time"
                    className={cx(field, 'cb-num')}
                    value={form.operatingStart}
                    onChange={(e) => setField('operatingStart', e.target.value)}
                  />
                </Field>
                <Field label="Open until" className="w-36">
                  <input
                    type="time"
                    className={cx(field, 'cb-num')}
                    value={form.operatingEnd}
                    onChange={(e) => setField('operatingEnd', e.target.value)}
                  />
                </Field>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setForm((current) => ({ ...current, operatingStart: '00:00', operatingEnd: '23:59' }))
                    }
                    className={cx(secondaryButton, 'min-h-11 px-3.5 text-[12px]')}
                  >
                    24h
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((current) => ({ ...current, operatingStart: '06:00', operatingEnd: '22:00' }))
                    }
                    className={cx(secondaryButton, 'min-h-11 px-3.5 text-[12px]')}
                  >
                    06:00–22:00
                  </button>
                </div>
              </div>
              {errors.operatingRange && (
                <p role="alert" className="text-[12px] font-medium text-[#E53935]">
                  {errors.operatingRange}
                </p>
              )}
            </div>

            <fieldset className={cx(inset, 'm-0 flex min-w-0 flex-col gap-4 border-0')}>
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-[14px] font-bold text-[#111111]">
                  <Moon size={16} aria-hidden="true" />
                  Residential quiet hours (no bookings)
                </span>
                <input
                  type="checkbox"
                  className="size-5 accent-[#0F0F11]"
                  checked={form.quietEnabled}
                  onChange={(e) => setField('quietEnabled', e.target.checked)}
                />
              </label>

              {form.quietEnabled && (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field label="Quiet from">
                      <input
                        type="time"
                        className={cx(field, 'cb-num')}
                        value={form.quietStart}
                        onChange={(e) => setField('quietStart', e.target.value)}
                      />
                    </Field>
                    <Field label="Quiet until">
                      <input
                        type="time"
                        className={cx(field, 'cb-num')}
                        value={form.quietEnd}
                        onChange={(e) => setField('quietEnd', e.target.value)}
                      />
                    </Field>
                  </div>
                  {errors.quietRange && (
                    <p role="alert" className="text-[12px] font-medium text-[#E53935]">
                      {errors.quietRange}
                    </p>
                  )}

                  <div className="flex flex-col gap-2">
                    <span className="text-[13px] font-semibold text-[#111111]">Quiet nights</span>
                    <div role="group" aria-label="Quiet days" className="flex flex-wrap gap-2">
                      {ALL_DAYS.map((day) => {
                        const active = form.quietDays?.includes(day.id)
                        return (
                          <button
                            key={day.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleDay('quietDays', day.id)}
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
                      <p role="alert" className="text-[12px] font-medium text-[#E53935]">
                        {errors.quietDays}
                      </p>
                    )}
                  </div>

                  <Field label="Reason shown to drivers">
                    <input
                      type="text"
                      className={field}
                      value={form.quietReason}
                      onChange={(e) => setField('quietReason', e.target.value)}
                      placeholder="e.g. Residential quiet hours"
                    />
                  </Field>
                  <div className="flex flex-wrap gap-2">
                    {QUIET_REASONS.map((reason) => (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => setField('quietReason', reason)}
                        className={cx(secondaryButton, 'min-h-8 px-3 text-[12px]')}
                      >
                        {reason}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </fieldset>
          </section>
        )}

        {tab === 'danger' && (
          <div className="flex flex-col gap-5">
            <section className={cx(card, 'flex flex-col gap-4 p-5 sm:p-6')}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[18px] font-bold">Live Station Availability</h2>
                  <p className="mt-1 text-[13px] text-[#6B7280]">
                    Setting a charger Offline or Maintenance hides it from new driver discovery while keeping existing bookings.
                  </p>
                </div>
                {statusPending && <Spinner />}
              </div>
              <Pills
                label="Station availability"
                options={STATUS_OPTIONS}
                value={charger.status}
                disabled={statusPending}
                onChange={handleStatusClick}
              />
            </section>

            <section className="flex flex-col gap-4 rounded-2xl border border-solid border-[#E53935]/30 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="flex items-center gap-2 text-[18px] font-bold text-[#C62828]">
                    <AlertTriangle size={18} aria-hidden="true" />
                    Danger zone
                  </h2>
                  <p className="mt-1 text-[13px] text-[#6B7280]">
                    Permanently delete this charger listing, its operating slots, and quiet-hours policies.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openDeleteModal}
                  className={dangerButton}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  Delete charger
                </button>
              </div>
            </section>
          </div>
        )}
      </form>

      {confirmStatus && (
        <Sheet title={`Set station to ${confirmStatus.toLowerCase()}?`} onClose={() => setConfirmStatus(null)}>
          <p className="text-[14px] text-[#6B7280]">
            {form.title} will be hidden from nearby drivers until set back to Available. Existing bookings remain active.
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            <button type="button" onClick={() => applyStatus(confirmStatus)} className={cx(primaryButton, 'w-full')}>
              Confirm
            </button>
            <button type="button" onClick={() => setConfirmStatus(null)} className={cx(secondaryButton, 'w-full')}>
              Keep current status
            </button>
          </div>
        </Sheet>
      )}

      {deleteOpen && (
        <Sheet title={`Delete "${form.title}"?`} onClose={() => setDeleteOpen(false)}>
          <div className="flex flex-col gap-4">
            <p className="text-[14px] text-[#6B7280]">
              This action cannot be undone. Type <strong className="text-[#111111]">{form.title}</strong> to confirm deletion.
            </p>
            <input
              type="text"
              className={field}
              value={deleteText}
              onChange={(e) => setDeleteText(e.target.value)}
              placeholder={form.title}
            />
            {deleteError && (
              <p role="alert" className="rounded-xl border border-solid border-[#E53935]/30 bg-[#E53935]/8 px-3.5 py-2.5 text-[13px] text-[#C62828]">
                {deleteError}
              </p>
            )}
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                disabled={deleteText !== form.title || deleting}
                onClick={handleDelete}
                className={cx(dangerButton, 'w-full')}
              >
                {deleting && <Spinner />}
                Permanently delete
              </button>
              <button type="button" onClick={() => setDeleteOpen(false)} className={cx(secondaryButton, 'w-full')}>
                Cancel
              </button>
            </div>
          </div>
        </Sheet>
      )}
    </>
  )
}
