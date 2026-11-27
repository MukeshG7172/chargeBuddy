'use client'

import { useState, useEffect, useMemo } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  Zap,
  Calendar,
  Clock,
  Car,
  MapPin,
  ShieldCheck,
  AlertTriangle,
  Moon,
  ChevronRight,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Info,
  DollarSign,
  KeyRound,
} from 'lucide-react'
import { apiGet, apiPost } from '@/lib/api'
import { CONNECTOR_LABELS } from '@/components/driver/ChargerCard'
import useCharger from '@/components/driver/useCharger'

const DURATION_OPTIONS = [
  { label: '30 mins', minutes: 30, hours: 0.5 },
  { label: '1 hour', minutes: 60, hours: 1.0 },
  { label: '1.5 hours', minutes: 90, hours: 1.5 },
  { label: '2 hours', minutes: 120, hours: 2.0 },
  { label: '3 hours', minutes: 180, hours: 3.0 },
  { label: '4 hours', minutes: 240, hours: 4.0 },
]

export default function DriverBookingFlow({ initialChargerId }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // 1. Charger Selection & Loading. The URL wins over the prop.
  const chargerId =
    searchParams.get('chargerId') || searchParams.get('id') || initialChargerId || ''
  const [nearbyChargers, setNearbyChargers] = useState([])
  const [nearbyError, setNearbyError] = useState('')
  // Bumped to reload the nearby list.
  const [attempt, setAttempt] = useState(0)
  const {
    charger: selectedCharger,
    error: chargerError,
    retry: retryCharger,
  } = useCharger(chargerId)

  // 2. Reservation Parameters
  const [selectedDateMode, setSelectedDateMode] = useState('TODAY') // 'TODAY' | 'TOMORROW' | 'CUSTOM'
  const [customDate, setCustomDate] = useState(() => {
    const d = new Date()
    return d.toISOString().split('T')[0]
  })
  const [selectedStartTime, setSelectedStartTime] = useState('10:00')
  const [selectedDuration, setSelectedDuration] = useState(120) // in minutes
  const [vehicleNote, setVehicleNote] = useState('')

  // 3. Status, Errors & Submission
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [bookingError, setBookingError] = useState('')
  const [createdBooking, setCreatedBooking] = useState(null)

  // Fetch list of nearby chargers for switcher dropdown
  useEffect(() => {
    let isMounted = true
    async function fetchChargers() {
      try {
        const res = await apiGet('/chargers/nearby?lat=13.0850&lng=80.2101&radiusKm=25')
        if (!Array.isArray(res?.data)) throw new Error('Unexpected response from the charger service.')
        if (isMounted) {
          setNearbyChargers(res.data)
          setNearbyError('')
        }
      } catch (err) {
        if (isMounted) setNearbyError(err.message)
      }
    }
    fetchChargers()
    return () => {
      isMounted = false
    }
  }, [attempt])

  // A booking error belongs to the charger it was raised for.
  useEffect(() => {
    setBookingError('')
  }, [chargerId])

  // Resolve target booking Date
  const targetDateStr = useMemo(() => {
    const now = new Date()
    if (selectedDateMode === 'TODAY') {
      return now.toISOString().split('T')[0]
    }
    if (selectedDateMode === 'TOMORROW') {
      const tomorrow = new Date(now)
      tomorrow.setDate(tomorrow.getDate() + 1)
      return tomorrow.toISOString().split('T')[0]
    }
    return customDate
  }, [selectedDateMode, customDate])

  // Compute calculated end time
  const calculatedEndTimeStr = useMemo(() => {
    const [h, m] = selectedStartTime.split(':').map(Number)
    const totalMinutes = h * 60 + m + selectedDuration
    const endH = Math.floor(totalMinutes / 60) % 24
    const endM = totalMinutes % 60
    return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`
  }, [selectedStartTime, selectedDuration])

  // Check Quiet Hours Conflict
  const quietHoursWarning = useMemo(() => {
    if (!selectedCharger?.quietHours || selectedCharger.quietHours.length === 0) return null
    const qh = selectedCharger.quietHours[0]
    const qStart = qh.quietStart || '22:00'
    const qEnd = qh.quietEnd || '06:00'

    // Compare time intervals
    if (selectedStartTime >= qStart || selectedStartTime < qEnd) {
      return `Warning: Selected start time falls within quiet hours (${qStart} – ${qEnd}): ${qh.reason || 'Rest hours'}. Booking may be rejected by host.`
    }
    return null
  }, [selectedCharger, selectedStartTime])

  // Compute Estimated Cost. Anything the backend does not provide stays null.
  const costEstimate = useMemo(() => {
    const model = selectedCharger?.pricingModel === 'PER_HOUR' ? 'PER_HOUR' : 'PER_KWH'
    const rate =
      (model === 'PER_HOUR' ? selectedCharger?.pricePerHour : selectedCharger?.pricePerKwh) ?? null
    const powerKw = selectedCharger?.powerOutputKw ?? null
    const durationHours = selectedDuration / 60
    // 90% real delivery efficiency
    const kwh = powerKw != null ? powerKw * durationHours * 0.9 : null
    const units = model === 'PER_HOUR' ? durationHours : kwh
    const total = rate != null && units != null ? rate * units : null
    return { total: total?.toFixed(2) ?? null, kwh: kwh?.toFixed(1) ?? null, rate, model }
  }, [selectedCharger, selectedDuration])

  const rateLabel =
    costEstimate.rate != null
      ? `₹${costEstimate.rate}/${costEstimate.model === 'PER_HOUR' ? 'hr' : 'kWh'}`
      : '—'

  const isUnbookable = ['OFFLINE', 'MAINTENANCE'].includes(selectedCharger?.status)

  // Handle Booking Submission
  const handleConfirmBooking = async (e) => {
    e?.preventDefault()
    if (!selectedCharger || isUnbookable) return
    setBookingError('')
    setIsSubmitting(true)

    // Build ISO timestamps
    const startDateTimeStr = `${targetDateStr}T${selectedStartTime}:00`
    const endDateTimeStr = `${targetDateStr}T${calculatedEndTimeStr}:00`

    // Ensure start is not in the past
    const startDate = new Date(startDateTimeStr)
    const now = new Date()
    if (startDate.getTime() < now.getTime() - 10 * 60 * 1000) {
      setBookingError('Selected start time cannot be in the past. Please choose a future time.')
      setIsSubmitting(false)
      return
    }

    const payload = {
      chargerId: selectedCharger.id,
      startTime: startDateTimeStr,
      endTime: endDateTimeStr,
    }

    try {
      const res = await apiPost('/bookings', payload)
      const data = res?.data || res

      if (data && data.id) {
        setCreatedBooking(data)
        if (typeof window !== 'undefined') {
          localStorage.setItem('chargebuddy_latest_booking', JSON.stringify(data))
        }
        // Redirect to booking ticket
        setTimeout(() => {
          router.push(`/booking?id=${data.id}`)
        }, 1200)
      } else {
        throw new Error(res?.message || 'Failed to create booking reservation')
      }
    } catch (err) {
      console.error('Booking creation error:', err)
      setBookingError(err.message || 'Failed to reserve charging slot. Please verify your selected time.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Pre-generated time slots (06:00 to 22:00 in 30-min increments)
  const timeSlotOptions = useMemo(() => {
    const slots = []
    for (let h = 6; h <= 22; h++) {
      const hh = String(h).padStart(2, '0')
      slots.push(`${hh}:00`)
      if (h < 22) slots.push(`${hh}:30`)
    }
    return slots
  }, [])

  const switcherOptions =
    selectedCharger && !nearbyChargers.some((c) => c.id === selectedCharger.id)
      ? [selectedCharger, ...nearbyChargers]
      : nearbyChargers

  const chargerSwitcher = (
    <div style={{ minWidth: '220px' }}>
      <label htmlFor="booking-charger" style={{ fontSize: '11px', fontWeight: 700, color: '#6F665D', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
        Switch Charger
      </label>
      <select
        id="booking-charger"
        value={switcherOptions.some((c) => c.id === chargerId) ? chargerId : ''}
        onChange={(e) => router.replace(`${pathname}?chargerId=${encodeURIComponent(e.target.value)}`)}
        disabled={switcherOptions.length === 0 || isSubmitting || createdBooking != null}
        style={{
          width: '100%',
          padding: '7px 10px',
          borderRadius: '6px',
          border: '1px solid #E4DED5',
          background: '#FDFBF7',
          fontSize: '12.5px',
          color: '#1E1915',
          outline: 'none',
        }}
      >
        <option value="" disabled>
          {nearbyError ? 'Charger list unavailable' : 'Select a charger'}
        </option>
        {switcherOptions.map((c) => (
          <option key={c.id} value={c.id}>
            {c.title || 'Unnamed charger'}
            {c.powerOutputKw != null ? ` (${c.powerOutputKw} kW)` : ''}
          </option>
        ))}
      </select>
    </div>
  )

  // Loading, not-found, API failure and nothing-selected states
  if (!selectedCharger) {
    const isLoading = Boolean(chargerId) && !chargerError
    return (
      <div
        role={chargerError ? 'alert' : 'status'}
        style={{ maxWidth: '820px', margin: '0 auto', background: '#FFFFFF', border: '1px solid #E4DED5', borderRadius: '8px', padding: '48px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', textAlign: 'center', color: '#6F665D' }}
      >
        {isLoading ? (
          <Loader2 size={28} className="cb-spin" style={{ color: '#F0A500' }} />
        ) : (
          <AlertTriangle size={28} color={chargerError ? '#B42323' : '#F0A500'} />
        )}
        <h3 style={{ fontSize: '15px', color: '#1E1915', margin: 0 }}>
          {isLoading ? 'Loading Charger Availability…' : chargerError ? 'Could not load this charger' : 'No charger selected'}
        </h3>
        <p style={{ fontSize: '12.5px', margin: 0 }}>
          {isLoading
            ? 'Connecting to host power wallbox schedule.'
            : chargerError || 'Pick a charger from the list or the live map.'}
        </p>
        {!isLoading && (
          <>
            {chargerSwitcher}
            <div style={{ display: 'flex', gap: '8px' }}>
              {(chargerError || nearbyError) && (
                <button type="button" onClick={() => {
                  setAttempt((n) => n + 1)
                  retryCharger()
                }} style={{ padding: '9px 16px', borderRadius: '6px', border: 'none', background: '#F0A500', color: '#3A271C', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}>
                  Try again
                </button>
              )}
              <button type="button" onClick={() => router.push('/driver')} style={{ padding: '9px 16px', borderRadius: '6px', border: '1px solid #E4DED5', background: '#FFFFFF', color: '#6F665D', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                Back to Live Map
              </button>
            </div>
          </>
        )}
      </div>
    )
  }

  return (
    <div style={{ maxWidth: '820px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* ── SUCCESS BANNER ON CONFIRMATION ───────────────────────────────── */}
      {createdBooking && (
        <div
          style={{
            background: '#EBF5EE',
            border: '1.5px solid #2E7D4F',
            borderRadius: '8px',
            padding: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            animation: 'fadeIn 0.3s ease',
          }}
        >
          <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: '#2E7D4F', display: 'grid', placeItems: 'center', color: '#FFFFFF', flexShrink: 0 }}>
            <CheckCircle2 size={26} />
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ margin: '0 0 4px', fontSize: '16px', fontWeight: 700, color: '#2E7D4F' }}>
              Charging Slot Reserved Successfully!
            </h3>
            {createdBooking.checkinOtp && (
            <p style={{ margin: '0 0 6px', fontSize: '13px', color: '#1E1915' }}>
              Your 6-digit Handshake PIN is: <strong style={{ fontSize: '16px', letterSpacing: '2px', color: '#3A271C', background: '#FFFFFF', padding: '2px 8px', borderRadius: '4px', border: '1px solid #C2E2CC' }}>{createdBooking.checkinOtp}</strong>
            </p>
            )}
            <span style={{ fontSize: '12px', color: '#2E7D4F' }}>Opening your live Booking Pass ticket now…</span>
          </div>
        </div>
      )}

      {/* ── CHARGER SUMMARY CARD ────────────────────────────────────────── */}
      <div style={{ background: '#FFFFFF', border: '1px solid #E4DED5', borderRadius: '8px', padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span style={{ background: '#F5EBE6', color: '#351c15', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Peer-to-Peer EV Station
              </span>
              <span style={{ background: '#EBF5EE', color: '#2E7D4F', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700 }}>
                {selectedCharger.status}
              </span>
            </div>
            <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#1E1915', margin: '0 0 6px' }}>
              {selectedCharger.title || 'Unnamed charger'}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#6F665D', fontSize: '13px' }}>
              <MapPin size={14} color="#F0A500" />
              <span>{selectedCharger.address || 'Address not provided'}</span>
            </div>
          </div>

          {/* Switch Charger Dropdown */}
          {chargerSwitcher}
        </div>

        {/* Hardware & Pricing Badges */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px', marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #F5EBE6' }}>
          <div style={{ background: '#FDFBF7', padding: '10px', borderRadius: '6px', border: '1px solid #E4DED5' }}>
            <span style={{ fontSize: '11px', color: '#6F665D', display: 'block' }}>Connector Socket</span>
            <strong style={{ fontSize: '13px', color: '#1E1915' }}>
              {CONNECTOR_LABELS[selectedCharger.connectorType] ?? selectedCharger.connectorType ?? '—'}
            </strong>
          </div>
          <div style={{ background: '#FDFBF7', padding: '10px', borderRadius: '6px', border: '1px solid #E4DED5' }}>
            <span style={{ fontSize: '11px', color: '#6F665D', display: 'block' }}>Power Output</span>
            <strong style={{ fontSize: '13px', color: '#1E1915' }}>
              {selectedCharger.powerOutputKw ?? '—'} kW
            </strong>
          </div>
          <div style={{ background: '#FDFBF7', padding: '10px', borderRadius: '6px', border: '1px solid #E4DED5' }}>
            <span style={{ fontSize: '11px', color: '#6F665D', display: 'block' }}>Base Rate</span>
            <strong style={{ fontSize: '13px', color: '#2E7D4F' }}>
              {rateLabel}
            </strong>
          </div>
          <div style={{ background: '#FDFBF7', padding: '10px', borderRadius: '6px', border: '1px solid #E4DED5' }}>
            <span style={{ fontSize: '11px', color: '#6F665D', display: 'block' }}>Host</span>
            <strong style={{ fontSize: '13px', color: '#1E1915', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <ShieldCheck size={14} color="#2E7D4F" />
              <span>{selectedCharger.hostName || '—'}</span>
            </strong>
          </div>
        </div>
      </div>

      {/* ── RESERVATION CONFIGURATION ───────────────────────────────────── */}
      <form onSubmit={handleConfirmBooking} style={{ background: '#FFFFFF', border: '1px solid #E4DED5', borderRadius: '8px', padding: '24px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#1E1915', margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Calendar size={18} color="#F0A500" />
          <span>Configure Your Reservation Slot</span>
        </h3>

        {/* 1. Date Selection Mode */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ fontSize: '12px', fontWeight: 700, color: '#1E1915', display: 'block', marginBottom: '8px' }}>
            1. Select Reservation Date
          </label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            {[
              { id: 'TODAY', label: 'Today' },
              { id: 'TOMORROW', label: 'Tomorrow' },
              { id: 'CUSTOM', label: 'Pick Custom Date' },
            ].map((btn) => {
              const active = selectedDateMode === btn.id
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setSelectedDateMode(btn.id)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '6px',
                    border: `1.5px solid ${active ? '#3A271C' : '#E4DED5'}`,
                    background: active ? '#3A271C' : '#FFFFFF',
                    color: active ? '#FFFFFF' : '#1E1915',
                    fontSize: '12.5px',
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                  }}
                >
                  {btn.label}
                </button>
              )
            })}

            {selectedDateMode === 'CUSTOM' && (
              <input
                type="date"
                value={customDate}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => setCustomDate(e.target.value)}
                style={{
                  padding: '7px 12px',
                  borderRadius: '6px',
                  border: '1.5px solid #3A271C',
                  fontSize: '12.5px',
                  outline: 'none',
                }}
              />
            )}

            <span style={{ fontSize: '12px', color: '#6F665D', marginLeft: 'auto' }} suppressHydrationWarning>
              Target: <strong suppressHydrationWarning>{new Date(targetDateStr).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</strong>
            </span>
          </div>
        </div>

        {/* 2. Start Time & Duration */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '20px' }}>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 700, color: '#1E1915', display: 'block', marginBottom: '8px' }}>
              2. Arrival Start Time
            </label>
            <div style={{ position: 'relative' }}>
              <select
                value={selectedStartTime}
                onChange={(e) => setSelectedStartTime(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  background: '#FFFFFF',
                  fontSize: '13px',
                  color: '#1E1915',
                  outline: 'none',
                }}
              >
                {timeSlotOptions.map((t) => (
                  <option key={t} value={t}>
                    {t} ({parseInt(t.split(':')[0]) >= 12 ? 'PM' : 'AM'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 700, color: '#1E1915', display: 'block', marginBottom: '8px' }}>
              3. Charging Session Duration
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
              {DURATION_OPTIONS.map((opt) => {
                const active = selectedDuration === opt.minutes
                return (
                  <button
                    key={opt.minutes}
                    type="button"
                    onClick={() => setSelectedDuration(opt.minutes)}
                    style={{
                      padding: '8px 4px',
                      borderRadius: '6px',
                      border: `1.5px solid ${active ? '#F0A500' : '#E4DED5'}`,
                      background: active ? '#FEF7E6' : '#FFFFFF',
                      color: active ? '#8B5000' : '#1E1915',
                      fontSize: '12px',
                      fontWeight: active ? 700 : 500,
                      cursor: 'pointer',
                      textAlign: 'center',
                    }}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Quiet Hours Warning Alert */}
        {quietHoursWarning && (
          <div
            style={{
              background: '#FFF8E6',
              border: '1px solid #FFE082',
              borderRadius: '6px',
              padding: '10px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              color: '#8B5000',
              fontSize: '12px',
              marginBottom: '16px',
            }}
          >
            <Moon size={16} color="#8B5000" flexShrink={0} />
            <span>{quietHoursWarning}</span>
          </div>
        )}

        {/* Vehicle Information */}
        <div style={{ marginBottom: '20px' }}>
          <label htmlFor="booking-vehicle" style={{ fontSize: '12px', fontWeight: 700, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
            4. Electric Vehicle (optional)
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#FDFBF7', border: '1px solid #E4DED5', borderRadius: '6px', padding: '8px 12px' }}>
            <Car size={16} color="#6F665D" />
            <input
              id="booking-vehicle"
              aria-describedby="booking-vehicle-hint"
              type="text"
              value={vehicleNote}
              onChange={(e) => setVehicleNote(e.target.value)}
              placeholder="Vehicle model and registration number"
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontSize: '13px',
                color: '#1E1915',
              }}
            />
          </div>
          <small id="booking-vehicle-hint" style={{ display: 'block', marginTop: '6px', fontSize: '11px', color: '#6F665D' }}>
            Not saved with the booking yet.
          </small>
        </div>

        {/* ── PRICE ESTIMATE SUMMARY ────────────────────────────────────── */}
        <div style={{ background: '#F5EBE6', borderRadius: '8px', padding: '16px 20px', marginBottom: '20px', border: '1px solid #E8D5CE' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '12px', color: '#6F665D' }}>Reserved Slot Window:</span>
            <strong style={{ fontSize: '13px', color: '#3A271C' }}>
              {selectedStartTime} – {calculatedEndTimeStr} ({selectedDuration / 60} hrs)
            </strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '12px', color: '#6F665D' }}>Estimated Energy Delivered:</span>
            <strong style={{ fontSize: '13px', color: '#3A271C' }}>
              {costEstimate.kwh != null ? `~${costEstimate.kwh} kWh (@ ${selectedCharger.powerOutputKw} kW)` : '—'}
            </strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span style={{ fontSize: '12px', color: '#6F665D' }}>Base Tariff Rate:</span>
            <strong style={{ fontSize: '13px', color: '#3A271C' }}>
              {rateLabel}
            </strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid #D8C3BB' }}>
            <div>
              <span style={{ fontSize: '11px', textTransform: 'uppercase', fontWeight: 700, color: '#6F665D', display: 'block' }}>
                Estimated Cost
              </span>
              <small style={{ fontSize: '11px', color: '#8C7E74' }}>Settled on check-in handover</small>
            </div>
            <strong style={{ fontSize: '22px', fontWeight: 800, color: '#351c15' }}>
              {costEstimate.total != null ? `₹${costEstimate.total}` : '—'}
            </strong>
          </div>
        </div>

        {/* Error Feedback */}
        {bookingError && (
          <div
            style={{
              background: '#FDF2F2',
              border: '1px solid #F4BDBA',
              borderRadius: '6px',
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              color: '#B42323',
              fontSize: '12.5px',
              marginBottom: '16px',
            }}
          >
            <AlertTriangle size={16} flexShrink={0} />
            <span>{bookingError}</span>
          </div>
        )}

        {isUnbookable && (
          <p role="status" style={{ margin: '0 0 12px', fontSize: '12.5px', color: '#B42323' }}>
            This charger is {selectedCharger.status.toLowerCase()} and cannot be booked right now.
          </p>
        )}

        {/* CTA Buttons */}
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button
            type="submit"
            disabled={isSubmitting || createdBooking != null || isUnbookable}
            style={{
              flex: 1,
              padding: '12px 20px',
              borderRadius: '6px',
              background: isSubmitting ? '#E4DED5' : '#F0A500',
              color: '#3A271C',
              border: 'none',
              fontSize: '14px',
              fontWeight: 800,
              cursor: isSubmitting || isUnbookable ? 'not-allowed' : 'pointer',
              opacity: isUnbookable ? 0.5 : 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: '0 2px 6px rgba(240, 165, 0, 0.25)',
            }}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="cb-spin" />
                <span>Reserving with Concurrency Lock…</span>
              </>
            ) : (
              <>
                <KeyRound size={16} />
                <span>Confirm Reservation & Generate 6-Digit PIN</span>
                <ChevronRight size={16} />
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => router.push('/driver')}
            style={{
              padding: '12px 18px',
              borderRadius: '6px',
              border: '1px solid #E4DED5',
              background: '#FFFFFF',
              color: '#6F665D',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}

