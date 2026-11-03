'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  AlertOctagon,
  CheckCircle2,
  Clock,
  User,
  ShieldCheck,
  AlertTriangle,
  FileText,
  DollarSign,
  Image as ImageIcon,
} from 'lucide-react'
import {
  mockAdminDisputes,
  mockAdminAuditLog,
} from '@/src/mocks/admin'

export default function AdminDisputeDetailPage({ disputeId, onShowToast }) {
  const router = useRouter()
  const dispute = mockAdminDisputes.find((d) => d.id === disputeId) || mockAdminDisputes[0]
  const [currentDispute, setCurrentDispute] = useState(dispute)

  // Resolution state
  const [outcome, setOutcome] = useState('FULL_DRIVER')
  const [driverRefundAmount, setDriverRefundAmount] = useState(currentDispute.amountInDispute || 340)
  const [hostPayoutAmount, setHostPayoutAmount] = useState(0)
  const [warnDriver, setWarnDriver] = useState(false)
  const [warnHost, setWarnHost] = useState(false)
  const [resolutionNotes, setResolutionNotes] = useState('')

  const handleOutcomeChange = (newOutcome) => {
    setOutcome(newOutcome)
    const total = currentDispute.amountInDispute || 340
    if (newOutcome === 'FULL_DRIVER') {
      setDriverRefundAmount(total)
      setHostPayoutAmount(0)
    } else if (newOutcome === 'UPHOLD_HOST') {
      setDriverRefundAmount(0)
      setHostPayoutAmount(total)
    } else if (newOutcome === 'SPLIT_50_50') {
      const half = Math.round(total / 2)
      setDriverRefundAmount(half)
      setHostPayoutAmount(total - half)
    }
  }

  const handleResolve = () => {
    if (resolutionNotes.trim().length < 10) return

    const auditId = `AUD-${Math.floor(1000 + Math.random() * 9000)}`
    mockAdminAuditLog.unshift({
      id: auditId,
      timestamp: new Date().toISOString(),
      adminName: 'Admin (You)',
      action: 'DISPUTE_RESOLVED',
      targetEntity: `Dispute #${currentDispute.id} (${currentDispute.bookingId})`,
      reason: `Outcome: ${outcome}. Driver refund: ₹${driverRefundAmount}, Host payout: ₹${hostPayoutAmount}. Warning flags: [Driver: ${warnDriver}, Host: ${warnHost}]. Note: ${resolutionNotes}`,
    })

    currentDispute.status = 'Resolved'
    currentDispute.resolutionNotes = resolutionNotes
    setCurrentDispute({ ...currentDispute, status: 'Resolved' })

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Dispute ${currentDispute.id} settled successfully`,
        auditId,
      })
    }
  }

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
      {/* Back button */}
      <button
        onClick={() => router.push('/admin/disputes')}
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
        <ArrowLeft size={16} /> Back to Disputes board
      </button>

      {/* Header */}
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
                Dispute {currentDispute.id}
              </h1>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  padding: '3px 8px',
                  borderRadius: '4px',
                  background: currentDispute.status === 'Resolved' ? '#EBF5EE' : '#FFF4E5',
                  color: currentDispute.status === 'Resolved' ? '#2E7D4F' : '#9A5B00',
                }}
              >
                {currentDispute.status}
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', fontSize: '13px', color: '#6F665D' }}>
              <span>
                Booking Ref: <strong style={{ color: '#3A271C' }}>{currentDispute.bookingId}</strong>
              </span>
              <span>
                Category: <strong>{currentDispute.category}</strong>
              </span>
              <span>
                Amount in Escrow: <strong style={{ color: '#1E1915' }}>₹{currentDispute.amountInDispute || 340}</strong>
              </span>
              <span>
                Opened: {new Date(currentDispute.openedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Two-column layout: Claims / Evidence vs Resolution Console */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)', gap: '20px' }}>
        {/* Left: Statements and Evidence */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Driver Statement */}
          <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <User size={16} color="#6F665D" />
                <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                  Driver Claim — {currentDispute.driverName}
                </h3>
              </div>
              <span style={{ fontSize: '11px', color: '#6F665D' }}>Complainant</span>
            </div>
            <p style={{ fontSize: '13px', color: '#1E1915', lineHeight: 1.5, background: '#F6F3EE', padding: '12px', borderRadius: '6px', margin: '0 0 12px 0' }}>
              {currentDispute.driverStatement ||
                `"I reached the host location on time at 14:00. The charger gun was inserted but the MCB kept tripping every 3 minutes. The host told me his main phase had a low voltage issue and advised me to leave. I only received 1.2 kWh but was billed for the entire 2 hours."`}
            </p>

            {/* Evidence Image Attachment */}
            <div>
              <div style={{ fontSize: '12px', fontWeight: 600, color: '#6F665D', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <ImageIcon size={14} /> Attached Evidence (Meter Display Photo):
              </div>
              <div
                style={{
                  width: '180px',
                  height: '110px',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  overflow: 'hidden',
                  background: '#2B2621',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ded9d3',
                  fontSize: '11px',
                }}
              >
                [Meter Error 0x42 Pic]
              </div>
            </div>
          </div>

          {/* Host Response */}
          <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <User size={16} color="#2E7D4F" />
                <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                  Host Statement — {currentDispute.hostName}
                </h3>
              </div>
              <span style={{ fontSize: '11px', color: '#2E7D4F', fontWeight: 600 }}>Host</span>
            </div>
            <p style={{ fontSize: '13px', color: '#1E1915', lineHeight: 1.5, background: '#F6F3EE', padding: '12px', borderRadius: '6px', margin: 0 }}>
              {currentDispute.hostStatement ||
                `"The driver tried charging with an unapproved extension cable adapter which caused my circuit breaker to trip as a safety precaution. My station is working fine with OEM cables. I kept my driveway reserved and lost other bookings."`}
            </p>
          </div>
        </div>

        {/* Right: Resolution Console */}
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '20px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px', color: '#1E1915', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <ShieldCheck size={18} color="#3A271C" /> Arbitration & Settlement
          </h3>

          {currentDispute.status === 'Resolved' ? (
            <div style={{ background: '#EBF5EE', border: '1px solid #2E7D4F', borderRadius: '6px', padding: '14px' }}>
              <strong style={{ color: '#2E7D4F', display: 'block', marginBottom: '4px' }}>
                Dispute Closed & Settled
              </strong>
              <p style={{ fontSize: '13px', color: '#1E1915', margin: 0 }}>
                {currentDispute.resolutionNotes || 'Arbitration settled by Admin.'}
              </p>
            </div>
          ) : (
            <div>
              {/* Outcome Options */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>
                  Settlement Decision
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="outcome"
                      checked={outcome === 'FULL_DRIVER'}
                      onChange={() => handleOutcomeChange('FULL_DRIVER')}
                    />
                    <span>Full Refund to Driver (₹{currentDispute.amountInDispute || 340})</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="outcome"
                      checked={outcome === 'SPLIT_50_50'}
                      onChange={() => handleOutcomeChange('SPLIT_50_50')}
                    />
                    <span>Split 50 / 50 (Fair Share Arbitration)</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="outcome"
                      checked={outcome === 'UPHOLD_HOST'}
                      onChange={() => handleOutcomeChange('UPHOLD_HOST')}
                    />
                    <span>Uphold Host (Payout Released, Reject Refund)</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="outcome"
                      checked={outcome === 'CUSTOM'}
                      onChange={() => handleOutcomeChange('CUSTOM')}
                    />
                    <span>Custom Split Amounts</span>
                  </label>
                </div>
              </div>

              {/* Custom Split Inputs */}
              {outcome === 'CUSTOM' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
                  <div>
                    <label style={{ fontSize: '12px', color: '#6F665D', display: 'block', marginBottom: '4px' }}>
                      Driver Refund (₹)
                    </label>
                    <input
                      type="number"
                      value={driverRefundAmount}
                      onChange={(e) => setDriverRefundAmount(Number(e.target.value))}
                      style={{ width: '100%', height: '34px', borderRadius: '4px', border: '1px solid #E4DED5', padding: '0 8px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '12px', color: '#6F665D', display: 'block', marginBottom: '4px' }}>
                      Host Payout (₹)
                    </label>
                    <input
                      type="number"
                      value={hostPayoutAmount}
                      onChange={(e) => setHostPayoutAmount(Number(e.target.value))}
                      style={{ width: '100%', height: '34px', borderRadius: '4px', border: '1px solid #E4DED5', padding: '0 8px' }}
                    />
                  </div>
                </div>
              )}

              {/* Warning Strikes */}
              <div style={{ borderTop: '1px solid #E4DED5', paddingTop: '14px', marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>
                  Formal Warning Notice (Platform Strikes)
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={warnDriver}
                      onChange={(e) => setWarnDriver(e.target.checked)}
                    />
                    <span>Issue formal warning strike to Driver (unapproved cables)</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={warnHost}
                      onChange={(e) => setWarnHost(e.target.checked)}
                    />
                    <span>Issue formal warning strike to Host (station maintenance)</span>
                  </label>
                </div>
              </div>

              {/* Justification Notes */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                  Arbitration Justification & Notes (Mandatory, min 10 chars)
                </label>
                <textarea
                  rows={4}
                  placeholder="Explain findings, evidence assessment, and why this outcome was awarded..."
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  style={{
                    width: '100%',
                    borderRadius: '6px',
                    border: '1px solid #E4DED5',
                    padding: '8px 10px',
                    fontSize: '13px',
                  }}
                />
                {resolutionNotes.trim().length < 10 && (
                  <span style={{ fontSize: '11px', color: '#9B2C1F' }}>
                    Mandatory explanation must be at least 10 characters.
                  </span>
                )}
              </div>

              {/* Action Button */}
              <button
                onClick={handleResolve}
                disabled={resolutionNotes.trim().length < 10}
                style={{
                  width: '100%',
                  height: '40px',
                  borderRadius: '6px',
                  border: 'none',
                  background: '#F0A500',
                  color: '#1E1915',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: 'pointer',
                  opacity: resolutionNotes.trim().length < 10 ? 0.5 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <CheckCircle2 size={16} /> Execute Dispute Settlement
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

