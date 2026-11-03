'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  Ban,
  CheckCircle2,
  Calendar,
  Zap,
  Clock,
  Mail,
  Phone,
  FileText,
  RotateCcw,
  ExternalLink,
  Lock,
} from 'lucide-react'
import {
  mockAdminUsers,
  mockAdminBookings,
  mockAdminChargers,
  mockAdminAuditLog,
} from '@/src/mocks/admin'

export default function AdminUserDetailPage({ userId, onShowToast }) {
  const router = useRouter()
  const user = mockAdminUsers.find((u) => u.id === userId) || mockAdminUsers[0]
  const [activeTab, setActiveTab] = useState('overview')
  const [currentUser, setCurrentUser] = useState(user)

  // Modals state
  const [showSuspendModal, setShowSuspendModal] = useState(false)
  const [suspendReason, setSuspendReason] = useState('Fraudulent activity')
  const [suspendOtherText, setSuspendOtherText] = useState('')
  const [showReactivateModal, setShowReactivateModal] = useState(false)
  const [reactivateReason, setReactivateReason] = useState('')

  // Related data
  const userBookings = mockAdminBookings.filter(
    (b) => b.driverName === currentUser.name || b.hostName === currentUser.name
  )
  const userChargers = mockAdminChargers.filter((c) => c.hostName === currentUser.name)
  const userAudits = mockAdminAuditLog.filter(
    (a) => a.targetEntity.includes(currentUser.id) || a.targetEntity.includes(currentUser.name)
  )

  const isHighRisk = (currentUser.cancellationRate || 0) > 20 || (currentUser.disputesCount || 0) > 0

  const handleResetLockout = () => {
    const auditId = `AUD-${Math.floor(1000 + Math.random() * 9000)}`
    mockAdminAuditLog.unshift({
      id: auditId,
      timestamp: new Date().toISOString(),
      adminName: 'Admin (You)',
      action: 'CHECKIN_LOCKOUT_RESET',
      targetEntity: `User #${currentUser.id} (${currentUser.name})`,
      reason: 'Admin manually cleared check-in lockout counter',
    })
    setCurrentUser((prev) => ({ ...prev, failedCheckinAttempts: 0 }))
    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Check-in lockout counter reset for ${currentUser.name}`,
        auditId,
      })
    }
  }

  const handleConfirmSuspend = () => {
    const finalReason = suspendReason === 'Other' ? suspendOtherText : suspendReason
    if (suspendReason === 'Other' && suspendOtherText.trim().length < 10) return

    const auditId = `AUD-${Math.floor(1000 + Math.random() * 9000)}`
    mockAdminAuditLog.unshift({
      id: auditId,
      timestamp: new Date().toISOString(),
      adminName: 'Admin (You)',
      action: 'USER_SUSPENDED',
      targetEntity: `User #${currentUser.id} (${currentUser.name})`,
      reason: finalReason,
    })
    currentUser.status = 'Suspended'
    setCurrentUser({ ...currentUser, status: 'Suspended' })
    setShowSuspendModal(false)

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Account for ${currentUser.name} has been suspended`,
        auditId,
      })
    }
  }

  const handleConfirmReactivate = () => {
    if (reactivateReason.trim().length < 10) return

    const auditId = `AUD-${Math.floor(1000 + Math.random() * 9000)}`
    mockAdminAuditLog.unshift({
      id: auditId,
      timestamp: new Date().toISOString(),
      adminName: 'Admin (You)',
      action: 'USER_REACTIVATED',
      targetEntity: `User #${currentUser.id} (${currentUser.name})`,
      reason: reactivateReason,
    })
    currentUser.status = 'Active'
    setCurrentUser({ ...currentUser, status: 'Active' })
    setShowReactivateModal(false)

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Account for ${currentUser.name} reactivated`,
        auditId,
      })
    }
  }

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
      {/* Back button */}
      <button
        onClick={() => router.push('/admin/users')}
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
        <ArrowLeft size={16} /> Back to Users directory
      </button>

      {/* Header Profile Card */}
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
                {currentUser.name}
              </h1>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  background:
                    currentUser.role === 'ADMIN'
                      ? '#3A271C'
                      : currentUser.role === 'HOST'
                      ? '#EBF5EE'
                      : currentUser.role === 'FLEET_MANAGER'
                      ? '#FFF4E5'
                      : '#F0EFEA',
                  color:
                    currentUser.role === 'ADMIN'
                      ? '#ffffff'
                      : currentUser.role === 'HOST'
                      ? '#2E7D4F'
                      : currentUser.role === 'FLEET_MANAGER'
                      ? '#9A5B00'
                      : '#1E1915',
                }}
              >
                {currentUser.role}
              </span>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 500,
                  padding: '3px 8px',
                  borderRadius: '4px',
                  background:
                    currentUser.status === 'Active'
                      ? '#EBF5EE'
                      : currentUser.status === 'Suspended'
                      ? '#FDE8E8'
                      : '#FFF4E5',
                  color:
                    currentUser.status === 'Active'
                      ? '#2E7D4F'
                      : currentUser.status === 'Suspended'
                      ? '#9B2C1F'
                      : '#9A5B00',
                }}
              >
                {currentUser.status}
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', fontSize: '13px', color: '#6F665D' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <Mail size={14} /> {currentUser.email}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <Phone size={14} /> {currentUser.phone}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <Calendar size={14} /> Joined {new Date(currentUser.joinedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <Clock size={14} /> Last active: {currentUser.lastActive || '2 hours ago'}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '10px' }}>
            {currentUser.role !== 'ADMIN' && currentUser.status === 'Active' && (
              <button
                onClick={() => setShowSuspendModal(true)}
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
                <Ban size={15} /> Suspend User
              </button>
            )}

            {currentUser.role !== 'ADMIN' && currentUser.status === 'Suspended' && (
              <button
                onClick={() => setShowReactivateModal(true)}
                style={{
                  height: '36px',
                  padding: '0 16px',
                  borderRadius: '6px',
                  border: 'none',
                  background: '#2E7D4F',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <CheckCircle2 size={15} /> Reactivate User
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Risk Assessment Box */}
      <div
        style={{
          background: isHighRisk ? '#FFFDF5' : '#ffffff',
          border: `1px solid ${isHighRisk ? '#F0A500' : '#E4DED5'}`,
          borderRadius: '8px',
          padding: '16px 20px',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {isHighRisk ? (
              <AlertTriangle size={18} color="#9A5B00" />
            ) : (
              <ShieldCheck size={18} color="#2E7D4F" />
            )}
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              {isHighRisk ? 'Risk Advisory — Elevated Activity Flagged' : 'Platform Trust & Activity Score'}
            </h3>
          </div>
          {isHighRisk && (
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#9A5B00', background: '#FFF4E5', padding: '2px 8px', borderRadius: '4px' }}>
              Action Recommended
            </span>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
          <div style={{ borderLeft: '3px solid #E4DED5', paddingLeft: '12px' }}>
            <div style={{ fontSize: '12px', color: '#6F665D' }}>Cancellation Rate</div>
            <div style={{ fontSize: '18px', fontWeight: 600, color: (currentUser.cancellationRate || 0) > 20 ? '#9B2C1F' : '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
              {currentUser.cancellationRate || 0}%
            </div>
          </div>
          <div style={{ borderLeft: '3px solid #E4DED5', paddingLeft: '12px' }}>
            <div style={{ fontSize: '12px', color: '#6F665D' }}>Reported No-Shows</div>
            <div style={{ fontSize: '18px', fontWeight: 600, color: (currentUser.noShows || 0) > 0 ? '#9A5B00' : '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
              {currentUser.noShows || 0}
            </div>
          </div>
          <div style={{ borderLeft: '3px solid #E4DED5', paddingLeft: '12px' }}>
            <div style={{ fontSize: '12px', color: '#6F665D' }}>Disputes Count</div>
            <div style={{ fontSize: '18px', fontWeight: 600, color: (currentUser.disputesCount || 0) > 0 ? '#9B2C1F' : '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
              {currentUser.disputesCount || 0}
            </div>
          </div>
          <div style={{ borderLeft: '3px solid #E4DED5', paddingLeft: '12px' }}>
            <div style={{ fontSize: '12px', color: '#6F665D' }}>KYC Status</div>
            <div style={{ fontSize: '15px', fontWeight: 600, color: currentUser.kycStatus === 'Approved' ? '#2E7D4F' : '#9A5B00' }}>
              {currentUser.kycStatus || 'Not Submitted'}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: '4px', borderBottom: '1px solid #E4DED5', marginBottom: '20px' }}>
        {[
          { key: 'overview', label: 'Overview' },
          { key: 'bookings', label: `Bookings (${userBookings.length})` },
          currentUser.role === 'HOST' && { key: 'chargers', label: `Chargers (${userChargers.length})` },
          { key: 'activity', label: `Audit Log (${userAudits.length})` },
        ]
          .filter(Boolean)
          .map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: '10px 18px',
                border: 'none',
                background: 'none',
                borderBottom: activeTab === tab.key ? '2px solid #3A271C' : '2px solid transparent',
                color: activeTab === tab.key ? '#3A271C' : '#6F665D',
                fontWeight: activeTab === tab.key ? 600 : 500,
                fontSize: '14px',
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
          {/* Identity & Security */}
          <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '20px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px', color: '#1E1915' }}>
              Account & Security Parameters
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                <span style={{ color: '#6F665D' }}>User ID</span>
                <span style={{ fontWeight: 600 }}>{currentUser.id}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                <span style={{ color: '#6F665D' }}>Email Verification</span>
                <span style={{ color: '#2E7D4F', fontWeight: 500 }}>Verified (OTP verified)</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                <span style={{ color: '#6F665D' }}>Phone Verification</span>
                <span style={{ color: '#2E7D4F', fontWeight: 500 }}>Verified (SMS 2FA enabled)</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                <span style={{ color: '#6F665D' }}>Failed Check-in Attempts</span>
                <span style={{ fontWeight: 600, color: currentUser.failedCheckinAttempts > 0 ? '#9B2C1F' : '#1E1915' }}>
                  {currentUser.failedCheckinAttempts || 0} / 3
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                <span style={{ color: '#6F665D' }}>Primary Vehicle</span>
                <span style={{ fontWeight: 500 }}>{currentUser.vehicle || 'Tata Nexon EV (TN-09-CB-1920)'}</span>
              </div>
            </div>

            <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #E4DED5' }}>
              <button
                onClick={handleResetLockout}
                style={{
                  width: '100%',
                  height: '36px',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  background: '#F6F3EE',
                  color: '#1E1915',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <RotateCcw size={14} /> Reset Check-in Lockout Counter
              </button>
            </div>
          </div>

          {/* Payment & Financials */}
          <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '20px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px', color: '#1E1915' }}>
              Financial & Settlement
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                <span style={{ color: '#6F665D' }}>Preferred Payment Method</span>
                <span style={{ fontWeight: 500 }}>UPI (GPay / PhonePe)</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                <span style={{ color: '#6F665D' }}>VPA / UPI ID</span>
                <span style={{ fontWeight: 600 }}>{currentUser.vpa || 'sundar.v@oksbi'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                <span style={{ color: '#6F665D' }}>Total Spend on Platform</span>
                <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                  ₹{(currentUser.totalSpend || 4280).toLocaleString('en-IN')}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                <span style={{ color: '#6F665D' }}>Outstanding Balance</span>
                <span style={{ color: '#2E7D4F', fontWeight: 600 }}>₹0.00</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Bookings */}
      {activeTab === 'bookings' && (
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: '#F6F3EE', borderBottom: '1px solid #E4DED5', color: '#6F665D' }}>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Booking ID</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Role</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Charger / Host</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Date & Time</th>
                <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Amount</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {userBookings.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '24px', textAlign: 'center', color: '#6F665D' }}>
                    No bookings found for this user
                  </td>
                </tr>
              ) : (
                userBookings.map((b) => (
                  <tr
                    key={b.id}
                    onClick={() => router.push(`/admin/bookings/${b.id}`)}
                    style={{ borderBottom: '1px solid #E4DED5', cursor: 'pointer' }}
                  >
                    <td style={{ padding: '12px 16px', fontWeight: 600, color: '#3A271C' }}>{b.id}</td>
                    <td style={{ padding: '12px 16px' }}>{b.driverName === currentUser.name ? 'Driver' : 'Host'}</td>
                    <td style={{ padding: '12px 16px' }}>{b.chargerName}</td>
                    <td style={{ padding: '12px 16px', color: '#6F665D' }}>{b.startTime}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                      ₹{b.amount}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '4px',
                          background: b.status === 'Completed' ? '#EBF5EE' : b.status === 'Cancelled' ? '#FDE8E8' : '#FFF4E5',
                          color: b.status === 'Completed' ? '#2E7D4F' : b.status === 'Cancelled' ? '#9B2C1F' : '#9A5B00',
                        }}
                      >
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Chargers (If Host) */}
      {activeTab === 'chargers' && (
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: '#F6F3EE', borderBottom: '1px solid #E4DED5', color: '#6F665D' }}>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Charger ID & Name</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Location</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Power & Plug</th>
                <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Tariff</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {userChargers.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: '24px', textAlign: 'center', color: '#6F665D' }}>
                    No chargers registered
                  </td>
                </tr>
              ) : (
                userChargers.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => router.push(`/admin/chargers/${c.id}`)}
                    style={{ borderBottom: '1px solid #E4DED5', cursor: 'pointer' }}
                  >
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 600, color: '#3A271C' }}>{c.name}</div>
                      <div style={{ fontSize: '11px', color: '#6F665D' }}>{c.id}</div>
                    </td>
                    <td style={{ padding: '12px 16px', color: '#6F665D' }}>{c.address}</td>
                    <td style={{ padding: '12px 16px' }}>{c.powerKw} kW · {c.connector}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                      ₹{c.pricePerUnit} / kWh
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '4px',
                          background: c.status === 'Active' ? '#EBF5EE' : c.status === 'Blocked' ? '#FDE8E8' : '#FFF4E5',
                          color: c.status === 'Active' ? '#2E7D4F' : c.status === 'Blocked' ? '#9B2C1F' : '#9A5B00',
                        }}
                      >
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 4: Audit Activity */}
      {activeTab === 'activity' && (
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '16px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {userAudits.length === 0 ? (
              <div style={{ padding: '16px', textAlign: 'center', color: '#6F665D' }}>
                No administrative actions logged on this user yet.
              </div>
            ) : (
              userAudits.map((a) => (
                <div
                  key={a.id}
                  style={{
                    padding: '12px',
                    border: '1px solid #E4DED5',
                    borderRadius: '6px',
                    background: '#F6F3EE',
                    fontSize: '13px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 600, color: '#3A271C' }}>{a.action}</span>
                    <span style={{ fontSize: '11px', color: '#6F665D' }}>{a.timestamp}</span>
                  </div>
                  <div style={{ color: '#1E1915', marginBottom: '4px' }}>{a.reason}</div>
                  <div style={{ fontSize: '11px', color: '#6F665D' }}>
                    Action taken by: <strong>{a.adminName}</strong> · Reference: {a.id}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Suspend Confirmation Modal with Impact Preview */}
      {showSuspendModal && (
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
              <h2 style={{ fontSize: '18px', fontWeight: 600, margin: 0 }}>Suspend User Account</h2>
            </div>

            <p style={{ fontSize: '14px', color: '#6F665D', lineHeight: 1.5, marginBottom: '16px' }}>
              Are you sure you want to suspend <strong>{currentUser.name}</strong>? This user will immediately be barred from logging in and accessing the platform.
            </p>

            {/* Impact Preview */}
            <div
              style={{
                background: '#FFFDF5',
                border: '1px solid #F0A500',
                borderRadius: '6px',
                padding: '12px 14px',
                marginBottom: '16px',
                fontSize: '13px',
                lineHeight: 1.5,
              }}
            >
              <strong style={{ color: '#9A5B00', display: 'block', marginBottom: '4px' }}>
                Impact Assessment:
              </strong>
              <ul style={{ margin: 0, paddingLeft: '18px', color: '#1E1915' }}>
                <li>Will immediately terminate active session and invalidate login tokens.</li>
                <li>Will cancel upcoming reservations linked to this user.</li>
                {currentUser.role === 'HOST' && (
                  <li>Will immediately take {userChargers.length} listed charger(s) offline.</li>
                )}
              </ul>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                Reason for Suspension (Mandatory)
              </label>
              <select
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                style={{
                  width: '100%',
                  height: '38px',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  padding: '0 10px',
                  fontSize: '13px',
                }}
              >
                <option value="Fraudulent activity">Fraudulent activity / Identity mismatch</option>
                <option value="Abusive behavior towards hosts/drivers">Abusive behavior towards community members</option>
                <option value="Repeated no-shows / cancellations">Excessive cancellations / Host no-shows</option>
                <option value="Unsafe charger / unauthorized installation">Unsafe charger hardware or installation</option>
                <option value="Payment chargeback">Payment dispute / Chargeback</option>
                <option value="Other">Other (specify below)</option>
              </select>

              {suspendReason === 'Other' && (
                <div style={{ marginTop: '10px' }}>
                  <textarea
                    rows={3}
                    placeholder="Enter detailed reason (min 10 characters)..."
                    value={suspendOtherText}
                    onChange={(e) => setSuspendOtherText(e.target.value)}
                    style={{
                      width: '100%',
                      borderRadius: '6px',
                      border: '1px solid #E4DED5',
                      padding: '8px 10px',
                      fontSize: '13px',
                    }}
                  />
                  {suspendOtherText.trim().length < 10 && (
                    <span style={{ fontSize: '11px', color: '#9B2C1F' }}>
                      Reason must be at least 10 characters.
                    </span>
                  )}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setShowSuspendModal(false)}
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
                Cancel
              </button>
              <button
                onClick={handleConfirmSuspend}
                disabled={suspendReason === 'Other' && suspendOtherText.trim().length < 10}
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
                  opacity: suspendReason === 'Other' && suspendOtherText.trim().length < 10 ? 0.5 : 1,
                }}
              >
                Confirm Suspension
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reactivate Confirmation Modal */}
      {showReactivateModal && (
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
              maxWidth: '500px',
              width: '100%',
              padding: '24px',
              border: '1px solid #E4DED5',
            }}
          >
            <h2 style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 12px 0', color: '#1E1915' }}>
              Reactivate User Account
            </h2>
            <p style={{ fontSize: '13px', color: '#6F665D', marginBottom: '16px' }}>
              Reactivating <strong>{currentUser.name}</strong> will restore their access to the platform and allow charger reservations.
            </p>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                Reason for Reactivation (Required, min 10 characters)
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Identity documents verified, dispute settled with host..."
                value={reactivateReason}
                onChange={(e) => setReactivateReason(e.target.value)}
                style={{
                  width: '100%',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  padding: '8px 10px',
                  fontSize: '13px',
                }}
              />
              {reactivateReason.trim().length < 10 && (
                <span style={{ fontSize: '11px', color: '#9B2C1F' }}>
                  Please enter at least 10 characters explaining the reactivation.
                </span>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setShowReactivateModal(false)}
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
                Cancel
              </button>
              <button
                onClick={handleConfirmReactivate}
                disabled={reactivateReason.trim().length < 10}
                style={{
                  height: '36px',
                  padding: '0 18px',
                  borderRadius: '6px',
                  border: 'none',
                  background: '#2E7D4F',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  opacity: reactivateReason.trim().length < 10 ? 0.5 : 1,
                }}
              >
                Confirm Reactivation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

