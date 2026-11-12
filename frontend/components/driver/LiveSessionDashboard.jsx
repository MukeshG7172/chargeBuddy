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
  Sparkles,
  Info,
  Phone,
  RotateCw,
  Thermometer,
  Gauge,
  CreditCard,
} from 'lucide-react'
import { apiGet, apiPost } from '@/lib/api'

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
  const [localSoc, setLocalSoc] = useState(24.0)
  const [localEnergy, setLocalEnergy] = useState(0.0)
  const [localCost, setLocalCost] = useState(0.0)

  // Demo fallback state if no live backend session is found
  const [isDemoMode, setIsDemoMode] = useState(false)
  const [pendingBooking, setPendingBooking] = useState(null)

  // Show transient toast
  const showToast = (msg) => {
    setSuccessToast(msg)
    setTimeout(() => setSuccessToast(''), 4000)
  }

  // Load Active Session
  const fetchActiveSession = async (isInitial = false) => {
    if (isInitial) setIsLoading(true)
    setErrorMessage('')

    try {
      const query = bookingId ? `/sessions/active?bookingId=${encodeURIComponent(bookingId)}` : '/sessions/active'
      const res = await apiGet(query)
      const data = res?.data || res

      if (data && data.id) {
        setSession(data)
        setLocalElapsed(data.elapsedSeconds || 120)
        setLocalSoc(data.currentSocPercent || 24.0)
        setLocalEnergy(data.energyDeliveredKwh || 0.15)
        setLocalCost(Number(data.currentCost || 2.50))
        setIsDemoMode(false)
        setIsLoading(false)
        return
      }
    } catch (err) {
      console.warn('LiveSessionDashboard: No active backend session found:', err)
    }

    // Check if user has an in-progress or confirmed booking we can start
    try {
      const myBookingsRes = await apiGet('/bookings/my-bookings')
      const bookingsList = myBookingsRes?.data || myBookingsRes
      if (Array.isArray(bookingsList) && bookingsList.length > 0) {
        const found = bookingId
          ? bookingsList.find((b) => b.id === bookingId)
          : bookingsList[0]

        if (found) {
          setPendingBooking(found)
          if (found.status === 'IN_PROGRESS') {
            // Auto start session if booking is IN_PROGRESS but session wasn't fetched
            try {
              const startRes = await apiPost(`/sessions/start/${found.id}`, {})
              const startedData = startRes?.data || startRes
              if (startedData && startedData.id) {
                setSession(startedData)
                setLocalElapsed(startedData.elapsedSeconds || 60)
                setLocalSoc(startedData.currentSocPercent || 24.0)
                setLocalEnergy(startedData.energyDeliveredKwh || 0.10)
                setLocalCost(Number(startedData.currentCost || 1.80))
                setIsLoading(false)
                return
              }
            } catch (startErr) {
              console.warn('Auto start session error:', startErr)
            }
          }
        }
      }
    } catch (bookErr) {
      console.warn('Failed to load my-bookings:', bookErr)
    }

    // Fallback: Initialize simulated Demo Session
    setIsDemoMode(true)
    setSession({
      id: 'SES-DEMO-2026',
      bookingId: bookingId || 'BK-482917',
      sessionStatus: 'STARTED',
      actualStartTime: new Date(Date.now() - 42 * 60 * 1000).toISOString(),
      elapsedSeconds: 42 * 60,
      remainingMinutes: 38,
      initialSocPercent: 22.0,
      currentSocPercent: 54.8,
      targetSocPercent: 80.0,
      energyDeliveredKwh: 13.25,
      currentPowerKw: 7.3,
      voltageV: 230.0,
      currentAmps: 31.8,
      temperatureCelsius: 32.8,
      currentCost: 205.38,
      pricePerKwh: 15.50,
      pricePerHour: 75.00,
      chargerId: 'ch-demo',
      chargerTitle: 'Anna Nagar Community EV Charger',
      chargerAddress: '12, 4th Cross Street, Anna Nagar West, Chennai',
      chargerRatedKw: 7.4,
      connectorType: 'TYPE_2',
      driverName: 'EV Driver',
      vehicleModel: 'Tata Nexon EV Max',
      vehicleRegNumber: 'TN-09 EV-2041',
      batteryCapacityKwh: 40.5,
      hostName: 'Ravi Kumar',
      hostPhone: '+91 98401 23456',
      checkinOtp: '482917',
    })
    setLocalElapsed(42 * 60)
    setLocalSoc(54.8)
    setLocalEnergy(13.25)
    setLocalCost(205.38)
    setIsLoading(false)
  }

  // Initial load
  useEffect(() => {
    fetchActiveSession(true)
  }, [bookingId])

  // Periodic polling from server every 6 seconds (if real backend session exists)
  useEffect(() => {
    if (isDemoMode) return
    const pollInterval = setInterval(() => {
      fetchActiveSession(false)
    }, 6000)
    return () => clearInterval(pollInterval)
  }, [isDemoMode, bookingId])

  // Local fluid timer tick (updates every 1000ms for smooth UI feedback)
  useEffect(() => {
    if (!session || session.sessionStatus !== 'STARTED') return

    const interval = setInterval(() => {
      setLocalElapsed((prev) => prev + 1)

      // Advance energy by (powerKw / 3600) kWh per second
      const kw = session.currentPowerKw || 7.4
      const energyStep = kw / 3600.0
      setLocalEnergy((prev) => +(prev + energyStep).toFixed(3))

      // Battery capacity
      const capacity = session.batteryCapacityKwh || 40.5
      const socStep = (energyStep / capacity) * 100.0
      setLocalSoc((prev) => Math.min(100.0, +(prev + socStep).toFixed(2)))

      // Cost calculation
      const rate = Number(session.pricePerKwh || 15.50)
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
        setSession(data)
        setIsDemoMode(false)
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
      if (!isDemoMode && session.id) {
        const endpoint = isCurrentlyPaused ? `/sessions/${session.id}/resume` : `/sessions/${session.id}/pause`
        const res = await apiPost(endpoint, {})
        const updated = res?.data || res
        setSession(updated)
      } else {
        // Demo mode state toggle
        setSession((prev) => ({
          ...prev,
          sessionStatus: isCurrentlyPaused ? 'STARTED' : 'PAUSED',
        }))
      }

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

      if (!isDemoMode && session.id) {
        const res = await apiPost(`/sessions/${session.id}/stop`, {})
        const data = res?.data || res
        if (data && data.finalAmount != null) {
          finalAmount = Number(data.finalAmount)
          totalKwh = data.totalEnergyKwh || localEnergy
        }
      }

      setShowStopModal(false)
      showToast('✓ Charging relay disengaged. Session finalized!')

      // Navigate smoothly to Step 5: UPI Payment
      setTimeout(() => {
        router.push(
          `/driver/payment?sessionId=${encodeURIComponent(session.id || 'SES-DONE')}&amount=${encodeURIComponent(finalAmount.toFixed(2))}&kwh=${encodeURIComponent(totalKwh.toFixed(2))}&bookingId=${encodeURIComponent(session.bookingId || '')}`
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

      {/* Demo Mode Notice */}
      {isDemoMode && (
        <div
          style={{
            marginBottom: '16px',
            padding: '10px 14px',
            borderRadius: '8px',
            background: '#FFF8E6',
            border: '1px solid #FFE082',
            color: '#8A5800',
            fontSize: '12.5px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={16} />
            <span>
              <strong>Simulated Live Telemetry</strong> — Demonstrating active 7.4 kW charging curve and SoC progression.
            </span>
          </div>
          {pendingBooking && (
            <button
              type="button"
              onClick={handleStartSession}
              disabled={isActionLoading}
              style={{
                padding: '5px 12px',
                borderRadius: '6px',
                background: '#2E7D4F',
                color: '#FFF',
                border: 'none',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Start Real Session for {pendingBooking.id}
            </button>
          )}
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
              {session.chargerTitle}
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
                Vehicle: <strong>{session.vehicleModel}</strong> ({session.vehicleRegNumber})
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
                {isPaused ? '0.0' : session.currentPowerKw?.toFixed(1) || '7.4'}
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#6F665D', marginLeft: '4px' }}>kW</span>
              </div>
              <span style={{ fontSize: '11px', color: '#877D73', marginTop: '2px', display: 'block' }}>
                {session.voltageV || 230}V · {isPaused ? '0.0' : session.currentAmps || 32}A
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
                @ ₹{Number(session.pricePerKwh || 15.5).toFixed(2)}/kWh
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
                ~{session.remainingMinutes || 35}m to {session.targetSocPercent || 80}%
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
              Battery: <strong>{session.temperatureCelsius || 32.5}°C</strong> (Nominal)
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
                {session.chargerTitle}
              </h4>
              <span style={{ fontSize: '12px', color: '#6F665D' }}>{session.chargerAddress}</span>
            </div>
          </div>

          <div style={{ borderTop: '1px solid #F0ECE6', paddingTop: '12px', fontSize: '12.5px', color: '#6F665D' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span>Handshake Passcode:</span>
              <strong style={{ color: '#2E7D4F', fontFamily: 'monospace', letterSpacing: '0.1em' }}>
                {session.checkinOtp || '482917'}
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
                Host: {session.hostName}
              </h4>
              <span style={{ fontSize: '12px', color: '#6F665D' }}>Verified Peer-to-Peer Host</span>
            </div>
          </div>

          <div style={{ borderTop: '1px solid #F0ECE6', paddingTop: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12.5px', color: '#6F665D' }}>Contact Host:</span>
            <a
              href={`tel:${session.hostPhone || '+919840123456'}`}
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
              <span>{session.hostPhone || '+91 98401 23456'}</span>
            </a>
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

