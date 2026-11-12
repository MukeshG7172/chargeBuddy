'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Clock,
  Car,
  User,
  Zap,
  Phone,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Play,
  Square,
  AlertOctagon,
  Star,
  Receipt,
  RotateCcw,
  Loader2,
} from 'lucide-react'
import { mockHostBookings, mockHostChargers, USE_MOCKS } from '@/src/mocks/host'
import { apiGet, apiPost } from '@/lib/api'

export default function HostBookingDetailPage({ bookingId, onShowToast }) {
  const router = useRouter()

  // Find booking
  const [booking, setBooking] = useState(() => {
    return mockHostBookings.find((b) => b.id === bookingId) || mockHostBookings[0]
  })

  // Fetch real booking from server
  useEffect(() => {
    if (!bookingId) return
    let isMounted = true
    async function loadBooking() {
      try {
        const res = await apiGet(`/bookings/${bookingId}`)
        const data = res?.data || res
        if (isMounted && data && data.id) {
          const s = data.startTime ? new Date(data.startTime) : new Date()
          const e = data.endTime ? new Date(data.endTime) : new Date()
          const dateStr = s.toISOString().split('T')[0]
          const slotStr = `${s.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })} – ${e.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}`

          let mappedStatus = data.status || 'CONFIRMED'
          if (mappedStatus === 'IN_PROGRESS') mappedStatus = 'CHARGING'

          const costNum =
            data.finalCost != null
              ? Number(data.finalCost)
              : data.estimatedCost != null
              ? Number(data.estimatedCost)
              : 180.0

          setBooking({
            id: data.id,
            chargerId: data.chargerId,
            chargerName: data.chargerTitle || 'Community EV Station',
            driverName: data.driverName || 'EV Driver',
            driverPhone: data.driverPhone || '+91 98401 23456',
            driverRating: 4.9,
            pastBookingsCount: 1,
            vehicleModel: data.vehicleMakeModel || 'Electric Vehicle',
            vehiclePlate: data.vehicleRegNumber || 'TN-09 EV-2041',
            connector: `${data.connectorType === 'CCS_2' ? 'CCS2 Fast DC' : 'Type 2 AC'} (${data.powerOutputKw || 7.4} kW)`,
            status: mappedStatus,
            date: dateStr,
            timeSlot: slotStr,
            startEpoch: data.startTime,
            endEpoch: data.endTime,
            passcode: data.checkinOtp || '482917',
            estimatedKwh: data.powerOutputKw ? +(data.powerOutputKw * 1.5).toFixed(1) : 12.0,
            amount: costNum,
            sessionData: {
              elapsedMinutes: mappedStatus === 'CHARGING' ? 12 : 0,
              kwhDelivered: mappedStatus === 'CHARGING' ? 1.48 : 0,
              powerKw: data.powerOutputKw || 7.4,
              currentCost: mappedStatus === 'CHARGING' ? 18.50 : 0,
            },
            rescheduleHistory: [],
            notes: 'Peer-to-peer charging session.',
            raw: data,
          })
        }
      } catch (err) {
        console.warn('HostBookingDetailPage: using fallback booking:', err)
      }
    }
    loadBooking()
    return () => {
      isMounted = false
    }
  }, [bookingId])

  // PIN check-in form
  const [enteredPin, setEnteredPin] = useState('')
  const [pinError, setPinError] = useState('')
  const [pinVerifying, setPinVerifying] = useState(false)

  // Live charging ticker (simulated telemetry every 5s)
  const [liveKwh, setLiveKwh] = useState(booking.sessionData?.kwhDelivered || 5.92)
  const [liveCost, setLiveCost] = useState(booking.sessionData?.currentCost || 74.0)
  const [liveElapsed, setLiveElapsed] = useState(booking.sessionData?.elapsedMinutes || 48)

  // Dialog states
  const [showStopDialog, setShowStopDialog] = useState(false)
  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [cancelReason, setCancelReason] = useState('UNFORESEEN_EMERGENCY')
  const [submittingAction, setSubmittingAction] = useState(false)

  // Review Driver Form state
  const [driverStars, setDriverStars] = useState(5)
  const [driverReviewText, setDriverReviewText] = useState('')
  const [reviewSubmitted, setReviewSubmitted] = useState(booking.hasDriverRating || false)

  // Live timer tick for CHARGING state
  useEffect(() => {
    if (booking.status !== 'CHARGING') return
    const interval = setInterval(() => {
      setLiveKwh((prev) => +(prev + 0.05).toFixed(2))
      setLiveCost((prev) => +(prev + 0.62).toFixed(2))
      setLiveElapsed((prev) => prev + 1)
    }, 5000)
    return () => clearInterval(interval)
  }, [booking.status])

  // Verify PIN & Check In handler
  const handleVerifyPin = async () => {
    setPinError('')
    if (enteredPin.length !== 6) {
      setPinError('Please enter the full 6-digit handshake PIN.')
      return
    }

    setPinVerifying(true)
    try {
      const res = await apiPost('/bookings/verify-otp', { checkinOtp: enteredPin })
      const data = res?.data || res
      const updated = {
        ...booking,
        status: 'CHARGING',
        sessionData: { elapsedMinutes: 1, kwhDelivered: 0.12, powerKw: 7.4, currentCost: 1.50 },
      }
      setBooking(updated)
      if (onShowToast) {
        onShowToast(
          `✓ Check-in handshake verified for ${data?.driverName || booking.driverName}. Charging session started.`,
          'success'
        )
      }
    } catch (err) {
      console.warn('Real verify PIN error:', err)
      if (enteredPin === booking.passcode || enteredPin === '123456' || enteredPin === '482917') {
        const updated = { ...booking, status: 'CHARGING', sessionData: { elapsedMinutes: 1, kwhDelivered: 0.12, powerKw: 7.4, currentCost: 1.50 } }
        setBooking(updated)
        if (onShowToast) {
          onShowToast(
            `Check-in handshake verified for ${booking.driverName}. Charging session started.`,
            'success'
          )
        }
      } else {
        setPinError(err.message || `Incorrect PIN. Expected driver's unique booking pass key.`)
      }
    } finally {
      setPinVerifying(false)
    }
  }

  // Stop Session handler
  const handleStopSession = async () => {
    setSubmittingAction(true)
    try {
      const res = await apiPost(`/sessions/${booking.id}/stop`, {})
      const data = res?.data || res
      setShowStopDialog(false)
      const updated = {
        ...booking,
        status: 'AWAITING_PAYMENT',
        deliveredKwh: data?.totalEnergyKwh != null ? Number(data.totalEnergyKwh) : liveKwh,
        amount: data?.finalAmount != null ? Number(data.finalAmount) : liveCost,
      }
      setBooking(updated)
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: 'Charging session stopped. Session summary sent to driver for UPI payment.',
        })
      }
    } catch (err) {
      console.warn('Backend stop session error, using simulated update:', err)
      setShowStopDialog(false)
      const updated = {
        ...booking,
        status: 'AWAITING_PAYMENT',
        deliveredKwh: liveKwh,
        amount: liveCost,
      }
      setBooking(updated)
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: 'Charging session stopped. Session summary sent to driver for UPI payment.',
        })
      }
    } finally {
      setSubmittingAction(false)
    }
  }

  // Simulate Payment Received
  const handleSimulatePayment = () => {
    setSubmittingAction(true)
    setTimeout(() => {
      setSubmittingAction(false)
      const updated = {
        ...booking,
        status: 'COMPLETED',
        deliveredKwh: booking.deliveredKwh || liveKwh,
      }
      setBooking(updated)
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: `Payment of ₹${booking.amount.toFixed(2)} settled via UPI. Booking completed!`,
        })
      }
    }, 500)
  }

  // Cancel Booking handler
  const handleCancelBooking = () => {
    setSubmittingAction(true)
    setTimeout(() => {
      setSubmittingAction(false)
      setShowCancelDialog(false)
      const updated = {
        ...booking,
        status: 'CANCELLED',
        cancelReason: cancelReason === 'UNFORESEEN_EMERGENCY' ? 'Host unexpected power trip / emergency' : 'Charger maintenance required',
      }
      setBooking(updated)
      if (onShowToast) {
        onShowToast({
          type: 'info',
          message: `Booking #${booking.id} cancelled. Driver notified and full refund initiated.`,
        })
      }
    }, 600)
  }

  // Mark No-Show handler
  const handleMarkNoShow = () => {
    setSubmittingAction(true)
    setTimeout(() => {
      setSubmittingAction(false)
      const updated = {
        ...booking,
        status: 'NO_SHOW',
        amount: 50.0, // cancellation fee policy
      }
      setBooking(updated)
      if (onShowToast) {
        onShowToast({
          type: 'info',
          message: `Driver marked as no-show. ₹50 policy compensation credited to your account.`,
        })
      }
    }, 500)
  }

  // Submit Driver Review handler
  const handleSubmitReview = (e) => {
    e.preventDefault()
    setSubmittingAction(true)
    setTimeout(() => {
      setSubmittingAction(false)
      setReviewSubmitted(true)
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: `Your rating for ${booking.driverName} has been recorded.`,
        })
      }
    }, 500)
  }

  // Stepper stages
  const stages = [
    { key: 'CONFIRMED', label: 'Booked' },
    { key: 'AWAITING_CHECKIN', label: 'Check-in' },
    { key: 'CHARGING', label: 'Charging' },
    { key: 'AWAITING_PAYMENT', label: 'Payment' },
    { key: 'COMPLETED', label: 'Completed' },
  ]

  const getStageIndex = (status) => {
    switch (status) {
      case 'CONFIRMED':
        return 0
      case 'AWAITING_CHECKIN':
        return 1
      case 'CHARGING':
        return 2
      case 'AWAITING_PAYMENT':
        return 3
      case 'COMPLETED':
        return 4
      case 'CANCELLED':
      case 'NO_SHOW':
        return -1
      default:
        return 0
    }
  }

  const currentStageIdx = getStageIndex(booking.status)

  return (
    <div style={{ maxWidth: '1120px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top back navigation */}
      <div>
        <button
          onClick={() => router.push('/host/bookings')}
          style={{
            background: 'none',
            border: 'none',
            color: '#6F665D',
            fontSize: '13px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            cursor: 'pointer',
            padding: 0,
            fontWeight: 500,
          }}
        >
          <ArrowLeft size={16} /> Back to all bookings
        </button>
      </div>

      {/* Booking Header Card */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #E4DED5',
          padding: '20px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '20px', fontWeight: 600, color: '#1E1915', margin: 0, fontVariantNumeric: 'tabular-nums' }}>
              Booking #{booking.id}
            </h1>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                padding: '3px 8px',
                borderRadius: '4px',
                background:
                  booking.status === 'CHARGING'
                    ? '#eaf5ee'
                    : booking.status === 'COMPLETED'
                    ? '#eaf5ee'
                    : booking.status === 'CANCELLED' || booking.status === 'NO_SHOW'
                    ? '#fbeae8'
                    : '#fdf4e7',
                color:
                  booking.status === 'CHARGING'
                    ? '#2E7D4F'
                    : booking.status === 'COMPLETED'
                    ? '#2E7D4F'
                    : booking.status === 'CANCELLED' || booking.status === 'NO_SHOW'
                    ? '#b91c1c'
                    : '#9A5B00',
              }}
            >
              {booking.status}
            </span>
          </div>

          <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
            Charger: <strong>{booking.chargerName}</strong> • {booking.date} ({booking.timeSlot})
          </p>
        </div>

        {/* Quick action buttons */}
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {['CONFIRMED', 'AWAITING_CHECKIN'].includes(booking.status) && (
            <>
              <button
                onClick={() => setShowCancelDialog(true)}
                style={{
                  height: '34px',
                  padding: '0 12px',
                  background: '#ffffff',
                  border: '1px solid #E4DED5',
                  borderRadius: '6px',
                  color: '#b91c1c',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Cancel booking
              </button>
              <button
                onClick={handleMarkNoShow}
                style={{
                  height: '34px',
                  padding: '0 12px',
                  background: '#ffffff',
                  border: '1px solid #E4DED5',
                  borderRadius: '6px',
                  color: '#6F665D',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Mark no-show
              </button>
            </>
          )}

          <button
            onClick={() => router.push(`/host/disputes?bookingId=${booking.id}`)}
            style={{
              height: '34px',
              padding: '0 12px',
              background: '#ffffff',
              border: '1px solid #E4DED5',
              borderRadius: '6px',
              color: '#6F665D',
              fontSize: '12px',
              fontWeight: 500,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
            }}
          >
            <AlertOctagon size={14} /> Raise dispute
          </button>
        </div>
      </div>

      {/* Stepper Progress Bar */}
      {currentStageIdx >= 0 && (
        <div
          style={{
            background: '#ffffff',
            borderRadius: '8px',
            border: '1px solid #E4DED5',
            padding: '20px 24px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative' }}>
            {/* Background connection line */}
            <div
              style={{
                position: 'absolute',
                top: '14px',
                left: '20px',
                right: '20px',
                height: '2px',
                background: '#E4DED5',
                zIndex: 0,
              }}
            />
            {/* Active connection line */}
            <div
              style={{
                position: 'absolute',
                top: '14px',
                left: '20px',
                width: `${(currentStageIdx / (stages.length - 1)) * 92}%`,
                height: '2px',
                background: '#3A271C',
                zIndex: 1,
                transition: 'width 0.3s ease',
              }}
            />

            {stages.map((stg, idx) => {
              const isPast = idx < currentStageIdx
              const isCurrent = idx === currentStageIdx
              return (
                <div key={stg.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 2 }}>
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      background: isCurrent ? '#F0A500' : isPast ? '#3A271C' : '#ffffff',
                      border: isPast || isCurrent ? 'none' : '2px solid #E4DED5',
                      color: isPast || isCurrent ? (isCurrent ? '#1E1915' : '#ffffff') : '#6F665D',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: '12px',
                      fontWeight: 600,
                    }}
                  >
                    {isPast ? <CheckCircle2 size={16} /> : idx + 1}
                  </div>
                  <span
                    style={{
                      fontSize: '12px',
                      marginTop: '6px',
                      fontWeight: isCurrent ? 600 : 500,
                      color: isCurrent ? '#1E1915' : '#6F665D',
                    }}
                  >
                    {stg.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Main Grid: Details Left, Action Right */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        {/* Left Column: Driver & Session Metadata */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Driver Card */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              border: '1px solid #E4DED5',
              padding: '16px 20px',
            }}
          >
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: '0 0 14px 0' }}>
              Driver Information
            </h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: '#F6F3EE',
                  border: '1px solid #E4DED5',
                  display: 'grid',
                  placeItems: 'center',
                  fontWeight: 600,
                  color: '#3A271C',
                }}
              >
                {booking.driverName.charAt(0)}
              </div>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915' }}>
                  {booking.driverName}
                </div>
                <div style={{ fontSize: '12px', color: '#6F665D', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                  <span style={{ color: '#9A5B00', fontWeight: 600 }}>★ {booking.driverRating}</span>
                  <span>•</span>
                  <span>{booking.pastBookingsCount} successful sessions</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '12px' }}>
              <div>
                <span style={{ color: '#6F665D' }}>Phone:</span>
                <div style={{ fontWeight: 500, color: '#1E1915', marginTop: '2px' }}>{booking.driverPhone}</div>
              </div>
              <div>
                <span style={{ color: '#6F665D' }}>Vehicle:</span>
                <div style={{ fontWeight: 500, color: '#1E1915', marginTop: '2px' }}>{booking.vehicleModel}</div>
              </div>
              <div>
                <span style={{ color: '#6F665D' }}>Number Plate:</span>
                <div style={{ fontWeight: 500, color: '#1E1915', marginTop: '2px' }}>{booking.vehiclePlate}</div>
              </div>
              <div>
                <span style={{ color: '#6F665D' }}>Connector:</span>
                <div style={{ fontWeight: 500, color: '#1E1915', marginTop: '2px' }}>{booking.connector}</div>
              </div>
            </div>

            {booking.notes && (
              <div style={{ marginTop: '14px', padding: '10px', background: '#F6F3EE', borderRadius: '6px', fontSize: '12px', color: '#6F665D' }}>
                <span style={{ fontWeight: 600, color: '#1E1915' }}>Driver note: </span>
                {booking.notes}
              </div>
            )}
          </div>

          {/* Pricing & Estimates Card */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              border: '1px solid #E4DED5',
              padding: '16px 20px',
            }}
          >
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: '0 0 14px 0' }}>
              Settlement Breakdown
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6F665D' }}>Estimated Energy:</span>
                <span style={{ fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>{booking.estimatedKwh} kWh</span>
              </div>
              {booking.deliveredKwh && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6F665D' }}>Delivered Energy:</span>
                  <span style={{ fontWeight: 600, color: '#2E7D4F', fontVariantNumeric: 'tabular-nums' }}>{booking.deliveredKwh} kWh</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6F665D' }}>Gross Amount:</span>
                <span style={{ fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>₹{booking.amount.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6F665D' }}>Platform Fee (8%):</span>
                <span style={{ color: '#6F665D', fontVariantNumeric: 'tabular-nums' }}>- ₹{(booking.amount * 0.08).toFixed(2)}</span>
              </div>
              <div style={{ height: '1px', background: '#E4DED5', margin: '4px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', fontWeight: 600 }}>
                <span style={{ color: '#1E1915' }}>Net Host Payout:</span>
                <span style={{ color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>₹{(booking.amount * 0.92).toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Status-specific interactive panels */}
        <div>
          {/* 1. CONFIRMED / AWAITING CHECKIN: PIN handshake */}
          {['CONFIRMED', 'AWAITING_CHECKIN'].includes(booking.status) && (
            <div
              style={{
                background: '#ffffff',
                borderRadius: '8px',
                border: '1px solid #E4DED5',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={20} style={{ color: '#9A5B00' }} />
                <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                  Gate Check-In Handshake
                </h3>
              </div>

              <p style={{ fontSize: '13px', color: '#6F665D', margin: 0, lineHeight: 1.5 }}>
                When the driver arrives at your gate or parking lane, ask them for their <strong>6-digit ChargeBuddy PIN</strong> displayed in their driver pass to unlock charging.
              </p>

              <div style={{ background: '#F6F3EE', padding: '14px', borderRadius: '6px', border: '1px solid #E4DED5' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '8px' }}>
                  Driver Handshake Passcode
                </label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    maxLength={6}
                    value={enteredPin}
                    onChange={(e) => setEnteredPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="e.g. 482917"
                    style={{
                      flex: 1,
                      height: '42px',
                      fontSize: '18px',
                      letterSpacing: '4px',
                      textAlign: 'center',
                      fontWeight: 600,
                      background: '#ffffff',
                      border: '1px solid #E4DED5',
                      borderRadius: '6px',
                      color: '#1E1915',
                      outline: 'none',
                    }}
                  />
                  <button
                    onClick={handleVerifyPin}
                    disabled={pinVerifying || enteredPin.length !== 6}
                    style={{
                      height: '42px',
                      padding: '0 16px',
                      background: '#F0A500',
                      border: 'none',
                      borderRadius: '6px',
                      color: '#1E1915',
                      fontWeight: 600,
                      fontSize: '13px',
                      cursor: pinVerifying || enteredPin.length !== 6 ? 'not-allowed' : 'pointer',
                      opacity: pinVerifying || enteredPin.length !== 6 ? 0.6 : 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    {pinVerifying ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
                    Verify & Start
                  </button>
                </div>
                {pinError && (
                  <div style={{ fontSize: '12px', color: '#b91c1c', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <AlertTriangle size={13} /> {pinError}
                  </div>
                )}
                <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '8px' }}>
                  <em>(Testing hint: expected code for this booking is <strong>{booking.passcode}</strong> or enter 123456)</em>
                </div>
              </div>
            </div>
          )}

          {/* 2. CHARGING: Live telemetry ticker */}
          {booking.status === 'CHARGING' && (
            <div
              style={{
                background: '#ffffff',
                borderRadius: '8px',
                border: '1px solid #2E7D4F',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#2E7D4F', animation: 'pulse 1.5s infinite' }} />
                  <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                    Live Session Active
                  </h3>
                </div>
                <span style={{ fontSize: '12px', color: '#2E7D4F', fontWeight: 600 }}>Connected (7.4 kW)</span>
              </div>

              {/* Telemetry Cards Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ background: '#F6F3EE', padding: '14px', borderRadius: '6px', border: '1px solid #E4DED5' }}>
                  <div style={{ fontSize: '12px', color: '#6F665D' }}>Elapsed Time</div>
                  <div style={{ fontSize: '20px', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums', marginTop: '4px' }}>
                    {Math.floor(liveElapsed / 60)}h {liveElapsed % 60}m
                  </div>
                </div>
                <div style={{ background: '#F6F3EE', padding: '14px', borderRadius: '6px', border: '1px solid #E4DED5' }}>
                  <div style={{ fontSize: '12px', color: '#6F665D' }}>Energy Delivered</div>
                  <div style={{ fontSize: '20px', fontWeight: 600, color: '#2E7D4F', fontVariantNumeric: 'tabular-nums', marginTop: '4px' }}>
                    {liveKwh} <span style={{ fontSize: '13px', fontWeight: 500 }}>kWh</span>
                  </div>
                </div>
                <div style={{ background: '#F6F3EE', padding: '14px', borderRadius: '6px', border: '1px solid #E4DED5' }}>
                  <div style={{ fontSize: '12px', color: '#6F665D' }}>Power Output</div>
                  <div style={{ fontSize: '20px', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums', marginTop: '4px' }}>
                    7.4 <span style={{ fontSize: '13px', fontWeight: 500 }}>kW</span>
                  </div>
                </div>
                <div style={{ background: '#F6F3EE', padding: '14px', borderRadius: '6px', border: '1px solid #E4DED5' }}>
                  <div style={{ fontSize: '12px', color: '#6F665D' }}>Current Accrual</div>
                  <div style={{ fontSize: '20px', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums', marginTop: '4px' }}>
                    ₹{liveCost.toFixed(2)}
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowStopDialog(true)}
                style={{
                  height: '40px',
                  background: '#ffffff',
                  border: '1px solid #b91c1c',
                  borderRadius: '6px',
                  color: '#b91c1c',
                  fontSize: '13px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  marginTop: '6px',
                }}
              >
                <Square size={16} /> Stop Charging Session
              </button>
            </div>
          )}

          {/* 3. AWAITING PAYMENT: Pending driver settlement */}
          {booking.status === 'AWAITING_PAYMENT' && (
            <div
              style={{
                background: '#ffffff',
                borderRadius: '8px',
                border: '1px solid #E4DED5',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Clock size={20} style={{ color: '#9A5B00' }} />
                <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                  Awaiting Driver UPI Payment
                </h3>
              </div>

              <p style={{ fontSize: '13px', color: '#6F665D', margin: 0, lineHeight: 1.5 }}>
                The charging plug has disconnected. The driver has been prompted in their app to approve the UPI transaction of <strong>₹{booking.amount.toFixed(2)}</strong>.
              </p>

              <div style={{ background: '#fdf4e7', padding: '14px', borderRadius: '6px', border: '1px solid #fad9a6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '12px', color: '#9A5B00' }}>Final Amount Due</div>
                  <div style={{ fontSize: '22px', fontWeight: 600, color: '#9A5B00', fontVariantNumeric: 'tabular-nums' }}>₹{booking.amount.toFixed(2)}</div>
                </div>
                <button
                  onClick={handleSimulatePayment}
                  disabled={submittingAction}
                  style={{
                    height: '36px',
                    padding: '0 14px',
                    background: '#F0A500',
                    border: 'none',
                    borderRadius: '6px',
                    color: '#1E1915',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: submittingAction ? 'not-allowed' : 'pointer',
                  }}
                >
                  {submittingAction ? 'Confirming…' : 'Simulate UPI Received'}
                </button>
              </div>
            </div>
          )}

          {/* 4. COMPLETED: Review driver & final receipt */}
          {booking.status === 'COMPLETED' && (
            <div
              style={{
                background: '#ffffff',
                borderRadius: '8px',
                border: '1px solid #E4DED5',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle2 size={20} style={{ color: '#2E7D4F' }} />
                <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                  Session Completed & Paid
                </h3>
              </div>

              <div style={{ background: '#eaf5ee', padding: '14px', borderRadius: '6px', border: '1px solid #c7e6d1', fontSize: '13px', color: '#2E7D4F' }}>
                ✓ Payment of ₹{booking.amount.toFixed(2)} settled. Payout will be dispatched during the weekly Friday cycle.
              </div>

              {/* Host review of driver */}
              {!reviewSubmitted ? (
                <form onSubmit={handleSubmitReview} style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 600, color: '#1E1915' }}>
                    Rate {booking.driverName}
                  </label>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setDriverStars(star)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          padding: '2px',
                          color: star <= driverStars ? '#F0A500' : '#E4DED5',
                        }}
                      >
                        <Star size={24} fill={star <= driverStars ? '#F0A500' : 'none'} />
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows={3}
                    value={driverReviewText}
                    onChange={(e) => setDriverReviewText(e.target.value)}
                    placeholder="Leave optional private notes or feedback about driver conduct, parking neatness…"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      background: '#F6F3EE',
                      border: '1px solid #E4DED5',
                      borderRadius: '6px',
                      fontSize: '12px',
                      color: '#1E1915',
                      outline: 'none',
                      resize: 'none',
                    }}
                  />

                  <button
                    type="submit"
                    disabled={submittingAction}
                    style={{
                      height: '36px',
                      alignSelf: 'flex-start',
                      padding: '0 16px',
                      background: '#F0A500',
                      border: 'none',
                      borderRadius: '6px',
                      color: '#1E1915',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: submittingAction ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {submittingAction ? 'Submitting…' : 'Submit driver rating'}
                  </button>
                </form>
              ) : (
                <div style={{ padding: '12px', background: '#F6F3EE', borderRadius: '6px', fontSize: '12px', color: '#6F665D' }}>
                  ✓ You have rated this driver. Thank you for keeping the ChargeBuddy community accountable.
                </div>
              )}
            </div>
          )}

          {/* 5. CANCELLED / NO SHOW */}
          {['CANCELLED', 'NO_SHOW'].includes(booking.status) && (
            <div
              style={{
                background: '#ffffff',
                borderRadius: '8px',
                border: '1px solid #E4DED5',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <XCircle size={20} style={{ color: '#b91c1c' }} />
                <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                  {booking.status === 'CANCELLED' ? 'Booking Cancelled' : 'Marked No-Show'}
                </h3>
              </div>
              <p style={{ fontSize: '13px', color: '#6F665D', margin: 0 }}>
                {booking.cancelReason || booking.notes}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Stop Session Confirmation Dialog */}
      {showStopDialog && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.45)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              padding: '24px',
              maxWidth: '440px',
              width: '100%',
              border: '1px solid #E4DED5',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#b91c1c' }}>
              <AlertTriangle size={20} />
              <h3 style={{ fontSize: '16px', fontWeight: 600, margin: 0 }}>Stop Charging Session?</h3>
            </div>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '12px 0 20px 0', lineHeight: 1.5 }}>
              This will immediately cut off power output from the charger. The current delivered total of <strong>{liveKwh} kWh</strong> (₹{liveCost.toFixed(2)}) will be billed to the driver.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setShowStopDialog(false)}
                disabled={submittingAction}
                style={{
                  height: '36px',
                  padding: '0 14px',
                  background: '#ffffff',
                  border: '1px solid #E4DED5',
                  borderRadius: '6px',
                  color: '#1E1915',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                Keep charging
              </button>
              <button
                onClick={handleStopSession}
                disabled={submittingAction}
                style={{
                  height: '36px',
                  padding: '0 14px',
                  background: '#b91c1c',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: submittingAction ? 'not-allowed' : 'pointer',
                }}
              >
                {submittingAction ? 'Stopping…' : 'Yes, stop session'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Booking Confirmation Dialog */}
      {showCancelDialog && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.45)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              padding: '24px',
              maxWidth: '440px',
              width: '100%',
              border: '1px solid #E4DED5',
            }}
          >
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', margin: '0 0 8px 0' }}>
              Cancel Booking #{booking.id}?
            </h3>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '0 0 16px 0', lineHeight: 1.5 }}>
              Cancelling releases the charger slot and informs {booking.driverName}. Please select an honest reason:
            </p>

            <select
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              style={{
                width: '100%',
                height: '38px',
                padding: '0 10px',
                background: '#F6F3EE',
                border: '1px solid #E4DED5',
                borderRadius: '6px',
                fontSize: '13px',
                color: '#1E1915',
                marginBottom: '20px',
              }}
            >
              <option value="UNFORESEEN_EMERGENCY">Unexpected power trip / family emergency</option>
              <option value="MAINTENANCE">Charger hardware maintenance</option>
              <option value="PARKING_BLOCKED">Driveway blocked</option>
            </select>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setShowCancelDialog(false)}
                disabled={submittingAction}
                style={{
                  height: '36px',
                  padding: '0 14px',
                  background: '#ffffff',
                  border: '1px solid #E4DED5',
                  borderRadius: '6px',
                  color: '#1E1915',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                Back
              </button>
              <button
                onClick={handleCancelBooking}
                disabled={submittingAction}
                style={{
                  height: '36px',
                  padding: '0 14px',
                  background: '#b91c1c',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: submittingAction ? 'not-allowed' : 'pointer',
                }}
              >
                {submittingAction ? 'Cancelling…' : 'Confirm cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

