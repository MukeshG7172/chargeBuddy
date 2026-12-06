'use client'

import { useEffect, useMemo, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, Zap } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { apiGet, apiPost, apiPut } from '@/lib/api'
import useCharger from '@/components/driver/useCharger'
import DriverHeader from '@/components/driver/DriverHeader'
import DriverFooter from '@/components/driver/DriverFooter'
import {
  ChargerSummary,
  HostNotes,
  SlotWarnings,
  SmartSuggestion,
  SocCalculator,
  formatRupees,
} from '@/components/driver/booking/BookingPanels'
import {
  addDays,
  chargeNeed,
  daySlots,
  estimateCost,
  formatDay,
  formatRange,
  slotIssues,
  toDateKey,
  toLocalDateTime,
} from '@/components/driver/booking/slotRules'
import '@/app/driver-tailwind.css'

const RESCHEDULABLE = ['PENDING', 'CONFIRMED', 'RESCHEDULED']
const SUGGESTION_DAYS = 7

function StatusScreen({ busy, title, message, children }) {
  return (
    <div role={busy ? 'status' : 'alert'} className="mx-auto flex max-w-[560px] flex-col items-center gap-3 rounded-[12px] bg-[#ECF5FE] px-5 py-12 text-center">
      {busy && <Loader2 size={28} className="cb-spin text-[#006E2A]" aria-hidden="true" />}
      <h1 className="text-[18px] font-semibold">{title}</h1>
      {message && <p className="text-[13px] text-[#47464A]">{message}</p>}
      {children}
    </div>
  )
}

const buttonClass = 'rounded-[8px] bg-[#0F0F11] px-4 py-2.5 text-[13px] font-semibold text-white'

/**
 * Reserve or reschedule a charging slot.
 * /driver/book?chargerId=…        → POST /bookings
 * /driver/reschedule?bookingId=…  → PUT  /bookings/{id}/reschedule
 */
export default function BookingModal() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const { user, logout } = useAuth()

  const bookingId = params.get('bookingId') || ''
  const isReschedule = Boolean(bookingId) || pathname.endsWith('/reschedule')

  // The driver's own bookings: conflict checks, and the booking being moved.
  const [mine, setMine] = useState({ list: [], loading: true, error: '' })
  const [mineAttempt, setMineAttempt] = useState(0)
  const [nearby, setNearby] = useState([])

  useEffect(() => {
    let live = true
    setMine((m) => ({ ...m, loading: true, error: '' }))
    apiGet('/bookings/my-bookings')
      .then((res) => {
        if (!Array.isArray(res?.data)) throw new Error('Unexpected response from the booking service.')
        if (live) setMine({ list: res.data, loading: false, error: '' })
      })
      .catch((err) => live && setMine({ list: [], loading: false, error: err.message }))
    return () => {
      live = false
    }
  }, [mineAttempt])

  useEffect(() => {
    let live = true
    apiGet('/chargers/nearby?lat=13.085&lng=80.2101&radiusKm=25')
      .then((res) => live && Array.isArray(res?.data) && setNearby(res.data))
      // Only feeds the switcher and distance; the page works without it.
      .catch(() => {})
    return () => {
      live = false
    }
  }, [])

  const booking = mine.list.find((b) => b.id === bookingId) ?? null
  const movable = booking && RESCHEDULABLE.includes(booking.status)
  const chargerId = isReschedule
    ? movable ? booking.chargerId : ''
    : params.get('chargerId') || params.get('id') || ''
  const { charger, error: chargerError, retry: retryCharger } = useCharger(chargerId)

  const [soc, setSoc] = useState({ batteryKwh: '40', currentSoc: 20, targetSoc: 80 })
  const [pickedDate, setPickedDate] = useState('')
  const [pickedTime, setPickedTime] = useState('')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [vehicleNote, setVehicleNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [done, setDone] = useState(null)
  const [taken, setTaken] = useState([])
  const [now, setNow] = useState(() => new Date())

  // Keep "past" slots honest while the page stays open.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    setPickedTime('')
    setSubmitError('')
  }, [chargerId, bookingId])

  const need = chargeNeed({ ...soc, powerKw: charger?.powerOutputKw })

  // Slots for the shown day. With no date picked, use the first day that has a clean one.
  const plan = useMemo(() => {
    if (!charger || need.error) return { dateKey: pickedDate || toDateKey(now), slots: [], suggested: null }
    const context = {
      charger,
      minutes: need.minutes,
      bookings: mine.list,
      taken,
      excludeId: booking?.id,
      now,
    }
    const keys = pickedDate
      ? [pickedDate]
      : Array.from({ length: SUGGESTION_DAYS }, (_, i) => toDateKey(addDays(now, i)))
    let first = null
    for (const dateKey of keys) {
      const slots = daySlots({ ...context, dateKey })
      const suggested = slots.find((s) => s.issues.length === 0) ?? null
      first ??= { dateKey, slots, suggested }
      if (suggested) return { dateKey, slots, suggested }
    }
    return first
  }, [charger, need.error, need.minutes, mine.list, taken, booking?.id, pickedDate, now])

  // A time the driver picked stays selected even if it now conflicts, so the warning shows.
  const selected = useMemo(() => {
    if (!charger || need.error) return null
    if (!pickedTime) return plan.suggested
    const start = new Date(`${plan.dateKey}T${pickedTime}:00`)
    const end = new Date(start.getTime() + need.minutes * 60000)
    const issues = slotIssues({ charger, start, end, bookings: mine.list, taken, excludeId: booking?.id, now })
    return { time: pickedTime, start, end, issues }
  }, [charger, need.error, need.minutes, pickedTime, plan, mine.list, taken, booking?.id, now])

  const unbookable = ['OFFLINE', 'MAINTENANCE'].includes(charger?.status)
  const total = charger && !need.error ? estimateCost(charger, need.minutes) : null
  const blocked =
    !selected || selected.issues.some((i) => i.blocking) || (unbookable && !isReschedule)
  const locked = submitting || done != null

  async function handleSubmit() {
    if (blocked || locked) return
    setSubmitting(true)
    setSubmitError('')
    const startTime = toLocalDateTime(selected.start)
    const endTime = toLocalDateTime(selected.end)
    try {
      let created
      if (charger.isMock && !isReschedule) {
        created = {
          id: `MOCK-${charger.id}-${Date.now()}`,
          chargerId: charger.id,
          chargerTitle: charger.title,
          startTime,
          endTime,
          status: 'CONFIRMED',
          checkinOtp: '4040',
          estimatedCost: total,
          isMock: true,
        }
      } else {
        const res = isReschedule
          ? await apiPut(`/bookings/${encodeURIComponent(booking.id)}/reschedule`, {
              newStartTime: startTime,
              newEndTime: endTime,
            })
          : await apiPost('/bookings', { chargerId: charger.id, startTime, endTime })
        if (!res?.data?.id) throw new Error(res?.message || 'The booking service returned no booking.')
        created = res.data
      }
      setDone(created)
      try {
        localStorage.setItem('chargebuddy_latest_booking', JSON.stringify(created))
      } catch {
        // Storage can be blocked; the ticket page also loads by ID.
      }
      if (!created.isMock) {
        setTimeout(() => router.push(`/booking?id=${encodeURIComponent(created.id)}`), 1600)
      }
    } catch (err) {
      setSubmitError(err.message || 'Could not reserve this slot.')
      // Someone else holds it: remember, so the suggestion moves on.
      if (/overlap|conflict/i.test(err.message) && !/quiet/i.test(err.message)) {
        setTaken((t) => [...t, { chargerId: charger.id, start: selected.start, end: selected.end }])
        setPickedTime((current) => current || selected.time)
        setPickedDate(plan.dateKey)
        setPickerOpen(true)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const switcherOptions = charger && !nearby.some((c) => c.id === charger.id) ? [charger, ...nearby] : nearby
  const distanceKm = charger?.distanceKm ?? nearby.find((c) => c.id === charger?.id)?.distanceKm

  function renderStatus() {
    const back = (
      <button type="button" className={buttonClass} onClick={() => router.push('/driver')}>
        Back to Live Map
      </button>
    )
    if (isReschedule) {
      if (mine.loading) return <StatusScreen busy title="Loading your bookings…" />
      if (mine.error) {
        return (
          <StatusScreen title="Could not load your bookings" message={mine.error}>
            <button type="button" className={buttonClass} onClick={() => setMineAttempt((n) => n + 1)}>Try again</button>
            {back}
          </StatusScreen>
        )
      }
      if (bookingId && !movable) {
        return (
          <StatusScreen
            title={booking ? 'This booking cannot be rescheduled' : 'Booking not found'}
            message={booking ? `Its status is ${booking.status}.` : 'It is not in your bookings.'}
          >
            {back}
          </StatusScreen>
        )
      }
      if (!bookingId) {
        const choices = mine.list.filter((b) => RESCHEDULABLE.includes(b.status) && new Date(b.endTime) > now)
        return (
          <StatusScreen title={choices.length ? 'Choose a booking to reschedule' : 'No upcoming booking to reschedule'}>
            {choices.map((b) => (
              <button
                key={b.id}
                type="button"
                className="w-full rounded-[8px] bg-white p-3 text-left text-[13px]"
                onClick={() => router.replace(`${pathname}?bookingId=${encodeURIComponent(b.id)}`)}
              >
                <span className="block font-semibold">{b.chargerTitle || 'Charger'}</span>
                {formatDay(new Date(b.startTime))}, {formatRange(new Date(b.startTime), new Date(b.endTime))}
              </button>
            ))}
            {back}
          </StatusScreen>
        )
      }
    }
    if (chargerId && !chargerError) return <StatusScreen busy title="Loading charger…" />
    return (
      <StatusScreen
        title={chargerError ? 'Could not load this charger' : 'No charger selected'}
        message={chargerError || 'Pick a charger on the live map.'}
      >
        {chargerError && <button type="button" className={buttonClass} onClick={retryCharger}>Try again</button>}
        {back}
      </StatusScreen>
    )
  }

  return (
    <div className="driver-ui flex min-h-screen w-full flex-col bg-[#F6FAFF] text-[#141D23]">
      <DriverHeader user={user} onLogout={logout} active="/driver/bookings" />

      <main className="mx-auto box-border w-full max-w-[1136px] flex-1 px-4 py-6 md:py-[46px]">
        {!charger ? (
          renderStatus()
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-4 md:gap-5">
              <button
                type="button"
                aria-label="Go back"
                onClick={() => router.back()}
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#E6EFF8]"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] break-all text-[#47464A] uppercase">Station ID: {charger.id}</p>
                <h1 className="text-[28px] leading-tight font-bold md:text-[40px]">
                  {isReschedule ? 'Reschedule Charging Slot' : 'Reserve Charging Slot'}
                </h1>
                {booking && (
                  <p className="mt-1 text-[13px] text-[#47464A]">
                    Current slot: {formatDay(new Date(booking.startTime))},{' '}
                    {formatRange(new Date(booking.startTime), new Date(booking.endTime))}
                  </p>
                )}
              </div>
              <span className="flex h-7 items-center gap-2 rounded-full bg-[#E6EFF8] px-3 text-[12px] font-semibold">
                <span className={`size-2.5 rounded-full ${charger.status === 'AVAILABLE' ? 'bg-[#006E2A]' : 'bg-[#47464A]'}`} />
                {charger.status === 'AVAILABLE' ? 'Available Now' : charger.status}
              </span>
            </div>

            {done && (
              <div role="status" className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[12px] bg-[#E8F5E9] p-5">
                <div className="flex items-center gap-4">
                  <CheckCircle2 size={28} className="shrink-0 text-[#006E2A]" aria-hidden="true" />
                  <div>
                    <p className="text-[16px] font-semibold">
                      {done.isMock
                        ? 'Mock Tamil Nadu slot reserved (40 km Grid preview)'
                        : isReschedule
                          ? 'Slot rescheduled'
                          : 'Slot reserved'}
                    </p>
                    {done.checkinOtp && (
                      <p className="text-[13px]">
                        Check-in PIN: <strong className="tracking-[2px]">{done.checkinOtp}</strong>
                      </p>
                    )}
                    <p className="text-[12px] text-[#47464A]">
                      {done.isMock
                        ? 'This simulated stop reservation helps you test Tamil Nadu 40 km trip planning.'
                        : 'Opening your booking pass…'}
                    </p>
                  </div>
                </div>
                {done.isMock && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => router.push('/driver/trip-planner')}
                      className="rounded-[8px] bg-[#006E2A] px-3 py-2 text-[13px] font-semibold text-white"
                    >
                      Back to Trip Planner
                    </button>
                    <button type="button" onClick={() => router.push('/driver')} className={buttonClass}>
                      Explore Map
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 grid items-start gap-8 md:mt-[46px] lg:grid-cols-[minmax(0,631fr)_minmax(0,441fr)]">
              <div className="flex min-w-0 flex-col gap-6">
                <ChargerSummary
                  charger={charger}
                  distanceKm={distanceKm}
                  options={switcherOptions}
                  disabled={locked || isReschedule}
                  onSwitch={(id) => router.replace(`${pathname}?chargerId=${encodeURIComponent(id)}`)}
                />
                <SocCalculator
                  soc={soc}
                  onChange={(patch) => setSoc((s) => ({ ...s, ...patch }))}
                  need={need}
                  slot={selected}
                  disabled={locked}
                />
              </div>

              <div className="flex min-w-0 flex-col gap-6">
                <SmartSuggestion
                  suggested={plan.suggested}
                  selected={selected}
                  total={total}
                  need={need}
                  open={pickerOpen}
                  onToggle={() => setPickerOpen((v) => !v)}
                  onUseSuggested={() => setPickedTime('')}
                  pickerProps={{
                    dateKey: plan.dateKey,
                    slots: plan.slots,
                    disabled: locked,
                    onDate: (key) => {
                      setPickedDate(key)
                      setPickedTime('')
                    },
                    onPick: (time) => {
                      setPickedDate(plan.dateKey)
                      setPickedTime(time)
                      setSubmitError('')
                    },
                  }}
                />
                {!done && <SlotWarnings issues={selected?.issues ?? []} />}
                {mine.error && (
                  <p role="status" className="text-[12px] text-[#8B5000]">
                    Could not check your other bookings: {mine.error}
                  </p>
                )}
                <HostNotes
                  charger={charger}
                  vehicleNote={vehicleNote}
                  onVehicleNote={isReschedule ? null : setVehicleNote}
                  disabled={locked}
                />
              </div>
            </div>

            {submitError && (
              <p role="alert" className="mt-6 rounded-[8px] bg-[#FFDAD6] px-4 py-3 text-[13px] text-[#93000A]">
                {submitError}
              </p>
            )}
            {unbookable && !isReschedule && (
              <p role="status" className="mt-6 text-[13px] text-[#BA1A1A]">
                This charger is {charger.status.toLowerCase()} and cannot be booked right now.
              </p>
            )}

            <div className="mt-6 flex flex-col gap-4 rounded-[12px] bg-[#F6FAFF] p-4 shadow-[0_16px_32px_rgba(15,15,17,0.1)] md:flex-row md:items-center">
              <div className="flex flex-1 items-center gap-3">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-[8px] bg-[#1B1B1D] text-white">
                  <Zap size={22} aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[12px] text-[#47464A]">Total Payable</p>
                  <p className="text-[18px] font-semibold">
                    {total != null ? formatRupees(total) : '—'}{' '}
                    <span className="text-[12px] font-normal text-[#47464A]">estimate</span>
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => router.push('/driver')} className="px-3 py-2 text-[14px] text-[#47464A]">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={blocked || locked}
                className="flex h-14 items-center justify-center gap-2 rounded-[12px] bg-[#0F0F11] px-9 text-[16px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className="cb-spin" aria-hidden="true" />
                    Reserving…
                  </>
                ) : (
                  <>
                    Confirm &amp; Reserve Slot
                    <ArrowRight size={18} aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </main>

      <DriverFooter />
    </div>
  )
}
