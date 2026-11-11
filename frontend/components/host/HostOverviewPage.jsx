'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  TrendingUp,
  Zap,
  Clock,
  Star,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Pause,
  Play,
  KeyRound,
  Sparkles,
  X,
  Loader2,
  Calendar,
} from 'lucide-react'
import {
  mockHostChargers,
  mockHostBookings,
  mockHostEarnings,
  mockPricingHint,
} from '@/src/mocks/host'
import { apiGet, apiPost } from '@/lib/api'

export default function HostOverviewPage({
  activeCharger,
  activeChargerId,
  onShowToast,
  onNavigate,
}) {
  const router = useRouter()
  const charger = activeCharger || (activeChargerId ? { id: activeChargerId, title: 'EV Charger' } : mockHostChargers[0])

  // KPI Period: 'today' | '7days' | 'month'
  const [period, setPeriod] = useState('month')
  const [loadingKpis, setLoadingKpis] = useState(false)

  // Check-in PIN box state (6 digits)
  const [pinDigits, setPinDigits] = useState(['', '', '', '', '', ''])
  const [pinError, setPinError] = useState('')
  const [pinAttempts, setPinAttempts] = useState(0)
  const [isLocked, setIsLocked] = useState(false)
  const [lockCountdown, setLockCountdown] = useState(0)
  const [isVerifyingPin, setIsVerifyingPin] = useState(false)

  // Pricing Hint state
  const [showPricingHint, setShowPricingHint] = useState(true)
  const [appliedEveningPrice, setAppliedEveningPrice] = useState(false)

  // Pause Charger Confirmation Dialog State
  const [showPauseModal, setShowPauseModal] = useState(false)
  const [pauseMode, setPauseMode] = useState('after_existing') // 'after_existing' | 'cancel_all'
  const [chargerStatus, setChargerStatus] = useState(charger.status || 'ACTIVE')

  // Check-in countdown timer
  useEffect(() => {
    if (lockCountdown <= 0) {
      if (isLocked) {
        setIsLocked(false)
        setPinAttempts(0)
      }
      return
    }
    const timer = setInterval(() => {
      setLockCountdown((prev) => prev - 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [lockCountdown, isLocked])

  // Filter bookings for this charger (live query with mock fallback)
  const [upcomingBookings, setUpcomingBookings] = useState(() =>
    mockHostBookings.filter(
      (b) =>
        b.chargerId === charger.id &&
        (b.status === 'CONFIRMED' || b.status === 'AWAITING_CHECKIN' || b.status === 'CHARGING')
    )
  )

  useEffect(() => {
    let isMounted = true
    async function loadChargerBookings() {
      try {
        const query =
          charger?.id && charger.id !== 'ch-1'
            ? `/bookings/host-bookings?chargerId=${encodeURIComponent(charger.id)}`
            : '/bookings/host-bookings'
        const res = await apiGet(query)
        const data = res?.data || res
        if (isMounted && Array.isArray(data)) {
          if (data.length > 0) {
            const mapped = data.map((dto) => {
              const s = dto.startTime ? new Date(dto.startTime) : new Date()
              const e = dto.endTime ? new Date(dto.endTime) : new Date()
              return {
                id: dto.id,
                chargerId: dto.chargerId,
                driverName: dto.driverName || 'EV Driver',
                driverPhone: dto.driverPhone || '+91 98401 23456',
                driverRating: 4.9,
                vehicleModel: dto.vehicleMakeModel || 'Electric Vehicle',
                vehiclePlate: dto.vehicleRegNumber || 'TN-09 EV-2041',
                status: dto.status === 'IN_PROGRESS' ? 'CHARGING' : dto.status || 'CONFIRMED',
                date: s.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
                timeSlot: `${s.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })} – ${e.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}`,
                passcode: dto.checkinOtp || '482917',
                amount:
                  dto.finalCost != null
                    ? Number(dto.finalCost)
                    : dto.estimatedCost != null
                    ? Number(dto.estimatedCost)
                    : 180.0,
              }
            })
            setUpcomingBookings(
              mapped.filter((b) =>
                ['CONFIRMED', 'AWAITING_CHECKIN', 'CHARGING', 'PENDING', 'RESCHEDULED'].includes(b.status)
              )
            )
          } else {
            setUpcomingBookings([])
          }
        }
      } catch (err) {
        console.warn('Failed to load live upcoming bookings for overview:', err)
      }
    }
    loadChargerBookings()
    return () => {
      isMounted = false
    }
  }, [charger?.id])

  const handlePeriodChange = (newPeriod) => {
    setPeriod(newPeriod)
    setLoadingKpis(true)
    setTimeout(() => setLoadingKpis(false), 200)
  }

  // Handle PIN input box typing
  const handleDigitChange = (index, value) => {
    if (isLocked) return
    setPinError('')
    const val = value.slice(-1)
    const next = [...pinDigits]
    next[index] = val
    setPinDigits(next)

    // Auto advance focus
    if (val && index < 5) {
      const nextInput = document.getElementById(`pin-box-${index + 1}`)
      nextInput?.focus()
    }
  }

  const handlePinKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !pinDigits[index] && index > 0) {
      const prevInput = document.getElementById(`pin-box-${index - 1}`)
      prevInput?.focus()
    }
  }

  // Verify PIN submission
  const handleVerifyCheckIn = async (e) => {
    e?.preventDefault()
    if (isLocked) return

    const enteredCode = pinDigits.join('')
    if (enteredCode.length < 6) {
      setPinError('Please enter all 6 digits of the driver code.')
      return
    }

    setIsVerifyingPin(true)
    setPinError('')

    try {
      const res = await apiPost('/bookings/verify-otp', { checkinOtp: enteredCode })
      const data = res?.data || res

      setPinDigits(['', '', '', '', '', ''])
      setPinAttempts(0)

      if (onShowToast) {
        onShowToast(
          `✓ Verified! Driver ${data?.driverName || 'Driver'} checked in for ${data?.chargerTitle || 'charger'}. Relay unlocked!`,
          'success'
        )
      }

      if (data?.bookingId) {
        router.push(`/host/bookings/${data.bookingId}`)
      } else {
        router.push('/host/bookings')
      }
    } catch (err) {
      console.warn('Real verify-otp error:', err)
      // Fallback for mock demo PIN 482917
      if (enteredCode === '482917') {
        setPinDigits(['', '', '', '', '', ''])
        setPinAttempts(0)
        if (onShowToast) {
          onShowToast('✓ Demo PIN verified! Session is ready to start.', 'success')
        }
        router.push('/host/bookings/BK-7091')
        return
      }

      const nextAttempts = pinAttempts + 1
      setPinAttempts(nextAttempts)
      if (nextAttempts >= 3) {
        setIsLocked(true)
        setLockCountdown(300)
        setPinError('Too many failed attempts. Check-in panel locked for 5 minutes.')
      } else {
        setPinError(err.message || `Code does not match. Attempt ${nextAttempts} of 3.`)
      }
    } finally {
      setIsVerifyingPin(false)
    }
  }

  // Toggle Pause Charger with Confirmation Dialog
  const handleConfirmPause = () => {
    setChargerStatus(chargerStatus === 'ACTIVE' ? 'PAUSED' : 'ACTIVE')
    setShowPauseModal(false)
    if (onShowToast) {
      onShowToast(
        chargerStatus === 'ACTIVE'
          ? `Charger paused. Future bookings will be handled as: ${pauseMode === 'after_existing' ? 'Allow existing' : 'Cancel & refund'}`
          : 'Charger resumed and now visible to drivers.',
        'success'
      )
    }
  }

  // Apply Evening Pricing with Undo Toast
  const handleApplyPricingHint = () => {
    setAppliedEveningPrice(true)
    setShowPricingHint(false)
    if (onShowToast) {
      onShowToast('Evening price updated to ₹14.00/kWh for 17:00-21:00', 'success', () => {
        setAppliedEveningPrice(false)
        setShowPricingHint(true)
      })
    }
  }

  // KPI calculations based on period
  const kpis = {
    earnings: period === 'today' ? '₹580.00' : period === '7days' ? '₹2,370.00' : '₹8,450.00',
    sessions: period === 'today' ? '3' : period === '7days' ? '11' : '32',
    utilisation: period === 'today' ? '72%' : period === '7days' ? '68%' : '64.2%',
    rating: '4.82',
  }

  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

  return (
    <div>
      {/* ── HEADER ROW ─────────────────────────────────────────────────── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
            <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#1E1915', margin: 0 }}>
              Overview
            </h1>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: '#2E7D4F',
                background: '#EBF5EE',
                border: '1px solid #C3E6CD',
                padding: '2px 8px',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <ShieldCheck size={12} />
              <span>Verified Host</span>
            </span>
          </div>
          <span style={{ fontSize: '13px', color: '#6F665D' }}>
            {charger.name} · {charger.address}
          </span>
        </div>

        {/* Action: Pause / Resume Charger button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            onClick={() => setShowPauseModal(true)}
            style={{
              padding: '7px 14px',
              borderRadius: '6px',
              border: '1px solid #E4DED5',
              background: '#FFFFFF',
              color: chargerStatus === 'ACTIVE' ? '#6F665D' : '#2E7D4F',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {chargerStatus === 'ACTIVE' ? <Pause size={14} /> : <Play size={14} />}
            <span>{chargerStatus === 'ACTIVE' ? 'Pause charger' : 'Resume charger'}</span>
          </button>
          <button
            type="button"
            onClick={() => router.push('/host/chargers/new')}
            style={{
              padding: '7px 14px',
              borderRadius: '6px',
              background: '#F0A500',
              color: '#3A271C',
              border: 'none',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            + Add charger
          </button>
        </div>
      </div>

      {/* ── KPI STRIP WITH PERIOD SELECTOR ──────────────────────────────── */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #E4DED5',
          borderRadius: '8px',
          padding: '16px 20px',
          marginBottom: '24px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#6F665D' }}>
            PERFORMANCE METRICS
          </span>
          <div style={{ display: 'flex', background: '#F6F3EE', padding: '2px', borderRadius: '6px', gap: '2px' }}>
            {['today', '7days', 'month'].map((pKey) => {
              const label = pKey === 'today' ? 'Today' : pKey === '7days' ? '7 days' : 'This month'
              const active = period === pKey
              return (
                <button
                  key={pKey}
                  type="button"
                  onClick={() => handlePeriodChange(pKey)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '4px',
                    border: 'none',
                    fontSize: '11.5px',
                    fontWeight: active ? 700 : 500,
                    background: active ? '#FFFFFF' : 'transparent',
                    color: active ? '#1E1915' : '#6F665D',
                    cursor: 'pointer',
                  }}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
          <div>
            <span style={{ fontSize: '11.5px', color: '#6F665D', display: 'block', marginBottom: '4px' }}>Gross Earnings</span>
            <strong style={{ fontSize: '22px', fontWeight: 700, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
              {loadingKpis ? '…' : kpis.earnings}
            </strong>
          </div>
          <div>
            <span style={{ fontSize: '11.5px', color: '#6F665D', display: 'block', marginBottom: '4px' }}>Sessions</span>
            <strong style={{ fontSize: '22px', fontWeight: 700, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
              {loadingKpis ? '…' : kpis.sessions}
            </strong>
          </div>
          <div>
            <span style={{ fontSize: '11.5px', color: '#6F665D', display: 'block', marginBottom: '4px' }}>Utilisation Rate</span>
            <strong style={{ fontSize: '22px', fontWeight: 700, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
              {loadingKpis ? '…' : kpis.utilisation}
            </strong>
          </div>
          <div>
            <span style={{ fontSize: '11.5px', color: '#6F665D', display: 'block', marginBottom: '4px' }}>Average Rating</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Star size={16} fill="#F0A500" color="#F0A500" />
              <strong style={{ fontSize: '22px', fontWeight: 700, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
                {loadingKpis ? '…' : kpis.rating}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2-COLUMN GRID: LEFT CHECK-IN & HINT, RIGHT UPCOMING BOOKINGS ──── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: '24px', marginBottom: '24px' }}>
        {/* Left Column: Handshake Check-in Box & Pricing Hint */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Check-In Panel */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #E4DED5',
              borderRadius: '8px',
              padding: '20px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <KeyRound size={16} color="#3A271C" />
              <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#1E1915', margin: 0 }}>
                Driver Arrival Check-in
              </h2>
            </div>
            <p style={{ fontSize: '12px', color: '#6F665D', margin: '0 0 16px' }}>
              Enter the 6-digit handshake PIN shown on the arriving driver's booking screen to verify and unlock power.
            </p>

            <form onSubmit={handleVerifyCheckIn}>
              {/* 6 Digit Box Inputs */}
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginBottom: '14px' }}>
                {pinDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    id={`pin-box-${idx}`}
                    type="text"
                    maxLength={1}
                    disabled={isLocked}
                    value={digit}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handlePinKeyDown(idx, e)}
                    style={{
                      width: '42px',
                      height: '46px',
                      borderRadius: '6px',
                      border: `1.5px solid ${pinError ? '#B42323' : '#E4DED5'}`,
                      background: isLocked ? '#F6F3EE' : '#FFFFFF',
                      fontSize: '20px',
                      fontWeight: 700,
                      textAlign: 'center',
                      fontFamily: 'monospace',
                      outline: 'none',
                    }}
                  />
                ))}
              </div>

              {pinError && (
                <div style={{ fontSize: '11.5px', color: '#B42323', textAlign: 'center', marginBottom: '10px' }}>
                  {pinError}
                </div>
              )}

              {isLocked && (
                <div style={{ fontSize: '12px', color: '#9A5B00', textAlign: 'center', marginBottom: '10px', fontWeight: 600 }}>
                  Locked for {Math.floor(lockCountdown / 60)}m {lockCountdown % 60}s
                </div>
              )}

              <button
                type="submit"
                disabled={isLocked || isVerifyingPin}
                style={{
                  width: '100%',
                  padding: '9px',
                  borderRadius: '6px',
                  background: isLocked ? '#E4DED5' : '#F0A500',
                  color: isLocked ? '#6F665D' : '#3A271C',
                  border: 'none',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: isLocked ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                {isVerifyingPin && <Loader2 size={14} className="cb-spin" />}
                <span>Verify and start session</span>
              </button>
            </form>
          </div>

          {/* Pricing Hint Card */}
          {showPricingHint && (
            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid #E4DED5',
                borderRadius: '8px',
                padding: '16px 20px',
                position: 'relative',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Sparkles size={15} color="#F0A500" />
                  <strong style={{ fontSize: '13px', color: '#1E1915' }}>AI Pricing Recommendation</strong>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPricingHint(false)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6F665D' }}
                  title="Dismiss for 7 days"
                >
                  <X size={14} />
                </button>
              </div>

              <p style={{ fontSize: '12px', color: '#6F665D', margin: '0 0 12px', lineHeight: 1.4 }}>
                {mockPricingHint.reason}
              </p>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  background: '#F6F3EE',
                  borderRadius: '6px',
                  marginBottom: '12px',
                  fontSize: '12px',
                }}
              >
                <span>Current: <strong>₹{mockPricingHint.currentPrice.toFixed(2)}/kWh</strong></span>
                <span style={{ color: '#2E7D4F', fontWeight: 700 }}>Suggested: ₹{mockPricingHint.suggestedPrice.toFixed(2)}/kWh</span>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={handleApplyPricingHint}
                  style={{
                    flex: 1,
                    padding: '7px',
                    borderRadius: '6px',
                    background: '#F0A500',
                    color: '#3A271C',
                    border: 'none',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Apply to evening slots
                </button>
                <button
                  type="button"
                  onClick={() => setShowPricingHint(false)}
                  style={{
                    padding: '7px 12px',
                    borderRadius: '6px',
                    border: '1px solid #E4DED5',
                    background: '#FFFFFF',
                    color: '#6F665D',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Upcoming Bookings Table */}
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E4DED5',
            borderRadius: '8px',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
            <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#1E1915', margin: 0 }}>
              Upcoming bookings (Next 7 days)
            </h2>
            <button
              type="button"
              onClick={() => router.push('/host/bookings')}
              style={{
                background: 'none',
                border: 'none',
                color: '#3A271C',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <span>View all</span>
              <ArrowRight size={13} />
            </button>
          </div>

          {upcomingBookings.length === 0 ? (
            <div style={{ flex: 1, display: 'grid', placeItems: 'center', padding: '30px 10px', textAlign: 'center' }}>
              <p style={{ fontSize: '13px', color: '#6F665D', margin: '0 0 8px' }}>
                No bookings this week. A lower evening price may help attract commuters.
              </p>
              <button
                type="button"
                onClick={() => setShowPricingHint(true)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#F0A500',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  textDecoration: 'underline',
                }}
              >
                View pricing recommendations
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {upcomingBookings.map((bk) => {
                const isAwaitingCheckin = bk.status === 'AWAITING_CHECKIN'
                const isCharging = bk.status === 'CHARGING'

                return (
                  <div
                    key={bk.id}
                    onClick={() => router.push(`/host/bookings/${bk.id}`)}
                    style={{
                      border: '1px solid #E4DED5',
                      borderRadius: '6px',
                      padding: '10px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      background: isAwaitingCheckin ? '#FEF6E7' : isCharging ? '#EBF5EE' : '#FFFFFF',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
                        <strong style={{ fontSize: '13px', color: '#1E1915' }}>{bk.driverName}</strong>
                        <span style={{ fontSize: '11px', color: '#6F665D' }}>({bk.vehicleModel})</span>
                      </div>
                      <span style={{ fontSize: '11.5px', color: '#6F665D', fontVariantNumeric: 'tabular-nums' }}>
                        {bk.timeSlot} · {bk.date}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span
                        style={{
                          fontSize: '10.5px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '4px',
                          background: isCharging ? '#C3E6CD' : isAwaitingCheckin ? '#F9DEAF' : '#F6F3EE',
                          color: isCharging ? '#2E7D4F' : isAwaitingCheckin ? '#9A5B00' : '#6F665D',
                        }}
                      >
                        {isCharging ? 'Charging' : isAwaitingCheckin ? 'Awaiting Check-in' : 'Confirmed'}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          router.push(`/host/bookings/${bk.id}`)
                        }}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '4px',
                          background: isAwaitingCheckin ? '#F0A500' : '#FFFFFF',
                          color: isAwaitingCheckin ? '#3A271C' : '#1E1915',
                          border: '1px solid #E4DED5',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {isAwaitingCheckin ? 'Verify code' : 'Details'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── AVAILABILITY THIS WEEK (7 Horizontal Bars: 6 AM to 10 PM) ─────── */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #E4DED5',
          borderRadius: '8px',
          padding: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <div>
            <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#1E1915', margin: '0 0 2px' }}>
              Availability this week (6 AM - 10 PM)
            </h2>
            <span style={{ fontSize: '12px', color: '#6F665D' }}>
              Green is public window, amber is reserved, gray is quiet blackout
            </span>
          </div>
          <button
            type="button"
            onClick={() => router.push(`/host/chargers/${charger.id}/availability`)}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: '1px solid #E4DED5',
              background: '#FFFFFF',
              color: '#1E1915',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Edit availability & quiet hours
          </button>
        </div>

        {/* 7 Horizontal Bars */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {daysOfWeek.map((day, dIdx) => (
            <div key={day} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ width: '32px', fontSize: '12px', fontWeight: 600, color: '#1E1915' }}>
                {day}
              </span>
              <div
                style={{
                  flex: 1,
                  height: '22px',
                  borderRadius: '4px',
                  background: '#EBF5EE',
                  border: '1px solid #E4DED5',
                  overflow: 'hidden',
                  display: 'flex',
                }}
              >
                {/* 6 AM - 9 AM: Free window */}
                <div style={{ flex: 3, background: '#2E7D4F', opacity: 0.85 }} title="Free window" />
                {/* 9:30 AM - 11:30 AM: Booked on Mon/Tue */}
                {dIdx < 2 && <div style={{ flex: 2, background: '#F0A500' }} title="Booked window" />}
                {/* Free afternoon window */}
                <div style={{ flex: 5, background: '#2E7D4F', opacity: 0.85 }} title="Free window" />
                {/* Evening Rush: Booked on Wed */}
                {dIdx === 2 && <div style={{ flex: 3, background: '#F0A500' }} title="Booked window" />}
                {/* 10 PM Quiet hours hatch */}
                <div style={{ flex: 2, background: '#D6CEC5' }} title="Quiet hours" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── PAUSE CHARGER CONFIRMATION DIALOG ──────────────────────────────── */}
      {showPauseModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.4)',
            zIndex: 100,
            display: 'grid',
            placeItems: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              width: '460px',
              maxWidth: '100%',
              background: '#FFFFFF',
              borderRadius: '8px',
              border: '1px solid #E4DED5',
              padding: '24px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <AlertTriangle size={20} color="#9A5B00" />
              <strong style={{ fontSize: '16px', color: '#1E1915' }}>
                {chargerStatus === 'ACTIVE' ? 'Pause this charger?' : 'Resume this charger?'}
              </strong>
            </div>

            <p style={{ fontSize: '13px', color: '#6F665D', margin: '0 0 16px', lineHeight: 1.4 }}>
              {chargerStatus === 'ACTIVE'
                ? 'Pausing will hide this charger from nearby drivers. How would you like to handle your upcoming bookings?'
                : 'Resuming will make this charger visible again on the community map for verified EV drivers.'}
            </p>

            {chargerStatus === 'ACTIVE' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    padding: '10px',
                    border: '1px solid #E4DED5',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    background: pauseMode === 'after_existing' ? '#F6F3EE' : '#FFFFFF',
                  }}
                >
                  <input
                    type="radio"
                    name="pauseMode"
                    checked={pauseMode === 'after_existing'}
                    onChange={() => setPauseMode('after_existing')}
                    style={{ marginTop: '3px' }}
                  />
                  <div>
                    <strong style={{ display: 'block', fontSize: '12.5px', color: '#1E1915' }}>
                      Pause after existing bookings (Recommended)
                    </strong>
                    <span style={{ fontSize: '11.5px', color: '#6F665D' }}>
                      Honors current upcoming bookings, but blocks any new requests.
                    </span>
                  </div>
                </label>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    padding: '10px',
                    border: '1px solid #E4DED5',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    background: pauseMode === 'cancel_all' ? '#FBEAE9' : '#FFFFFF',
                  }}
                >
                  <input
                    type="radio"
                    name="pauseMode"
                    checked={pauseMode === 'cancel_all'}
                    onChange={() => setPauseMode('cancel_all')}
                    style={{ marginTop: '3px' }}
                  />
                  <div>
                    <strong style={{ display: 'block', fontSize: '12.5px', color: '#B42323' }}>
                      Cancel those bookings and pause immediately
                    </strong>
                    <span style={{ fontSize: '11.5px', color: '#6F665D' }}>
                      Notifies drivers immediately and issues full refunds.
                    </span>
                  </div>
                </label>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowPauseModal(false)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  background: '#FFFFFF',
                  color: '#1E1915',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Keep active
              </button>
              <button
                type="button"
                onClick={handleConfirmPause}
                style={{
                  padding: '8px 18px',
                  borderRadius: '6px',
                  background: chargerStatus === 'ACTIVE' ? '#3A271C' : '#F0A500',
                  color: chargerStatus === 'ACTIVE' ? '#FFFFFF' : '#3A271C',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {chargerStatus === 'ACTIVE' ? 'Confirm Pause' : 'Confirm Resume'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

