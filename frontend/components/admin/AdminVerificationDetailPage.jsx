'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  FileCheck,
  ArrowLeft,
  Eye,
  RotateCw,
  ZoomIn,
  ZoomOut,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  HelpCircle,
  ShieldCheck,
  Building,
  User,
  Zap,
} from 'lucide-react'
import {
  mockAdminVerifications,
  mockAdminAuditLog,
  USE_MOCKS,
} from '@/src/mocks/admin'

export default function AdminVerificationDetailPage({ verificationId, onShowToast }) {
  const router = useRouter()

  const [verification, setVerification] = useState(() => {
    return mockAdminVerifications.find((v) => v.id === verificationId) || mockAdminVerifications[0]
  })

  // Sensitive data reveal state
  const [isRevealed, setIsRevealed] = useState(false)
  const [docZoom, setDocZoom] = useState(100)
  const [docRotation, setDocRotation] = useState(0)

  // Dialog states
  const [showApproveDialog, setShowApproveDialog] = useState(false)
  const [showRejectDialog, setShowRejectDialog] = useState(false)
  const [rejectReason, setRejectReason] = useState('UNCLEAR_DOCUMENT')
  const [rejectOtherText, setRejectOtherText] = useState('')
  const [rejectMessageToHost, setRejectMessageToHost] = useState('')

  const [showRequestInfoDialog, setShowRequestInfoDialog] = useState(false)
  const [requestDocType, setRequestDocType] = useState('ELECTRICITY_BILL')
  const [requestNote, setRequestNote] = useState('')

  const [submittingAction, setSubmittingAction] = useState(false)

  // Reveal ID Number & log audit entry
  const handleRevealId = () => {
    setIsRevealed(true)
    const auditId = `AUD-${Math.floor(8820 + Math.random() * 80)}`
    mockAdminAuditLog.unshift({
      id: auditId,
      timestamp: new Date().toISOString(),
      admin: 'Sharan Prashanth (Admin)',
      action: 'SENSITIVE_DATA_REVEALED',
      target: `Verification #${verification.id} (${verification.hostName})`,
      targetType: 'KYC',
      reason: 'Admin inspected unmasked ID number during compliance review',
      beforeVal: `Masked: ${verification.maskedIdNumber}`,
      afterVal: `Unmasked: ${verification.rawIdNumber}`,
    })

    if (onShowToast) {
      onShowToast({
        type: 'info',
        message: `ID unmasked for review. Audit record #${auditId} logged.`,
        auditId,
      })
    }
  }

  // Next pending item helper
  const navigateToNextPending = () => {
    const nextPending = mockAdminVerifications.find(
      (v) => v.status === 'Pending' && v.id !== verification.id
    )
    if (nextPending) {
      router.push(`/admin/verifications/${nextPending.id}`)
    } else {
      router.push('/admin/verifications')
    }
  }

  // Approve handler
  const handleConfirmApprove = () => {
    setSubmittingAction(true)
    setTimeout(() => {
      setSubmittingAction(false)
      setShowApproveDialog(false)
      const auditId = `AUD-${Math.floor(8820 + Math.random() * 80)}`

      // Log audit
      mockAdminAuditLog.unshift({
        id: auditId,
        timestamp: new Date().toISOString(),
        admin: 'Sharan Prashanth (Admin)',
        action: 'VERIFICATION_APPROVED',
        target: `Host #${verification.id} (${verification.hostName})`,
        targetType: 'KYC',
        reason: 'Aadhaar ID and EB connection certified compliant',
        beforeVal: 'Status: PENDING',
        afterVal: 'Status: APPROVED',
      })

      setVerification({ ...verification, status: 'Approved' })

      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: `Host ${verification.hostName} approved! Live chargers unblocked.`,
          auditId,
        })
      }

      navigateToNextPending()
    }, 600)
  }

  // Reject handler
  const handleConfirmReject = () => {
    if (rejectReason === 'OTHER' && rejectOtherText.trim().length < 10) return
    setSubmittingAction(true)
    setTimeout(() => {
      setSubmittingAction(false)
      setShowRejectDialog(false)
      const auditId = `AUD-${Math.floor(8820 + Math.random() * 80)}`
      const reasonLabel =
        rejectReason === 'OTHER'
          ? rejectOtherText.trim()
          : rejectReason === 'UNCLEAR_DOCUMENT'
          ? 'Unclear document (Resolution/cropping)'
          : rejectReason === 'NAME_MISMATCH'
          ? 'Name mismatch between ID and bank records'
          : rejectReason === 'SUSPECTED_DUPLICATE'
          ? 'Suspected duplicate / previously suspended account'
          : 'Address mismatch with electricity service bill'

      mockAdminAuditLog.unshift({
        id: auditId,
        timestamp: new Date().toISOString(),
        admin: 'Sharan Prashanth (Admin)',
        action: 'VERIFICATION_REJECTED',
        target: `Host #${verification.id} (${verification.hostName})`,
        targetType: 'KYC',
        reason: reasonLabel,
        beforeVal: 'Status: PENDING',
        afterVal: 'Status: REJECTED',
      })

      setVerification({ ...verification, status: 'Rejected' })

      if (onShowToast) {
        onShowToast({
          type: 'info',
          message: `Application rejected. Host notified with reason: ${reasonLabel}`,
          auditId,
        })
      }

      navigateToNextPending()
    }, 600)
  }

  // Request More Information handler
  const handleConfirmRequestInfo = () => {
    setSubmittingAction(true)
    setTimeout(() => {
      setSubmittingAction(false)
      setShowRequestInfoDialog(false)
      const auditId = `AUD-${Math.floor(8820 + Math.random() * 80)}`

      mockAdminAuditLog.unshift({
        id: auditId,
        timestamp: new Date().toISOString(),
        admin: 'Sharan Prashanth (Admin)',
        action: 'VERIFICATION_INFO_REQUESTED',
        target: `Host #${verification.id} (${verification.hostName})`,
        targetType: 'KYC',
        reason: `Requested clear copy of ${requestDocType}`,
        beforeVal: 'Status: PENDING',
        afterVal: 'Status: WAITING_FOR_HOST',
      })

      setVerification({ ...verification, status: 'Waiting for host' })

      if (onShowToast) {
        onShowToast({
          type: 'info',
          message: `Information request dispatched to ${verification.hostEmail}. Status set to Waiting for host.`,
          auditId,
        })
      }
    }, 500)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Back button & Navigation Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button
          onClick={() => router.push('/admin/verifications')}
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
          <ArrowLeft size={16} /> Back to verification queue
        </button>

        <button
          onClick={navigateToNextPending}
          style={{
            height: '32px',
            padding: '0 12px',
            background: '#ffffff',
            border: '1px solid #E4DED5',
            borderRadius: '6px',
            color: '#1E1915',
            fontSize: '12px',
            cursor: 'pointer',
          }}
        >
          Skip to next pending item →
        </button>
      </div>

      {/* Title & Status */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #E4DED5',
          padding: '18px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '20px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              Review: {verification.hostName}
            </h1>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                padding: '2px 8px',
                borderRadius: '4px',
                background: verification.status === 'Approved' ? '#eaf5ee' : '#fdf4e7',
                color: verification.status === 'Approved' ? '#2E7D4F' : '#9A5B00',
              }}
            >
              {verification.status}
            </span>
          </div>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
            Submitted: {new Date(verification.submittedAt).toLocaleString('en-IN')} • App ID #{verification.id}
          </p>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setShowRequestInfoDialog(true)}
            style={{
              height: '36px',
              padding: '0 12px',
              background: '#ffffff',
              border: '1px solid #E4DED5',
              borderRadius: '6px',
              color: '#1E1915',
              fontSize: '12px',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Request info
          </button>

          <button
            onClick={() => setShowRejectDialog(true)}
            style={{
              height: '36px',
              padding: '0 14px',
              background: '#ffffff',
              border: '1px solid #9B2C1F',
              borderRadius: '6px',
              color: '#9B2C1F',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Reject application
          </button>

          <button
            onClick={() => setShowApproveDialog(true)}
            style={{
              height: '36px',
              padding: '0 18px',
              background: '#F0A500',
              border: 'none',
              borderRadius: '6px',
              color: '#1E1915',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Approve verification
          </button>
        </div>
      </div>

      {/* Main Grid: Left Documents, Right Automated Checks & Decision */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px', alignItems: 'start' }}>
        {/* Left: Submitted Identity & Document Viewer */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Identity Fields Card */}
          <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '20px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: '0 0 14px 0' }}>
              Submitted Verification Metadata
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', fontSize: '13px' }}>
              <div>
                <span style={{ color: '#6F665D' }}>Host Legal Name</span>
                <div style={{ fontWeight: 600, color: '#1E1915', marginTop: '2px' }}>{verification.hostName}</div>
              </div>

              <div>
                <span style={{ color: '#6F665D' }}>Document Type</span>
                <div style={{ fontWeight: 600, color: '#1E1915', marginTop: '2px' }}>{verification.idType}</div>
              </div>

              <div>
                <span style={{ color: '#6F665D' }}>ID Proof Number</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                  <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>
                    {isRevealed ? verification.rawIdNumber : verification.maskedIdNumber}
                  </span>
                  {!isRevealed && (
                    <button
                      onClick={handleRevealId}
                      style={{
                        padding: '2px 8px',
                        background: '#F6F3EE',
                        border: '1px solid #E4DED5',
                        borderRadius: '4px',
                        fontSize: '11px',
                        color: '#3A271C',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <Eye size={12} /> Reveal
                    </button>
                  )}
                </div>
              </div>

              <div>
                <span style={{ color: '#6F665D' }}>TANGEDCO EB Consumer No</span>
                <div style={{ fontFamily: 'monospace', fontWeight: 600, color: '#1E1915', marginTop: '2px' }}>
                  {verification.ebConsumerNo}
                </div>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <span style={{ color: '#6F665D' }}>Residential Service Address</span>
                <div style={{ fontWeight: 500, color: '#1E1915', marginTop: '2px' }}>
                  {verification.address} (PIN: {verification.pincode})
                </div>
              </div>
            </div>
          </div>

          {/* Document Viewer Card */}
          <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                Proof of Address Document Viewer
              </h3>

              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  onClick={() => setDocZoom((prev) => Math.max(70, prev - 15))}
                  style={{ padding: '4px 8px', background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '4px', cursor: 'pointer' }}
                >
                  <ZoomOut size={14} />
                </button>
                <button
                  onClick={() => setDocZoom((prev) => Math.min(180, prev + 15))}
                  style={{ padding: '4px 8px', background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '4px', cursor: 'pointer' }}
                >
                  <ZoomIn size={14} />
                </button>
                <button
                  onClick={() => setDocRotation((prev) => (prev + 90) % 360)}
                  style={{ padding: '4px 8px', background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '4px', cursor: 'pointer' }}
                >
                  <RotateCw size={14} />
                </button>
              </div>
            </div>

            <div
              style={{
                background: '#F6F3EE',
                borderRadius: '6px',
                border: '1px solid #E4DED5',
                height: '340px',
                overflow: 'hidden',
                display: 'grid',
                placeItems: 'center',
                position: 'relative',
              }}
            >
              <img
                src={verification.documentUrl}
                alt="KYC Document"
                style={{
                  maxHeight: '100%',
                  transform: `scale(${docZoom / 100}) rotate(${docRotation}deg)`,
                  transition: 'transform 0.2s ease',
                  objectFit: 'contain',
                }}
              />
            </div>
          </div>
        </div>

        {/* Right: Automated Verification Checks & Duplicate History */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Automated Safety Checks Card */}
          <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '20px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: '0 0 14px 0' }}>
              Automated Safety Heuristics
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <CheckCircle2 size={18} style={{ color: '#2E7D4F', flexShrink: 0 }} />
                <div>
                  <span style={{ fontWeight: 600, color: '#1E1915' }}>Name match:</span> Exact match with account registration
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <CheckCircle2 size={18} style={{ color: '#2E7D4F', flexShrink: 0 }} />
                <div>
                  <span style={{ fontWeight: 600, color: '#1E1915' }}>PIN code match:</span> Postal code 600090 correlates with charger installation zone
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <CheckCircle2 size={18} style={{ color: '#2E7D4F', flexShrink: 0 }} />
                <div>
                  <span style={{ fontWeight: 600, color: '#1E1915' }}>ID format verification:</span> Valid 12-digit UIDAI checksum
                </div>
              </div>
            </div>
          </div>

          {/* Suspected Duplicate Account Warning */}
          {verification.possibleDuplicate && (
            <div style={{ background: '#fbeae8', borderRadius: '8px', border: '1px solid #fecaca', padding: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#9B2C1F', fontWeight: 600, fontSize: '13px' }}>
                <AlertTriangle size={18} /> Duplicate Account Risk
              </div>
              <p style={{ fontSize: '12px', color: '#6F665D', margin: '6px 0 0 0', lineHeight: 1.4 }}>
                {verification.duplicateReason}
              </p>
            </div>
          )}

          {/* Listed Charger Association */}
          <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '20px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: '0 0 12px 0' }}>
              Associated Charger Hardware ({verification.chargersListedCount})
            </h3>

            <div style={{ background: '#F6F3EE', padding: '12px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '12px' }}>
              <div style={{ fontWeight: 600, color: '#1E1915' }}>
                Besant Nagar Beach Wallbox (7.4 kW)
              </div>
              <div style={{ color: '#6F665D', marginTop: '2px' }}>
                {verification.chargerAddress}
              </div>
              <div style={{ color: '#2E7D4F', marginTop: '6px', fontWeight: 600 }}>
                Status: Pending Host KYC Approval
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Approve Confirmation Dialog with Impact Preview */}
      {showApproveDialog && (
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
              maxWidth: '460px',
              width: '100%',
              border: '1px solid #E4DED5',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#2E7D4F' }}>
              <ShieldCheck size={20} />
              <h3 style={{ fontSize: '16px', fontWeight: 600, margin: 0 }}>Approve Host Verification?</h3>
            </div>
            <div style={{ background: '#F6F3EE', padding: '12px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '12px', margin: '14px 0', lineHeight: 1.5 }}>
              <strong>Impact Preview:</strong>
              <ul style={{ margin: '6px 0 0 0', paddingLeft: '18px', color: '#6F665D' }}>
                <li>Host {verification.hostName} marked as Verified.</li>
                <li>{verification.chargersListedCount} listed charger will immediately appear on driver map.</li>
                <li>Host payouts unlocked via NPCI UPI rails.</li>
              </ul>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowApproveDialog(false)}
                disabled={submittingAction}
                style={{ height: '36px', padding: '0 14px', background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '13px', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmApprove}
                disabled={submittingAction}
                style={{ height: '36px', padding: '0 18px', background: '#F0A500', border: 'none', borderRadius: '6px', color: '#1E1915', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                {submittingAction ? 'Approving…' : 'Confirm Approval'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Dialog with Mandatory Reason */}
      {showRejectDialog && (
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
              maxWidth: '480px',
              width: '100%',
              border: '1px solid #E4DED5',
            }}
          >
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#9B2C1F', margin: '0 0 8px 0' }}>
              Reject Host Application
            </h3>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '0 0 16px 0' }}>
              Select a valid compliance reason. The host will receive guidance on correcting their submission:
            </p>

            <select
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              style={{ width: '100%', height: '38px', padding: '0 10px', background: '#F6F3EE', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '13px', marginBottom: '12px' }}
            >
              <option value="UNCLEAR_DOCUMENT">Unclear document (Cropped, blurred or unreadable)</option>
              <option value="NAME_MISMATCH">Name mismatch between government ID and bank registration</option>
              <option value="ADDRESS_MISMATCH">Address mismatch with electricity service board records</option>
              <option value="SUSPECTED_DUPLICATE">Suspected duplicate or associated with a suspended account</option>
              <option value="OTHER">Other (specify below, min 10 characters)</option>
            </select>

            {rejectReason === 'OTHER' && (
              <textarea
                rows={3}
                value={rejectOtherText}
                onChange={(e) => setRejectOtherText(e.target.value)}
                placeholder="Enter detailed rejection rationale (minimum 10 characters)…"
                style={{ width: '100%', padding: '10px', background: '#F6F3EE', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '12px', outline: 'none', marginBottom: '12px' }}
              />
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowRejectDialog(false)}
                disabled={submittingAction}
                style={{ height: '36px', padding: '0 14px', background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '13px', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                disabled={submittingAction || (rejectReason === 'OTHER' && rejectOtherText.trim().length < 10)}
                style={{ height: '36px', padding: '0 18px', background: '#9B2C1F', border: 'none', borderRadius: '6px', color: '#ffffff', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                {submittingAction ? 'Rejecting…' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Request Info Dialog */}
      {showRequestInfoDialog && (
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
              Request Additional Documents
            </h3>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '0 0 16px 0' }}>
              The application status will be marked as "Waiting for host".
            </p>

            <select
              value={requestDocType}
              onChange={(e) => setRequestDocType(e.target.value)}
              style={{ width: '100%', height: '38px', padding: '0 10px', background: '#F6F3EE', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '13px', marginBottom: '20px' }}
            >
              <option value="ELECTRICITY_BILL">Recent Electricity Bill (TANGEDCO copy)</option>
              <option value="CLEAR_AADHAAR">Clear Uncropped Aadhaar Card</option>
              <option value="RENTAL_AGREEMENT">Rental Agreement / NOC from Owner</option>
            </select>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowRequestInfoDialog(false)}
                disabled={submittingAction}
                style={{ height: '36px', padding: '0 14px', background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '13px', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRequestInfo}
                disabled={submittingAction}
                style={{ height: '36px', padding: '0 16px', background: '#3A271C', border: 'none', borderRadius: '6px', color: '#ffffff', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                {submittingAction ? 'Sending…' : 'Send Request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

