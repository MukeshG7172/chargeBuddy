'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  Calendar,
  Share2,
  Printer,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  Clock3,
  HelpCircle,
  ArrowRight,
  ArrowLeft,
  Check,
  Zap,
  AlertTriangle,
  Loader2,
  X,
  Phone,
  RotateCcw,
} from 'lucide-react'
import WebTicketCard from '@/components/ticket/WebTicketCard'
import WebStatusTracker from '@/components/ticket/WebStatusTracker'
import WebBookingSummary from '@/components/ticket/WebBookingSummary'
import { DRIVER_FLOW_STEPS } from '@/views/DriverSectionView'
import { apiGet, apiPost } from '@/lib/api'

export default function TicketView() {
  const router = useRouter()
  const [booking, setBooking] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [cancelReason, setCancelReason] = useState('Change of plans')
  const [isCancelling, setIsCancelling] = useState(false)
  const [toastMessage, setToastMessage] = useState('')

  // Load live booking
  useEffect(() => {
    let isMounted = true
    async function loadBooking() {
      setIsLoading(true)

      let targetId = null
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search)
        targetId = params.get('id') || params.get('bookingId')
      }

      // If ID provided in URL, fetch it
      if (targetId) {
        try {
          const res = await apiGet(`/bookings/${targetId}`)
          const data = res?.data || res
          if (isMounted && data && data.id) {
            setBooking(data)
            setIsLoading(false)
            return
          }
        } catch (err) {
          console.warn('Failed to load booking by ID, trying fallbacks:', err)
        }
      }

      // Check localStorage for latest booking
      if (typeof window !== 'undefined') {
        try {
          const stored = localStorage.getItem('chargebuddy_latest_booking')
          if (stored) {
            const parsed = JSON.parse(stored)
            if (parsed && parsed.id) {
              // Try to refresh from server
              try {
                const refreshed = await apiGet(`/bookings/${parsed.id}`)
                if (isMounted && refreshed?.data?.id) {
                  setBooking(refreshed.data)
                  setIsLoading(false)
                  return
                }
              } catch {}
              if (isMounted) {
                setBooking(parsed)
                setIsLoading(false)
                return
              }
            }
          }
        } catch {}
      }

      // Try fetching driver's latest booking from /bookings/my-bookings
      try {
        const res = await apiGet('/bookings/my-bookings')
        const list = res?.data || res
        if (isMounted && Array.isArray(list) && list.length > 0) {
          setBooking(list[0])
          setIsLoading(false)
          return
        }
      } catch (err) {
        console.warn('Driver has no live bookings or endpoint offline:', err)
      }

      // Fallback sample data if none found
      if (isMounted) {
        setBooking({
          id: 'BK-482917',
          chargerTitle: 'Anna Nagar Home Charger',
          chargerAddress: '12, 4th Cross Street, Anna Nagar West, Chennai - 600040',
          checkinOtp: '482917',
          vehicleMakeModel: 'Tata Nexon EV (TN-09 EV-2041)',
          connectorType: 'TYPE_2',
          powerOutputKw: 7.4,
          startTime: '2026-11-11T10:00:00',
          endTime: '2026-11-11T12:00:00',
          estimatedCost: '187.50',
          hostName: 'Ravi Kumar',
          hostPhone: '+91 98401 23456',
          status: 'CONFIRMED',
        })
        setIsLoading(false)
      }
    }

    loadBooking()
    return () => {
      isMounted = false
    }
  }, [])

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print()
    }
  }

  const handleShare = async () => {
    const code = booking?.checkinOtp || '482917'
    const name = booking?.chargerTitle || 'Charge Buddy Charger'
    if (navigator?.share) {
      try {
        await navigator.share({
          title: 'Charge Buddy Booking Pass',
          text: `Here is my EV charging pass for ${name} (PIN: ${code})`,
          url: window.location.href,
        })
      } catch {}
    } else {
      navigator?.clipboard?.writeText?.(window.location.href)
      setToastMessage('Booking pass link copied to clipboard!')
      setTimeout(() => setToastMessage(''), 3000)
    }
  }

  // Cancel reservation handler
  const handleConfirmCancel = async () => {
    if (!booking?.id) return
    setIsCancelling(true)
    try {
      await apiPost(`/bookings/${booking.id}/cancel`, { reason: cancelReason })
      setBooking((prev) => (prev ? { ...prev, status: 'CANCELLED' } : null))
      setShowCancelModal(false)
      setToastMessage('Booking has been cancelled.')
      setTimeout(() => setToastMessage(''), 3500)
    } catch (err) {
      console.error('Cancel booking failed:', err)
      alert(err.message || 'Failed to cancel booking')
    } finally {
      setIsCancelling(false)
    }
  }

  // Format date window
  const formattedTimeWindow = () => {
    if (!booking?.startTime || !booking?.endTime) {
      return 'Today · 10:00 AM – 12:00 PM'
    }
    try {
      const s = new Date(booking.startTime)
      const e = new Date(booking.endTime)
      const dateStr = s.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' })
      const startStr = s.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
      const endStr = e.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
      return `${dateStr} · ${startStr} – ${endStr}`
    } catch {
      return `${booking.startTime} – ${booking.endTime}`
    }
  }

  if (isLoading) {
    return (
      <div className="booking-web-container" style={{ textAlign: 'center', padding: '80px 20px' }}>
        <Loader2 size={32} className="cb-spin" style={{ margin: '0 auto 12px', color: '#F0A500' }} />
        <h3 style={{ fontSize: '16px', color: '#1E1915' }}>Loading Booking Pass…</h3>
      </div>
    )
  }

  const isConfirmed = booking?.status === 'CONFIRMED' || booking?.status === 'RESCHEDULED'
  const isInProgress = booking?.status === 'IN_PROGRESS' || booking?.status === 'CHARGING'
  const isCancelled = booking?.status === 'CANCELLED'

  return (
    <div className="booking-web-container">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 999,
            background: '#3A271C',
            color: '#FFFFFF',
            padding: '10px 18px',
            borderRadius: '6px',
            fontSize: '13px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          }}
        >
          {toastMessage}
        </div>
      )}

      {/* ── Top Sequential Flow Stepper (Step 3: Ticket Pass) ── */}
      <div className="sequential-flow-bar" style={{ marginBottom: '22px' }}>
        <button
          className="btn-back-to-map"
          onClick={() => router.push('/driver')}
          type="button"
        >
          <ArrowLeft size={14} />
          <span>Back to Live Map</span>
        </button>

        <div className="stepper-progress-track">
          {DRIVER_FLOW_STEPS.map((s, idx) => {
            const isCurrent = s.id === 'ticket'
            const isCompleted = idx < 2 || isInProgress
            return (
              <div
                key={s.id}
                className={`stepper-node ${isCurrent ? 'active' : isCompleted ? 'completed' : ''}`}
                onClick={() => router.push(s.path)}
                role="button"
                tabIndex={0}
              >
                <div className="node-circle">
                  {isCompleted ? <Check size={12} strokeWidth={3} /> : s.step}
                </div>
                <span className="node-label">{s.label}</span>
                {idx < DRIVER_FLOW_STEPS.length - 1 && (
                  <ChevronRight size={13} className="node-arrow" />
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Main Web Page Header */}
      <div className="booking-web-header">
        <div className="header-titles">
          <div className="eyebrow-row">
            <span className="eyebrow-tag">
              {isInProgress ? '⚡ CHARGING IN PROGRESS' : isCancelled ? 'CANCELLED' : 'CONFIRMED RESERVATION · STEP 3 OF 7'}
            </span>
            <span className="slot-id">PASS #{booking?.id || 'CB-PASS'}</span>
          </div>
          <h1>Booking Details & Charging Pass</h1>
          <p>
            Your private EV charging slot is reserved at <strong>{booking?.chargerTitle || 'Community EV Station'}</strong>.
            Show the 6-digit handshake PIN upon arrival to unlock the charging bay.
          </p>
        </div>

        {/* Desktop Header Actions */}
        <div className="header-actions-bar">
          <button
            className="web-action-btn"
            onClick={handleShare}
            type="button"
            title="Share charging pass"
          >
            <Share2 size={15} />
            <span>Share Pass</span>
          </button>
          <button
            className="web-action-btn"
            onClick={handlePrint}
            type="button"
            title="Print charging receipt"
          >
            <Printer size={15} />
            <span>Print Pass</span>
          </button>
          {isInProgress ? (
            <button
              className="web-action-btn primary"
              onClick={() => router.push('/driver/live-session')}
              type="button"
              style={{ background: '#2E7D4F', color: '#FFFFFF' }}
            >
              <Zap size={15} />
              <span>View Active Session →</span>
            </button>
          ) : (
            <button
              className="web-action-btn primary"
              onClick={() => router.push('/driver/live-session')}
              type="button"
              title="Proceed to Step 4"
            >
              <Zap size={15} />
              <span>Simulate Session →</span>
            </button>
          )}
        </div>
      </div>

      {/* Handshake Verified Alert */}
      {isInProgress && (
        <div
          style={{
            background: '#EBF5EE',
            border: '1.5px solid #2E7D4F',
            borderRadius: '8px',
            padding: '16px 20px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          <CheckCircle2 size={24} color="#2E7D4F" flexShrink={0} />
          <div style={{ flex: 1 }}>
            <strong style={{ color: '#2E7D4F', fontSize: '14px', display: 'block', marginBottom: '2px' }}>
              ✓ Handshake OTP Verified by Host!
            </strong>
            <span style={{ fontSize: '12.5px', color: '#1E1915' }}>
              The charger relay is unlocked. Electricity is actively flowing into your EV.
            </span>
          </div>
          <button
            type="button"
            onClick={() => router.push(booking?.id ? `/driver/live-session?bookingId=${booking.id}` : '/driver/live-session')}
            style={{
              padding: '8px 16px',
              borderRadius: '6px',
              background: '#2E7D4F',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Open Live Telemetry
          </button>
        </div>
      )}

      {/* 2-Column Responsive Web Grid */}
      <div className="booking-web-grid">
        {/* Main Column */}
        <div className="booking-main-col">
          {/* Boarding Pass / Ticket Card */}
          <WebTicketCard
            title={booking?.chargerTitle || 'Anna Nagar Community Charger'}
            address={booking?.chargerAddress || 'Anna Nagar West, Chennai'}
            code={booking?.checkinOtp || '482917'}
            vehicle={booking?.vehicleMakeModel || 'Tata Nexon EV (TN-09 EV-2041)'}
            connector={`${booking?.connectorType === 'CCS_2' ? 'CCS2 Fast DC' : 'Type 2 AC'} · ${booking?.powerOutputKw || 7.4} kW`}
            time={formattedTimeWindow()}
            estimate={`₹${booking?.estimatedCost || '187.50'} (Est. reservation)`}
            host={booking?.hostName ? `${booking.hostName} (Host)` : 'Ravi Kumar (Superhost ★ 4.8)'}
            status={booking?.status || 'CONFIRMED'}
          />

          {/* Action Row for Reschedule / Cancel */}
          {!isCancelled && (
            <div style={{ display: 'flex', gap: '10px', marginTop: '16px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => router.push(`/driver/book?chargerId=${booking?.chargerId || ''}`)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  background: '#FFFFFF',
                  color: '#1E1915',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Calendar size={14} />
                <span>Book Another Slot</span>
              </button>

              <button
                type="button"
                onClick={() => setShowCancelModal(true)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '6px',
                  border: '1px solid #F4BDBA',
                  background: '#FFF5F5',
                  color: '#B42323',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <X size={14} />
                <span>Cancel Reservation</span>
              </button>
            </div>
          )}

          {/* Stepper Status Tracker */}
          <WebStatusTracker activeStep={isInProgress ? 3 : 2} />

          {/* Guidelines & Safety Card */}
          <div className="web-guidelines-card">
            <h4>
              <ShieldCheck size={18} />
              <span>Charging Station Community Guidelines</span>
            </h4>
            <div className="guidelines-grid">
              <div>
                <b>Arrival & Parking</b>
                <p>Park strictly inside the host parking bay. Do not block the driveway or gate.</p>
              </div>
              <div>
                <b>6-Digit Handshake PIN</b>
                <p>Present your 6-digit PIN <strong>{booking?.checkinOtp || '482917'}</strong> to the host on arrival to unlock charging.</p>
              </div>
              <div>
                <b>Cable Safety</b>
                <p>Plug in firmly until you hear the mechanical lock click. The unit will verify handshake in 15 seconds.</p>
              </div>
              <div>
                <b>Host Support</b>
                <p>Need assistance with the gate or passcode? Call host directly at {booking?.hostPhone || '+91 98401 23456'}.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar Column */}
        <div className="booking-side-col">
          <WebBookingSummary />
        </div>
      </div>

      {/* ── CANCEL MODAL ─────────────────────────────────────────────────── */}
      {showCancelModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.5)',
            zIndex: 999,
            display: 'grid',
            placeItems: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              width: '420px',
              maxWidth: '100%',
              background: '#FFFFFF',
              borderRadius: '8px',
              padding: '24px',
              border: '1px solid #E4DED5',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <AlertTriangle size={20} color="#B42323" />
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#B42323', margin: 0 }}>
                Cancel Charging Reservation?
              </h3>
            </div>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '0 0 16px', lineHeight: 1.4 }}>
              Are you sure you want to cancel your reserved slot at <strong>{booking?.chargerTitle}</strong>?
              The host will be notified and the slot will be released back to the community.
            </p>
            <label style={{ fontSize: '12px', fontWeight: 700, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
              Cancellation Reason
            </label>
            <select
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: '6px',
                border: '1px solid #E4DED5',
                fontSize: '13px',
                marginBottom: '20px',
                outline: 'none',
              }}
            >
              <option value="Change of plans">Change of plans</option>
              <option value="Found alternative charger">Found alternative charger</option>
              <option value="Vehicle delayed or rerouted">Vehicle delayed or rerouted</option>
              <option value="Host requested cancellation">Host requested cancellation</option>
              <option value="Other">Other</option>
            </select>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  background: '#FFFFFF',
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                Keep Reservation
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={handleConfirmCancel}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  background: '#B42323',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: isCancelling ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                {isCancelling && <Loader2 size={13} className="cb-spin" />}
                <span>Confirm Cancellation</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
