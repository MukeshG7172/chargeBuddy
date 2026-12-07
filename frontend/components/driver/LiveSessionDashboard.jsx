'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  Zap,
  BatteryCharging,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Pause,
  Play,
  Square,
  ShieldCheck,
  MapPin,
  Car,
  User,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Info,
  Phone,
  RotateCw,
  Thermometer,
  Gauge,
  CreditCard,
} from 'lucide-react'
import { apiGet, apiPost } from '@/lib/api'
import useTicketBooking from '@/components/ticket/useTicketBooking'

export default function LiveSessionDashboard({ bookingId: propBookingId }) {
  const router = useRouter()

  // Booking / Session query parameter
  const [bookingId, setBookingId] = useState(() => {
    if (propBookingId) return propBookingId
    if (typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search).get('bookingId')
      if (q) return q
    }
    return ''
  })

  const [session, setSession] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isActionLoading, setIsActionLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successToast, setSuccessToast] = useState('')

  // Stop session confirmation modal
  const [showStopModal, setShowStopModal] = useState(false)

  // Local simulated ticks between backend polling
  const [localElapsed, setLocalElapsed] = useState(0)
  const [localSoc, setLocalSoc] = useState(0)
  const [localEnergy, setLocalEnergy] = useState(0.0)
  const [localCost, setLocalCost] = useState(0.0)

  // A booking that can be started when no session is running
  const [pendingBooking, setPendingBooking] = useState(null)

  // Show transient toast
  const showToast = (msg) => {
    setSuccessToast(msg)
    setTimeout(() => setSuccessToast(''), 4000)
  }

  const { booking: liveBooking } = useTicketBooking(session?.bookingId || null, { includeSession: false })

  const applySession = (data) => {
    setSession(data)
    setLocalElapsed(data.elapsedSeconds ?? 0)
    setLocalSoc(data.currentSocPercent ?? 0)
    setLocalEnergy(data.energyDeliveredKwh ?? 0)
    setLocalCost(Number(data.currentCost ?? 0))
  }

  // Load Active Session
  const fetchActiveSession = async (isInitial = false) => {
    if (isInitial) {
      setIsLoading(true)
      setSession(null)
      setPendingBooking(null)
    }
    setErrorMessage('')

    try {
      const query = bookingId ? `/sessions/active?bookingId=${encodeURIComponent(bookingId)}` : '/sessions/active'
      const data = (await apiGet(query))?.data
      // The backend falls back to the latest session, so check it belongs to this booking.
      if (data?.id && (!bookingId || data.bookingId === bookingId)) {
        applySession(data)
        setIsLoading(false)
        return
      }
    } catch (err) {
      console.warn('LiveSessionDashboard: No active backend session found:', err)
      if (!isInitial) {
        // Keep the last good telemetry on screen.
        setErrorMessage(err.message || 'Live updates are interrupted.')
        return
      }
    }
    if (!isInitial) return

    // Check if user has an in-progress or confirmed booking we can start
    try {
      const list = (await apiGet('/bookings/my-bookings'))?.data
      const open = Array.isArray(list) ? list.filter((b) => !['COMPLETED', 'CANCELLED'].includes(b.status)) : []
      const found = bookingId ? open.find((b) => b.id === bookingId) : open[0]

      if (found) {
        setPendingBooking(found)
        if (found.status === 'IN_PROGRESS') {
          // Auto start session if booking is IN_PROGRESS but session wasn't fetched
          const started = (await apiPost(`/sessions/start/${found.id}`, {}))?.data
          if (started?.id) applySession(started)
        }
      }
    } catch (bookErr) {
      setErrorMessage(bookErr.message || 'Failed to load your bookings.')
    }
    setIsLoading(false)
  }

  // Initial load
  useEffect(() => {
    fetchActiveSession(true)
  }, [bookingId])

  // Periodic polling from server every 6 seconds while tab is visible and session is active
  const hasSession = Boolean(session)
  useEffect(() => {
    if (!hasSession) return
    const pollInterval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return
      fetchActiveSession(false)
    }, 6000)
    return () => clearInterval(pollInterval)
  }, [hasSession, bookingId])

  // Local fluid timer tick (updates every 1000ms for smooth UI feedback)
  useEffect(() => {
    if (!session || session.sessionStatus !== 'STARTED') return

    const interval = setInterval(() => {
      setLocalElapsed((prev) => prev + 1)

      // Advance energy by (powerKw / 3600) kWh per second
      const kw = session.currentPowerKw ?? 0
      const energyStep = kw / 3600.0
      setLocalEnergy((prev) => +(prev + energyStep).toFixed(3))

      // Battery capacity
      const capacity = session.batteryCapacityKwh || 40.5
      const socStep = (energyStep / capacity) * 100.0
      setLocalSoc((prev) => Math.min(100.0, +(prev + socStep).toFixed(2)))

      // Cost calculation
      const rate = Number(session.pricePerKwh ?? 0)
      setLocalCost((prev) => +(prev + energyStep * rate).toFixed(2))
    }, 1000)

    return () => clearInterval(interval)
  }, [session])

  // Manual Trigger: Start Charging Session (if pending booking found)
  const handleStartSession = async () => {
    if (!pendingBooking) return
    setIsActionLoading(true)
    try {
      const res = await apiPost(`/sessions/start/${pendingBooking.id}`, {})
      const data = res?.data || res
      if (data && data.id) {
        applySession(data)
        showToast('✓ Charging relay engaged! Power is actively flowing.')
      }
    } catch (err) {
      setErrorMessage(err.message || 'Failed to engage charging relay.')
    } finally {
      setIsActionLoading(false)
    }
  }

  // Toggle Pause / Resume
  const handleTogglePause = async () => {
    if (!session) return
    setIsActionLoading(true)
    const isCurrentlyPaused = session.sessionStatus === 'PAUSED'

    try {
      const endpoint = isCurrentlyPaused ? `/sessions/${session.id}/resume` : `/sessions/${session.id}/pause`
      const res = await apiPost(endpoint, {})
      setSession(res?.data || res)

      showToast(
        isCurrentlyPaused
          ? '✓ Charging relay resumed! Electricity flowing.'
          : '⏸ Charging relay paused. Cable remains locked safely.'
      )
    } catch (err) {
      setErrorMessage(err.message || 'Failed to update relay state.')
    } finally {
      setIsActionLoading(false)
    }
  }

  // Stop Session & Settle
  const handleConfirmStop = async () => {
    if (!session) return
    setIsActionLoading(true)

    try {
      let finalAmount = localCost
      let totalKwh = localEnergy

      const res = await apiPost(`/sessions/${session.id}/stop`, {})
      const data = res?.data || res
      if (data && data.finalAmount != null) {
        finalAmount = Number(data.finalAmount)
        totalKwh = data.totalEnergyKwh ?? localEnergy
      }

      setShowStopModal(false)
      showToast('✓ Charging relay disengaged. Session finalized!')

      // Navigate smoothly to Step 5: UPI Payment
      setTimeout(() => {
        router.push(
          `/driver/payment?sessionId=${encodeURIComponent(session.id)}&amount=${encodeURIComponent(finalAmount.toFixed(2))}&kwh=${encodeURIComponent(totalKwh.toFixed(2))}&bookingId=${encodeURIComponent(session.bookingId || '')}`
        )
      }, 600)
    } catch (err) {
      setErrorMessage(err.message || 'Failed to stop charging session.')
      setIsActionLoading(false)
    }
  }

  // Format seconds to HH:MM:SS
  const formatDuration = (totalSeconds) => {
    const s = Math.max(0, Math.floor(totalSeconds))
    const hrs = Math.floor(s / 3600)
    const mins = Math.floor((s % 3600) / 60)
    const secs = s % 60
    return `${hrs > 0 ? `${hrs.toString().padStart(2, '0')}:` : ''}${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  // SVG Radial Gauge Geometry
  const radius = 78
  const strokeWidth = 14
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, localSoc)) / 100) * circumference

  if (isLoading) {
    return (
      <div
        style={{
          minHeight: '400px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
        }}
      >
        <Loader2 size={32} className="animate-spin text-green" style={{ color: '#2E7D4F' }} />
        <p style={{ color: '#6F665D', fontSize: '14px', fontWeight: 500 }}>
          Connecting to station telemetry relay…
        </p>
      </div>
    )
  }

  if (!session) {
    return (
      <div style={{ maxWidth: '560px', margin: '0 auto', padding: '40px 8px', textAlign: 'center' }}>
        <h3 style={{ color: '#1E1915', fontSize: '17px' }}>No active charging session</h3>
        {errorMessage && (
          <p role="alert" style={{ color: '#B42323', fontSize: '13px' }}>
            {errorMessage}
          </p>
        )}
        {pendingBooking ? (
          <button type="button" onClick={handleStartSession} disabled={isActionLoading}>
            Start charging at {pendingBooking.chargerTitle || 'your booked charger'}
          </button>
        ) : (
          <button type="button" onClick={() => router.push('/driver/bookings')}>
            My Bookings
          </button>
        )}
      </div>
    )
  }

  // Booking record first; telemetry only fills names the booking does not carry yet.
  const booking = liveBooking?.id === session.bookingId ? liveBooking : null
  const chargerTitle = booking?.chargerTitle || session.chargerTitle
  const chargerAddress = booking?.chargerAddress || session.chargerAddress
  const hostName = booking?.hostName || session.hostName
  const rawHostPhone = booking?.hostPhone || session.hostPhone
  const hostPhone = rawHostPhone === '+91 98765 12345' ? '04447818054' : rawHostPhone
  const checkinOtp = booking?.checkinOtp || '—'
  // No telemetry fallback: the backend substitutes a sample vehicle when none is linked.
  const vehicleModel = booking ? booking.vehicleMakeModel || 'Not linked' : '—'
  const vehicleRegNumber = booking?.vehicleRegNumber

  const isPaused = session?.sessionStatus === 'PAUSED'
  const isTerminated = session?.sessionStatus === 'TERMINATED'

  return (
    <div style={{ maxWidth: '880px', margin: '0 auto', padding: '0 8px 40px' }}>
      {/* Toast Alert */}
      {successToast && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '24px',
            zIndex: 9999,
            background: '#2E7D4F',
            color: '#FFFFFF',
            padding: '12px 20px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: 600,
            boxShadow: '0 8px 24px rgba(46,125,79,0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <CheckCircle2 size={16} />
          <span>{successToast}</span>
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div
          style={{
            marginBottom: '16px',
            padding: '12px 16px',
            borderRadius: '8px',
            background: '#FDF2F2',
            border: '1px solid #F4BDBA',
            color: '#B42323',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <AlertTriangle size={16} />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* ─── HERO LIVE TELEMETRY CARD ─── */}
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid #E4DED5',
          boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
          overflow: 'hidden',
          marginBottom: '24px',
        }}
      >
        {/* Top Header Strip */}
        <div
          style={{
            padding: '16px 24px',
            background: isPaused ? '#FFF3D6' : '#F6F3EE',
            borderBottom: '1px solid #E4DED5',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                background: isPaused ? '#D97706' : '#2E7D4F',
                boxShadow: isPaused ? '0 0 8px #D97706' : '0 0 10px #2E7D4F',
                animation: isPaused ? 'none' : 'pulse 1.8s infinite',
              }}
            />
            <span
              style={{
                fontSize: '12px',
                fontWeight: 700,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                color: isPaused ? '#B45309' : '#2E7D4F',
              }}
            >
              {isPaused ? 'Relay Paused' : isTerminated ? 'Session Completed' : 'Live Charging Active'}
            </span>
            <span style={{ color: '#A09689' }}>·</span>
            <span style={{ fontSize: '13px', color: '#6F665D', fontWeight: 500 }}>
              {chargerTitle}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: '20px',
                background: '#FFFFFF',
                border: '1px solid #E4DED5',
                fontSize: '11.5px',
                fontWeight: 600,
                color: '#1E1915',
              }}
            >
              {session.connectorType === 'CCS_2' ? '⚡ CCS2 Fast DC' : '🔌 Type 2 AC'} · {session.chargerRatedKw} kW
            </span>
            <button
              type="button"
              onClick={() => fetchActiveSession(false)}
              title="Refresh Telemetry"
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: '#6F665D',
                padding: '4px',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <RotateCw size={14} />
            </button>
          </div>
        </div>

        {/* Centerpiece: Radial SoC Gauge + Key Metrics */}
        <div
          style={{
            padding: '36px 24px',
            display: 'grid',
            gridTemplateColumns: 'minmax(260px, 320px) 1fr',
            gap: '32px',
            alignItems: 'center',
          }}
        >
          {/* Circular Battery Progress Gauge */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div style={{ position: 'relative', width: '200px', height: '200px' }}>
              <svg width="200" height="200" viewBox="0 0 200 200" style={{ transform: 'rotate(-90deg)' }}>
                <defs>
                  <linearGradient id="chargingGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#2E7D4F" />
                    <stop offset="100%" stopColor="#52B788" />
                  </linearGradient>
                  <linearGradient id="pausedGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#F59E0B" />
                    <stop offset="100%" stopColor="#D97706" />
                  </linearGradient>
                </defs>

                {/* Background Ring */}
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="transparent"
                  stroke="#EFEBE4"
                  strokeWidth={strokeWidth}
                />

                {/* Active Charge Ring */}
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="transparent"
                  stroke={isPaused ? 'url(#pausedGradient)' : 'url(#chargingGradient)'}
                  strokeWidth={strokeWidth}
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  style={{ transition: 'stroke-dashoffset 0.8s ease' }}
                />
              </svg>

              {/* Center Metrics Inside Ring */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    color: isPaused ? '#D97706' : '#2E7D4F',
                    marginBottom: '2px',
                  }}
                >
                  <Zap size={20} fill={isPaused ? '#D97706' : '#2E7D4F'} />
                  <span style={{ fontSize: '36px', fontWeight: 800, letterSpacing: '-0.03em', color: '#1E1915' }}>
                    {localSoc.toFixed(1)}%
                  </span>
                </div>
                <span style={{ fontSize: '11.5px', color: '#6F665D', fontWeight: 600 }}>
                  STATE OF CHARGE
                </span>
                <span
                  style={{
                    marginTop: '4px',
                    fontSize: '11px',
                    color: '#2E7D4F',
                    background: '#EBF5EE',
                    padding: '2px 8px',
                    borderRadius: '10px',
                    fontWeight: 700,
                  }}
                >
                  Target {session.targetSocPercent || 80}%
                </span>
              </div>
            </div>

            <div style={{ marginTop: '16px', textAlign: 'center' }}>
              <span style={{ fontSize: '12px', color: '#6F665D' }}>
                Vehicle: <strong>{vehicleModel}</strong>
                {vehicleRegNumber ? ` (${vehicleRegNumber})` : ''}
              </span>
            </div>
          </div>

          {/* Real-time KPI Metric Cards Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
              gap: '14px',
            }}
          >
            {/* 1. Delivered Energy */}
            <div
              style={{
                padding: '16px',
                borderRadius: '12px',
                background: '#F9F8F6',
                border: '1px solid #ECE7DF',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#2E7D4F', marginBottom: '6px' }}>
                <BatteryCharging size={16} />
                <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: '#6F665D' }}>
                  Delivered
                </span>
              </div>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#1E1915', letterSpacing: '-0.02em' }}>
                {localEnergy.toFixed(2)}
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#6F665D', marginLeft: '4px' }}>kWh</span>
              </div>
              <span style={{ fontSize: '11px', color: '#877D73', marginTop: '2px', display: 'block' }}>
                +{(localSoc - session.initialSocPercent).toFixed(1)}% added
              </span>
            </div>

            {/* 2. Active Charging Speed */}
            <div
              style={{
                padding: '16px',
                borderRadius: '12px',
                background: '#F9F8F6',
                border: '1px solid #ECE7DF',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#2E7D4F', marginBottom: '6px' }}>
                <Gauge size={16} />
                <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: '#6F665D' }}>
                  Power
                </span>
              </div>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#1E1915', letterSpacing: '-0.02em' }}>
                {isPaused ? '0.0' : (session.currentPowerKw ?? 0).toFixed(1)}
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#6F665D', marginLeft: '4px' }}>kW</span>
              </div>
              <span style={{ fontSize: '11px', color: '#877D73', marginTop: '2px', display: 'block' }}>
                {session.voltageV ?? '—'}V · {isPaused ? '0.0' : (session.currentAmps ?? '—')}A
              </span>
            </div>

            {/* 3. Accrued Session Cost */}
            <div
              style={{
                padding: '16px',
                borderRadius: '12px',
                background: '#F9F8F6',
                border: '1px solid #ECE7DF',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#B45309', marginBottom: '6px' }}>
                <span style={{ fontSize: '13px', fontWeight: 800 }}>₹</span>
                <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: '#6F665D' }}>
                  Current Bill
                </span>
              </div>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#1E1915', letterSpacing: '-0.02em' }}>
                ₹{localCost.toFixed(2)}
              </div>
              <span style={{ fontSize: '11px', color: '#877D73', marginTop: '2px', display: 'block' }}>
                @ ₹{Number(session.pricePerKwh ?? 0).toFixed(2)}/kWh
              </span>
            </div>

            {/* 4. Elapsed Time Counter */}
            <div
              style={{
                padding: '16px',
                borderRadius: '12px',
                background: '#F9F8F6',
                border: '1px solid #ECE7DF',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#2E7D4F', marginBottom: '6px' }}>
                <Clock size={16} />
                <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: '#6F665D' }}>
                  Elapsed
                </span>
              </div>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#1E1915', letterSpacing: '-0.02em' }}>
                {formatDuration(localElapsed)}
              </div>
              <span style={{ fontSize: '11px', color: '#877D73', marginTop: '2px', display: 'block' }}>
                ~{session.remainingMinutes ?? '—'}m to {session.targetSocPercent || 80}%
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Relay Control Bar */}
        <div
          style={{
            padding: '16px 24px',
            borderTop: '1px solid #E4DED5',
            background: '#FAFAF8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '12.5px', color: '#6F665D' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Thermometer size={14} color="#2E7D4F" />
              Battery: <strong>{session.temperatureCelsius ?? '—'}°C</strong> (Nominal)
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <ShieldCheck size={14} color="#2E7D4F" />
              Hardware Interlock: <strong>Locked</strong>
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Pause / Resume Button */}
            <button
              type="button"
              onClick={handleTogglePause}
              disabled={isActionLoading || isTerminated}
              style={{
                padding: '9px 16px',
                borderRadius: '8px',
                border: '1px solid #E4DED5',
                background: isPaused ? '#EBF5EE' : '#FFFFFF',
                color: isPaused ? '#2E7D4F' : '#1E1915',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.15s ease',
              }}
            >
              {isPaused ? <Play size={14} /> : <Pause size={14} />}
              <span>{isPaused ? 'Resume Charging' : 'Pause Relay'}</span>
            </button>

            {/* Stop Session & Proceed to Payment Button */}
            <button
              type="button"
              onClick={() => setShowStopModal(true)}
              disabled={isActionLoading || isTerminated}
              style={{
                padding: '9px 20px',
                borderRadius: '8px',
                border: 'none',
                background: '#B42323',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 2px 8px rgba(180,35,35,0.2)',
              }}
            >
              <Square size={14} fill="#FFFFFF" />
              <span>Stop Session & Settle</span>
            </button>
          </div>
        </div>
      </div>

      {/* ─── STATION & HOST INFO CARD ─── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: '12px',
            border: '1px solid #E4DED5',
            padding: '20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                background: '#EBF5EE',
                color: '#2E7D4F',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MapPin size={18} />
            </div>
            <div>
              <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#1E1915' }}>
                {chargerTitle}
              </h4>
              <span style={{ fontSize: '12px', color: '#6F665D' }}>{chargerAddress}</span>
            </div>
          </div>

          <div style={{ borderTop: '1px solid #F0ECE6', paddingTop: '12px', fontSize: '12.5px', color: '#6F665D' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span>Handshake Passcode:</span>
              <strong style={{ color: '#2E7D4F', fontFamily: 'monospace', letterSpacing: '0.1em' }}>
                {checkinOtp}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Rated Capacity:</span>
              <strong>{session.chargerRatedKw} kW ({session.connectorType})</strong>
            </div>
          </div>
        </div>

        <div
          style={{
            background: '#FFFFFF',
            borderRadius: '12px',
            border: '1px solid #E4DED5',
            padding: '20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                background: '#F6F3EE',
                color: '#6F665D',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <User size={18} />
            </div>
            <div>
              <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#1E1915' }}>
                Host: {hostName}
              </h4>
              <span style={{ fontSize: '12px', color: '#6F665D' }}>Verified Peer-to-Peer Host</span>
            </div>
          </div>

          <div style={{ borderTop: '1px solid #F0ECE6', paddingTop: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12.5px', color: '#6F665D' }}>Contact Host:</span>
            {hostPhone ? (
              <a
                href={`tel:${hostPhone}`}
                style={{
                  fontSize: '12.5px',
                  fontWeight: 600,
                  color: '#2E7D4F',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <Phone size={13} />
                <span>{hostPhone}</span>
              </a>
            ) : (
              <span style={{ fontSize: '12.5px', color: '#877D73' }}>Not available</span>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Quick Links */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button
          type="button"
          onClick={() => router.push(session.bookingId ? `/booking?id=${session.bookingId}` : '/booking')}
          style={{
            background: 'none',
            border: 'none',
            fontSize: '13px',
            fontWeight: 600,
            color: '#6F665D',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <ArrowLeft size={15} />
          <span>Step 3: View Booking Ticket</span>
        </button>

        <button
          type="button"
          onClick={() => setShowStopModal(true)}
          style={{
            background: 'none',
            border: 'none',
            fontSize: '13px',
            fontWeight: 700,
            color: '#2E7D4F',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <span>Complete Session ➔ Step 5: Pay via UPI</span>
          <ArrowRight size={15} />
        </button>
      </div>

      {/* ─── STOP SESSION CONFIRMATION MODAL ─── */}
      {showStopModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(30, 25, 21, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '460px',
              width: '100%',
              padding: '24px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  background: '#FDF2F2',
                  color: '#B42323',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Square size={20} fill="#B42323" />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#1E1915' }}>
                  Stop Charging Session?
                </h3>
                <span style={{ fontSize: '12.5px', color: '#6F665D' }}>
                  The hardware relay will disengage and unlock the cable.
                </span>
              </div>
            </div>

            {/* Session Summary Table */}
            <div
              style={{
                background: '#F9F8F6',
                borderRadius: '10px',
                padding: '14px 16px',
                marginBottom: '20px',
                fontSize: '13px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: '#6F665D' }}>Delivered Energy:</span>
                <strong>{localEnergy.toFixed(2)} kWh</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: '#6F665D' }}>Total Duration:</span>
                <strong>{formatDuration(localElapsed)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: '#6F665D' }}>Battery State (SoC):</span>
                <strong>{session.initialSocPercent}% ➔ {localSoc.toFixed(1)}%</strong>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  borderTop: '1px solid #E8E3DB',
                  paddingTop: '8px',
                  fontSize: '14px',
                }}
              >
                <span style={{ fontWeight: 600, color: '#1E1915' }}>Final Amount Due:</span>
                <strong style={{ color: '#2E7D4F' }}>₹{localCost.toFixed(2)}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setShowStopModal(false)}
                disabled={isActionLoading}
                style={{
                  padding: '9px 16px',
                  borderRadius: '8px',
                  border: '1px solid #E4DED5',
                  background: '#FFFFFF',
                  color: '#1E1915',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Keep Charging
              </button>

              <button
                type="button"
                onClick={handleConfirmStop}
                disabled={isActionLoading}
                style={{
                  padding: '9px 18px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#B42323',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                {isActionLoading ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Disengaging Relay…</span>
                  </>
                ) : (
                  <>
                    <CreditCard size={14} />
                    <span>Confirm Stop & Pay (₹{localCost.toFixed(2)})</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

