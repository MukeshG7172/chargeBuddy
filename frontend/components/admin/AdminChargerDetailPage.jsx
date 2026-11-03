'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Zap,
  MapPin,
  Calendar,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  Ban,
  CheckCircle2,
  FileText,
  User,
  Star,
  Activity,
  Trash2,
} from 'lucide-react'
import {
  mockAdminChargers,
  mockAdminBookings,
  mockAdminAuditLog,
} from '@/src/mocks/admin'

export default function AdminChargerDetailPage({ chargerId, onShowToast }) {
  const router = useRouter()
  const charger = mockAdminChargers.find((c) => c.id === chargerId) || mockAdminChargers[0]
  const [currentCharger, setCurrentCharger] = useState(charger)

  // Modals state
  const [showBlockModal, setShowBlockModal] = useState(false)
  const [blockReason, setBlockReason] = useState('Safety issue / Shock hazard')
  const [blockOtherText, setBlockOtherText] = useState('')
  const [showUnblockModal, setShowUnblockModal] = useState(false)
  const [unblockReason, setUnblockReason] = useState('')

  // Related bookings
  const relatedBookings = mockAdminBookings.filter((b) => b.chargerName.includes(currentCharger.name))
  const upcomingBookings = relatedBookings.filter(
    (b) => b.status === 'Confirmed' || b.status === 'Pending'
  )

  const handleConfirmBlock = () => {
    const finalReason = blockReason === 'Other' ? blockOtherText : blockReason
    if (blockReason === 'Other' && blockOtherText.trim().length < 10) return

    const auditId = `AUD-${Math.floor(1000 + Math.random() * 9000)}`
    mockAdminAuditLog.unshift({
      id: auditId,
      timestamp: new Date().toISOString(),
      adminName: 'Admin (You)',
      action: 'CHARGER_BLOCKED',
      targetEntity: `Charger #${currentCharger.id} (${currentCharger.name})`,
      reason: finalReason,
    })

    currentCharger.status = 'Blocked'
    setCurrentCharger({ ...currentCharger, status: 'Blocked' })
    setShowBlockModal(false)

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Station ${currentCharger.name} has been blocked and taken offline`,
        auditId,
      })
    }
  }

  const handleConfirmUnblock = () => {
    if (unblockReason.trim().length < 10) return

    const auditId = `AUD-${Math.floor(1000 + Math.random() * 9000)}`
    mockAdminAuditLog.unshift({
      id: auditId,
      timestamp: new Date().toISOString(),
      adminName: 'Admin (You)',
      action: 'CHARGER_UNBLOCKED',
      targetEntity: `Charger #${currentCharger.id} (${currentCharger.name})`,
      reason: unblockReason,
    })

    currentCharger.status = 'Active'
    setCurrentCharger({ ...currentCharger, status: 'Active' })
    setShowUnblockModal(false)

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Station ${currentCharger.name} unblocked and published to map`,
        auditId,
      })
    }
  }

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
      {/* Back button */}
      <button
        onClick={() => router.push('/admin/chargers')}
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
        <ArrowLeft size={16} /> Back to Charger registry
      </button>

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
                {currentCharger.name}
              </h1>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  padding: '3px 8px',
                  borderRadius: '4px',
                  background:
                    currentCharger.status === 'Active'
                      ? '#EBF5EE'
                      : currentCharger.status === 'Busy'
                      ? '#EAF0F6'
                      : currentCharger.status === 'Blocked'
                      ? '#FDE8E8'
                      : '#F0EFEA',
                  color:
                    currentCharger.status === 'Active'
                      ? '#2E7D4F'
                      : currentCharger.status === 'Busy'
                      ? '#1A56DB'
                      : currentCharger.status === 'Blocked'
                      ? '#9B2C1F'
                      : '#6F665D',
                }}
              >
                {currentCharger.status}
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', fontSize: '13px', color: '#6F665D' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <User size={14} /> Host: <strong>{currentCharger.hostName}</strong> ({currentCharger.hostPhone})
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <MapPin size={14} /> {currentCharger.address}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <Zap size={14} /> {currentCharger.powerKw} kW ({currentCharger.connector})
              </span>
            </div>
          </div>

          {/* Action Button */}
          <div>
            {currentCharger.status !== 'Blocked' ? (
              <button
                onClick={() => setShowBlockModal(true)}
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
                <Ban size={15} /> Block Charger
              </button>
            ) : (
              <button
                onClick={() => setShowUnblockModal(true)}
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
                <CheckCircle2 size={15} /> Unblock Charger
              </button>
            )}
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#6F665D', marginBottom: '4px' }}>Total Sessions</div>
          <div style={{ fontSize: '20px', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
            {currentCharger.totalSessions || 48}
          </div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#6F665D', marginBottom: '4px' }}>Energy Delivered</div>
          <div style={{ fontSize: '20px', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
            {currentCharger.totalEnergyKwh || '1,120'} kWh
          </div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#6F665D', marginBottom: '4px' }}>Gross Revenue</div>
          <div style={{ fontSize: '20px', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
            ₹{((currentCharger.totalSessions || 48) * 220).toLocaleString('en-IN')}
          </div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#6F665D', marginBottom: '4px' }}>Community Rating</div>
          <div style={{ fontSize: '20px', fontWeight: 600, color: '#1E1915', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Star size={18} fill="#F0A500" color="#F0A500" />
            <span>{currentCharger.rating || '4.8'}</span>
            <span style={{ fontSize: '12px', color: '#6F665D', fontWeight: 400 }}>/ 5.0</span>
          </div>
        </div>
      </div>

      {/* Main Details and Complaints Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
        {/* Hardware & Grid Specs */}
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '20px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px', color: '#1E1915' }}>
            Hardware & Grid Connection Details
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
              <span style={{ color: '#6F665D' }}>Hardware ID</span>
              <span style={{ fontWeight: 600 }}>{currentCharger.id}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
              <span style={{ color: '#6F665D' }}>Connector Type</span>
              <span style={{ fontWeight: 600 }}>{currentCharger.connector}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
              <span style={{ color: '#6F665D' }}>Rated Output</span>
              <span style={{ fontWeight: 600 }}>{currentCharger.powerKw} kW AC</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
              <span style={{ color: '#6F665D' }}>Base Tariff Rate</span>
              <span style={{ fontWeight: 600 }}>₹{currentCharger.pricePerUnit} / kWh</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
              <span style={{ color: '#6F665D' }}>TNEB Consumer Number</span>
              <span style={{ fontWeight: 600 }}>{currentCharger.ebConsumerNo || '04-201-084-112'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
              <span style={{ color: '#6F665D' }}>Access Instructions</span>
              <span style={{ fontWeight: 500, maxWidth: '200px', textAlign: 'right' }}>
                {currentCharger.accessNotes || 'Driveway on left side, gate code provided in booking ticket.'}
              </span>
            </div>
          </div>
        </div>

        {/* Complaints and Safety Reports */}
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              Safety Reports & User Complaints
            </h3>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: (currentCharger.complaintsCount || 0) > 0 ? '#9B2C1F' : '#2E7D4F',
              }}
            >
              {currentCharger.complaintsCount || 0} active
            </span>
          </div>

          {(currentCharger.complaintsCount || 0) === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: '#6F665D', fontSize: '13px' }}>
              No safety complaints or grievances reported for this station.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div
                style={{
                  border: '1px solid #FDE8E8',
                  background: '#FFF5F5',
                  borderRadius: '6px',
                  padding: '12px',
                  fontSize: '13px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <strong style={{ color: '#9B2C1F' }}>Connector tripped repeatedly</strong>
                  <span style={{ fontSize: '11px', color: '#6F665D' }}>2 days ago</span>
                </div>
                <p style={{ margin: '0 0 4px 0', color: '#1E1915' }}>
                  &quot;Charger cut power after 5 minutes with error 0x42 (Overcurrent). Host was unresponsive when gate bell was rung.&quot;
                </p>
                <div style={{ fontSize: '11px', color: '#6F665D' }}>
                  Reported by: Rajesh K. · Booking #BK-8102
                </div>
              </div>

              {currentCharger.complaintsCount >= 2 && (
                <div
                  style={{
                    border: '1px solid #FFF4E5',
                    background: '#FFFDF5',
                    borderRadius: '6px',
                    padding: '12px',
                    fontSize: '13px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <strong style={{ color: '#9A5B00' }}>Access gate locked at booked slot</strong>
                    <span style={{ fontSize: '11px', color: '#6F665D' }}>5 days ago</span>
                  </div>
                  <p style={{ margin: '0 0 4px 0', color: '#1E1915' }}>
                    &quot;Arrived at 18:00 on time, driveway had a parked car blocking the socket. Had to cancel session.&quot;
                  </p>
                  <div style={{ fontSize: '11px', color: '#6F665D' }}>
                    Reported by: Vijayakumar S. · Booking #BK-8094
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Block Confirmation Modal with Impact Preview */}
      {showBlockModal && (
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
              <h2 style={{ fontSize: '18px', fontWeight: 600, margin: 0 }}>Block Charging Station</h2>
            </div>

            <p style={{ fontSize: '14px', color: '#6F665D', lineHeight: 1.5, marginBottom: '16px' }}>
              Blocking <strong>{currentCharger.name}</strong> will instantly take it off the public driver search grid.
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
                <li>Will immediately unpublish station from driver map and trip planner.</li>
                <li>Will auto-cancel {upcomingBookings.length} pending/confirmed upcoming reservations.</li>
                <li>Drivers will receive automatic 100% full refund credits to original payment methods.</li>
              </ul>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                Reason for Blocking (Mandatory)
              </label>
              <select
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                style={{
                  width: '100%',
                  height: '38px',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  padding: '0 10px',
                  fontSize: '13px',
                }}
              >
                <option value="Safety issue / Shock hazard">Safety issue / Electrical shock hazard</option>
                <option value="Fake listing / Misleading location">Fake listing / Misleading location</option>
                <option value="Host access dispute / Locked gate">Host access dispute / Repeatedly locked</option>
                <option value="Host requested temporary freeze">Host requested maintenance freeze</option>
                <option value="Other">Other (specify below)</option>
              </select>

              {blockReason === 'Other' && (
                <div style={{ marginTop: '10px' }}>
                  <textarea
                    rows={3}
                    placeholder="Enter detailed reason (min 10 characters)..."
                    value={blockOtherText}
                    onChange={(e) => setBlockOtherText(e.target.value)}
                    style={{
                      width: '100%',
                      borderRadius: '6px',
                      border: '1px solid #E4DED5',
                      padding: '8px 10px',
                      fontSize: '13px',
                    }}
                  />
                  {blockOtherText.trim().length < 10 && (
                    <span style={{ fontSize: '11px', color: '#9B2C1F' }}>
                      Reason must be at least 10 characters.
                    </span>
                  )}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setShowBlockModal(false)}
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
                onClick={handleConfirmBlock}
                disabled={blockReason === 'Other' && blockOtherText.trim().length < 10}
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
                  opacity: blockReason === 'Other' && blockOtherText.trim().length < 10 ? 0.5 : 1,
                }}
              >
                Confirm Block
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unblock Modal */}
      {showUnblockModal && (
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
              Unblock Charging Station
            </h2>
            <p style={{ fontSize: '13px', color: '#6F665D', marginBottom: '16px' }}>
              Unblocking <strong>{currentCharger.name}</strong> will republish the station to the live driver map.
            </p>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                Reason for Unblocking (Required, min 10 characters)
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Electrical earthing inspection passed, host repaired socket..."
                value={unblockReason}
                onChange={(e) => setUnblockReason(e.target.value)}
                style={{
                  width: '100%',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  padding: '8px 10px',
                  fontSize: '13px',
                }}
              />
              {unblockReason.trim().length < 10 && (
                <span style={{ fontSize: '11px', color: '#9B2C1F' }}>
                  Please enter at least 10 characters.
                </span>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setShowUnblockModal(false)}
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
                onClick={handleConfirmUnblock}
                disabled={unblockReason.trim().length < 10}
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
                  opacity: unblockReason.trim().length < 10 ? 0.5 : 1,
                }}
              >
                Confirm Unblock
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

