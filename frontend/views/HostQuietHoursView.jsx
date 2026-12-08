'use client'

/**
 * Quiet hours editor (`/host/chargers/setup`).
 * Hosts select one of their chargers and edit only its quiet hours.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Check, Moon, PlugZap, X } from 'lucide-react'
import '@/app/driver-tailwind.css'
import { useAuth } from '@/context/AuthContext'
import { updateChargerAvailability } from '@/lib/api'
import { HostFooter, HostHeader } from '@/components/host/dashboard/HostChrome'
import useHostDashboard from '@/components/host/dashboard/useHostDashboard'
import { formatTime, groupBookings, isCheckable } from '@/components/host/dashboard/dashboardData'
import QuietHoursCard, { CardHeader, card, control, label } from '@/components/host/charger-setup/QuietHoursCard'
import {
  buildQuietHoursPayload,
  quietFormFromCharger,
  validateQuietHours,
} from '@/components/host/charger-setup/setupRules'

export default function HostQuietHoursView({
  activeChargerId,
  onChangeCharger,
  kycStatus,
  toast,
  onShowToast,
  onDismissToast,
}) {
  const router = useRouter()
  const { user, logout } = useAuth()
  const { chargers, bookings, loading, errors: loadErrors, refresh } = useHostDashboard()

  const selectedCharger = chargers.find((c) => c.id === activeChargerId) || chargers[0] || null
  const [form, setForm] = useState(() => quietFormFromCharger(null))
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)
  const submitting = useRef(false)

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(onDismissToast, 5000)
    return () => clearTimeout(timer)
  }, [toast, onDismissToast])

  useEffect(() => {
    setForm(quietFormFromCharger(selectedCharger))
    setErrors({})
    setSubmitError('')
  }, [selectedCharger])

  const setField = useCallback((key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => {
      const next = { ...prev }
      delete next[key]
      delete next.quietRange
      return next
    })
  }, [])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!selectedCharger) return

    const found = validateQuietHours(form)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setSubmitError('Please fix the highlighted quiet-hour fields.')
      return
    }

    if (submitting.current) return
    submitting.current = true
    setSaving(true)
    setSubmitError('')
    try {
      const existingSlots = (selectedCharger.availabilitySlots || []).map((s) => ({
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime,
        endTime: s.endTime,
      }))
      await updateChargerAvailability(selectedCharger.id, {
        slots: existingSlots,
        quietHours: buildQuietHoursPayload(form),
      })
      await refresh()
      onShowToast?.(`Quiet hours updated for "${selectedCharger.title}".`, 'success')
    } catch (err) {
      const message = err.message || 'Failed to save quiet hours. Please try again.'
      setSubmitError(message)
      onShowToast?.(message, 'error')
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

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
        charger={selectedCharger}
        onSelectCharger={onChangeCharger}
        alerts={alerts}
        activeHref="/host/chargers/setup"
      />

      <main className="mx-auto box-border flex w-full max-w-[896px] flex-col px-4 pt-8 pb-10">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => router.push('/host')}
            aria-label="Go back"
            className="flex size-10 items-center justify-center rounded-full bg-white text-[#141D23] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
          <span className="flex h-6 items-center gap-2 rounded-full bg-[#E6EFF8] px-3.5 text-[12px] font-medium text-[#141D23]">
            <Moon size={13} aria-hidden="true" />
            Quiet Hours
          </span>
        </div>

        <h1 className="mt-8 text-[24px] leading-tight font-bold tracking-[-0.3px]">
          Quiet Hours Schedule
        </h1>
        <p className="mt-2 max-w-[620px] text-[14px] text-[#47464A]">
          Choose one of your chargers to enable or adjust its residential quiet-hour blackout windows.
        </p>

        {submitError && (
          <p role="alert" className="mt-5 rounded-[12px] bg-[#FFDAD6] px-4 py-3 text-[13px] text-[#BA1A1A]">
            {submitError}
          </p>
        )}

        {loading && chargers.length === 0 ? (
          <p className="mt-6 text-[14px] text-[#47464A]">Loading your chargers…</p>
        ) : loadErrors.chargers && chargers.length === 0 ? (
          <div role="alert" className={`${card} mt-6`}>
            <p className="text-[14px]">Could not load your chargers: {loadErrors.chargers}</p>
            <button
              type="button"
              onClick={refresh}
              className="mt-4 h-9 rounded-full bg-black px-5 text-[14px] text-white"
            >
              Retry
            </button>
          </div>
        ) : chargers.length === 0 ? (
          <section className={`${card} mt-8 text-center`}>
            <p className="text-[14px] text-[#47464A]">You have no chargers listed yet.</p>
            <Link
              href="/host/chargers/new"
              className="mt-4 inline-flex h-9 items-center rounded-full bg-black px-5 text-[14px] text-white no-underline"
            >
              + Add charger
            </Link>
          </section>
        ) : (
          <form noValidate onSubmit={handleSubmit} className="mt-8 flex flex-col gap-6">
            <section className={card}>
              <CardHeader
                Icon={PlugZap}
                title="Select Charger"
                subtitle="Quiet hours are saved individually for each charger you host"
              />
              <label htmlFor="quiet-charger-select" className={label}>
                Charger
              </label>
              <select
                id="quiet-charger-select"
                value={selectedCharger?.id || ''}
                onChange={(e) => onChangeCharger?.(e.target.value)}
                className={`${control} mt-2 h-10 border-transparent`}
              >
                {chargers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.powerOutputKw} kW · {c.status})
                  </option>
                ))}
              </select>
              {selectedCharger?.address && (
                <p className="mt-2 text-[12px] text-[#47464A]">{selectedCharger.address}</p>
              )}
            </section>

            <QuietHoursCard form={form} errors={errors} onChange={setField} showOperatingWindow={false} />

            <div className="mt-3 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => router.push('/host')}
                disabled={saving}
                className="h-[52px] rounded-[12px] bg-[#E6EFF8] px-6 text-[14px] font-semibold text-[#141D23] disabled:opacity-50"
              >
                Back to Dashboard
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex h-[52px] items-center justify-center gap-2 rounded-[12px] bg-[#5CFD80] px-8 text-[14px] font-semibold text-[#00732C] shadow-[0_4px_6px_rgba(0,0,0,0.1)] disabled:opacity-60"
              >
                <Check size={16} aria-hidden="true" />
                {saving ? 'Saving…' : 'Save Quiet Hours'}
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
