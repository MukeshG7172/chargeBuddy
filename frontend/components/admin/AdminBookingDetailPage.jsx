'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  CalendarCheck,
  User,
  Zap,
  MapPin,
  Clock,
  CreditCard,
  AlertOctagon,
  ShieldAlert,
  Ban,
  CheckCircle2,
  FileText,
  AlertTriangle,
} from 'lucide-react'
import {
  mockAdminBookings,
  mockAdminAuditLog,
} from '@/src/mocks/admin'

export default function AdminBookingDetailPage({ bookingId, onShowToast }) {
  const router = useRouter()
  const booking = mockAdminBookings.find((b) => b.id === bookingId) || mockAdminBookings[0]
  const [currentBooking, setCurrentBooking] = useState(booking)

  // Cancel modal state
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [cancelReason, setCancelReason] = useState('Host access denial / No-show')
  const [cancelOtherText, setCancelOtherText] = useState('')
  const [refundChoice, setRefundChoice] = useState('FULL')

  const handleConfirmForceCancel = () => {
    const finalReason = cancelReason === 'Other' ? cancelOtherText : cancelReason
    if (cancelReason === 'Other' && cancelOtherText.trim().length < 10) return

    const auditId = `AUD-${Math.floor(1000 + Math.random() * 9000)}`
    mockAdminAuditLog.unshift({
      id: auditId,
      timestamp: new Date().toISOString(),
      adminName: 'Admin (You)',
      action: 'BOOKING_FORCE_CANCELLED',
      targetEntity: `Booking #${currentBooking.id}`,
      reason: `${finalReason} [Refund: ${refundChoice}]`,
    })

    currentBooking.status = 'Cancelled'
    setCurrentBooking({ ...currentBooking, status: 'Cancelled' })
    setShowCancelModal(false)

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Booking ${currentBooking.id} force-cancelled. ${refundChoice === 'FULL' ? '100% refund credited.' : ''}`,
        auditId,
      })
    }
  }

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
      {/* Back button */}
      <button
        onClick={() => router.push('/admin/bookings')}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          background: 'none',
          border: 'none',
          color: '#6F665D',
          fontSize: '13px',
          fontWeight: 500,
          cursor: 'pointer',
          padding: '0 0 16px 0',
        }}
      >
        <ArrowLeft size={16} /> Back to Bookings ledger
      </button>

      {/* Disputed warning banner if applicable */}
      {currentBooking.isDisputed && (
        <div
          style={{
            background: '#FDE8E8',
            border: '1px solid #9B2C1F',
            borderRadius: '8px',
            padding: '14px 18px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertOctagon size={20} color="#9B2C1F" />
            <div>
              <strong style={{ color: '#9B2C1F', fontSize: '14px' }}>Active Dispute Escalated</strong>
              <div style={{ fontSize: '12px', color: '#6F665D' }}>
                Driver filed dispute alleging charger power interruption. Ticket is under SLA review.
              </div>
            </div>
          </div>
          <button
            onClick={() => router.push('/admin/disputes')}
            style={{
              height: '32px',
              padding: '0 12px',
              borderRadius: '6px',
              border: 'none',
              background: '#9B2C1F',
              color: '#ffffff',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Inspect Dispute Case
          </button>
        </div>
      )}

      {/* Header Card */}
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #E4DED5',
          borderRadius: '8px',
          padding: '24px',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                Booking {currentBooking.id}
              </h1>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  padding: '3px 8px',
                  borderRadius: '4px',
                  background:
                    currentBooking.status === 'Completed'
                      ? '#EBF5EE'
                      : currentBooking.status === 'Charging'
                      ? '#EAF0F6'
                      : currentBooking.status === 'Cancelled'
                      ? '#FDE8E8'
                      : '#FFF4E5',
                  color:
                    currentBooking.status === 'Completed'
                      ? '#2E7D4F'
                      : currentBooking.status === 'Charging'
                      ? '#1A56DB'
                      : currentBooking.status === 'Cancelled'
                      ? '#9B2C1F'
                      : '#9A5B00',
                }}
              >
                {currentBooking.status}
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', fontSize: '13px', color: '#6F665D' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <Clock size={14} /> Slot: {currentBooking.startTime} ({currentBooking.duration || '2 hours'})
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <CreditCard size={14} /> Total: ₹{currentBooking.amount} (Settled via UPI)
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <FileText size={14} /> Gate OTP: <strong>{currentBooking.otp || '5921'}</strong>
              </span>
            </div>
          </div>

          {/* Force Cancel Action */}
          <div>
            {currentBooking.status !== 'Cancelled' && (
              <button
                onClick={() => setShowCancelModal(true)}
                style={{
                  height: '36px',
                  padding: '0 16px',
                  borderRadius: '6px',
                  border: '1px solid #9B2C1F',
                  background: '#ffffff',
                  color: '#9B2C1F',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Ban size={15} /> Force-Cancel Booking
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Driver vs Host Two-Card Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px', marginBottom: '20px' }}>
        {/* Driver Card */}
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>Driver Details</h3>
            <span style={{ fontSize: '11px', fontWeight: 600, background: '#F6F3EE', padding: '2px 8px', borderRadius: '4px' }}>
              DRIVER
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#6F665D' }}>Full Name</span>
              <span style={{ fontWeight: 600 }}>{currentBooking.driverName}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#6F665D' }}>Phone Number</span>
              <span>{currentBooking.driverPhone || '+91 98401 22891'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#6F665D' }}>EV Registered</span>
              <span style={{ fontWeight: 500 }}>Tata Nexon EV MAX (TN-09-CB-1920)</span>
            </div>
          </div>
        </div>

        {/* Host Card */}
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>Host Station</h3>
            <span style={{ fontSize: '11px', fontWeight: 600, background: '#EBF5EE', color: '#2E7D4F', padding: '2px 8px', borderRadius: '4px' }}>
              HOST
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#6F665D' }}>Host Name</span>
              <span style={{ fontWeight: 600 }}>{currentBooking.hostName}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#6F665D' }}>Station Name</span>
              <span style={{ fontWeight: 500 }}>{currentBooking.chargerName}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#6F665D' }}>Location</span>
              <span style={{ color: '#6F665D' }}>Velachery, Chennai</span>
            </div>
          </div>
        </div>
      </div>

      {/* Session Progress Timeline */}
      <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '20px', marginBottom: '20px' }}>
        <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '20px', color: '#1E1915' }}>
          Session Progress & Verification Log
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
          <div style={{ borderLeft: '3px solid #2E7D4F', paddingLeft: '12px' }}>
            <div style={{ fontSize: '11px', color: '#2E7D4F', fontWeight: 600 }}>STEP 1 · COMPLETED</div>
            <div style={{ fontSize: '13px', fontWeight: 600, marginTop: '2px' }}>Slot Booked & Paid</div>
            <div style={{ fontSize: '11px', color: '#6F665D' }}>UPI Transaction Confirmed</div>
          </div>

          <div style={{ borderLeft: '3px solid #2E7D4F', paddingLeft: '12px' }}>
            <div style={{ fontSize: '11px', color: '#2E7D4F', fontWeight: 600 }}>STEP 2 · COMPLETED</div>
            <div style={{ fontSize: '13px', fontWeight: 600, marginTop: '2px' }}>Gate OTP Check-in</div>
            <div style={{ fontSize: '11px', color: '#6F665D' }}>Code 5921 verified by Host</div>
          </div>

          <div style={{ borderLeft: '3px solid #2E7D4F', paddingLeft: '12px' }}>
            <div style={{ fontSize: '11px', color: '#2E7D4F', fontWeight: 600 }}>STEP 3 · COMPLETED</div>
            <div style={{ fontSize: '13px', fontWeight: 600, marginTop: '2px' }}>Power Flow Initiated</div>
            <div style={{ fontSize: '11px', color: '#6F665D' }}>7.4 kW AC Gun locked</div>
          </div>

          <div
            style={{
              borderLeft: `3px solid ${currentBooking.status === 'Completed' ? '#2E7D4F' : '#E4DED5'}`,
              paddingLeft: '12px',
            }}
          >
            <div
              style={{
                fontSize: '11px',
                color: currentBooking.status === 'Completed' ? '#2E7D4F' : '#6F665D',
                fontWeight: 600,
              }}
            >
              STEP 4 · {currentBooking.status === 'Completed' ? 'COMPLETED' : 'IN PROGRESS'}
            </div>
            <div style={{ fontSize: '13px', fontWeight: 600, marginTop: '2px' }}>Settlement & Payout</div>
            <div style={{ fontSize: '11px', color: '#6F665D' }}>Disbursed to Host wallet</div>
          </div>
        </div>
      </div>

      {/* Financial Settlement Breakdown */}
      <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '20px' }}>
        <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px', color: '#1E1915' }}>
          Settlement Breakdown
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
            <span style={{ color: '#6F665D' }}>Energy Base Cost (14.2 kWh @ ₹16/kWh)</span>
            <span style={{ fontWeight: 600 }}>₹227.20</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
            <span style={{ color: '#6F665D' }}>ChargeBuddy Platform Convenience Fee (12%)</span>
            <span style={{ fontWeight: 600 }}>₹27.26</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
            <span style={{ color: '#6F665D' }}>Applicable GST (18%)</span>
            <span style={{ fontWeight: 600 }}>₹4.90</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #E4DED5', padding: '8px 0', fontSize: '14px' }}>
            <span style={{ fontWeight: 600 }}>Total Driver Charge</span>
            <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>₹{currentBooking.amount}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '4px', color: '#2E7D4F' }}>
            <span style={{ fontWeight: 500 }}>Host Net Payout (Direct Bank Transfer)</span>
            <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
              ₹{Math.round(currentBooking.amount * 0.88)}
            </span>
          </div>
        </div>
      </div>

      {/* Force Cancel Modal */}
      {showCancelModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              maxWidth: '520px',
              width: '100%',
              padding: '24px',
              border: '1px solid #E4DED5',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#9B2C1F', marginBottom: '16px' }}>
              <ShieldAlert size={24} />
              <h2 style={{ fontSize: '18px', fontWeight: 600, margin: 0 }}>Force-Cancel Reservation</h2>
            </div>

            <p style={{ fontSize: '14px', color: '#6F665D', lineHeight: 1.5, marginBottom: '16px' }}>
              Are you sure you want to administratively terminate Booking <strong>#{currentBooking.id}</strong>?
            </p>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                Cancellation Reason (Required)
              </label>
              <select
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                style={{
                  width: '100%',
                  height: '38px',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  padding: '0 10px',
                  fontSize: '13px',
                }}
              >
                <option value="Host access denial / No-show">Host access denial / Locked gate / Host no-show</option>
                <option value="Charger hardware failure">Charger hardware error / Tripped breaker</option>
                <option value="Driver requested emergency cancellation">Driver emergency / Vehicle breakdown</option>
                <option value="Dispute resolution">Dispute resolution outcome</option>
                <option value="Other">Other (specify below)</option>
              </select>

              {cancelReason === 'Other' && (
                <div style={{ marginTop: '10px' }}>
                  <textarea
                    rows={3}
                    placeholder="Enter detailed reason (min 10 characters)..."
                    value={cancelOtherText}
                    onChange={(e) => setCancelOtherText(e.target.value)}
                    style={{
                      width: '100%',
                      borderRadius: '6px',
                      border: '1px solid #E4DED5',
                      padding: '8px 10px',
                      fontSize: '13px',
                    }}
                  />
                  {cancelOtherText.trim().length < 10 && (
                    <span style={{ fontSize: '11px', color: '#9B2C1F' }}>
                      Reason must be at least 10 characters.
                    </span>
                  )}
                </div>
              )}
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                Driver Refund Settlement
              </label>
              <div style={{ display: 'flex', gap: '12px' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                  <input
                    type="radio"
                    name="refund"
                    checked={refundChoice === 'FULL'}
                    onChange={() => setRefundChoice('FULL')}
                  />
                  Full 100% Refund (₹{currentBooking.amount})
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                  <input
                    type="radio"
                    name="refund"
                    checked={refundChoice === 'NONE'}
                    onChange={() => setRefundChoice('NONE')}
                  />
                  No Refund (₹0)
                </label>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setShowCancelModal(false)}
                style={{
                  height: '36px',
                  padding: '0 16px',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  background: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Go Back
              </button>
              <button
                onClick={handleConfirmForceCancel}
                disabled={cancelReason === 'Other' && cancelOtherText.trim().length < 10}
                style={{
                  height: '36px',
                  padding: '0 18px',
                  borderRadius: '6px',
                  border: 'none',
                  background: '#9B2C1F',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  opacity: cancelReason === 'Other' && cancelOtherText.trim().length < 10 ? 0.5 : 1,
                }}
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

