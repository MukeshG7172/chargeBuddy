'use client'

import { useState } from 'react'
import {
  Truck,
  Search,
  ShieldAlert,
  CheckCircle2,
  Ban,
  X,
  ChevronRight,
  MapPin,
  Calendar,
  CreditCard,
} from 'lucide-react'
import { mockAdminAuditLog } from '@/src/mocks/admin'

export default function AdminFleetPage({ onShowToast }) {
  const [fleets, setFleets] = useState([
    {
      id: 'FLT-101',
      company: 'UPS Express India',
      manager: 'David Arulraj',
      email: 'david.arul@ups.com',
      phone: '+91 98402 11920',
      vehiclesCount: 24,
      activeRoutes: 8,
      monthlySpend: 184500,
      creditLimit: 300000,
      depots: ['Ambattur Depot', 'Guindy Hub'],
      status: 'Active',
    },
    {
      id: 'FLT-102',
      company: 'Blinkit Last-Mile South',
      manager: 'Siddharth M.',
      email: 'siddharth@blinkit.com',
      phone: '+91 94441 55219',
      vehiclesCount: 42,
      activeRoutes: 15,
      monthlySpend: 242000,
      creditLimit: 400000,
      depots: ['Velachery Darkstore', 'T. Nagar Hub'],
      status: 'Active',
    },
    {
      id: 'FLT-103',
      company: 'Delhivery Green Express',
      manager: 'Anitha Ramesh',
      email: 'anitha.r@delhivery.com',
      phone: '+91 97910 88214',
      vehiclesCount: 18,
      activeRoutes: 6,
      monthlySpend: 112000,
      creditLimit: 200000,
      depots: ['Koyambedu Logistics Park'],
      status: 'Active',
    },
    {
      id: 'FLT-104',
      company: 'Swiggy Instamart EVs',
      manager: 'Karthik Raja',
      email: 'karthik.raja@swiggy.in',
      phone: '+91 99620 44321',
      vehiclesCount: 30,
      activeRoutes: 12,
      monthlySpend: 198000,
      creditLimit: 250000,
      depots: ['Adyar Hub', 'Porur Depot'],
      status: 'Suspended',
    },
  ])

  const [selectedFleet, setSelectedFleet] = useState(null)
  const [showSuspendModal, setShowSuspendModal] = useState(false)
  const [suspendReason, setSuspendReason] = useState('')

  const handleConfirmSuspend = () => {
    if (suspendReason.trim().length < 10 || !selectedFleet) return

    const auditId = `AUD-${Math.floor(1000 + Math.random() * 9000)}`
    mockAdminAuditLog.unshift({
      id: auditId,
      timestamp: new Date().toISOString(),
      adminName: 'Admin (You)',
      action: 'FLEET_SUSPENDED',
      targetEntity: `Fleet #${selectedFleet.id} (${selectedFleet.company})`,
      reason: suspendReason,
    })

    const updated = fleets.map((f) =>
      f.id === selectedFleet.id ? { ...f, status: 'Suspended' } : f
    )
    setFleets(updated)
    setSelectedFleet({ ...selectedFleet, status: 'Suspended' })
    setShowSuspendModal(false)
    setSuspendReason('')

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Corporate account for ${selectedFleet.company} suspended`,
        auditId,
      })
    }
  }

  const handleReactivateFleet = () => {
    if (!selectedFleet) return
    const auditId = `AUD-${Math.floor(1000 + Math.random() * 9000)}`
    mockAdminAuditLog.unshift({
      id: auditId,
      timestamp: new Date().toISOString(),
      adminName: 'Admin (You)',
      action: 'FLEET_REACTIVATED',
      targetEntity: `Fleet #${selectedFleet.id} (${selectedFleet.company})`,
      reason: 'Credit review approved / payment cleared',
    })

    const updated = fleets.map((f) =>
      f.id === selectedFleet.id ? { ...f, status: 'Active' } : f
    )
    setFleets(updated)
    setSelectedFleet({ ...selectedFleet, status: 'Active' })

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Corporate account for ${selectedFleet.company} reactivated`,
        auditId,
      })
    }
  }

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
      {/* Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', margin: '0 0 4px 0' }}>
            Enterprise Fleet Accounts
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: 0 }}>
            Commercial logistics partners with delivery vans, recurring charging reservations, and corporate postpaid billing.
          </p>
        </div>
      </div>

      {/* Table */}
      <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#F6F3EE', borderBottom: '1px solid #E4DED5', color: '#6F665D' }}>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Company & ID</th>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Fleet Manager</th>
              <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Active Fleet</th>
              <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Daily Routes</th>
              <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Monthly Spend</th>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Status</th>
              <th style={{ padding: '12px 16px', width: '40px' }}></th>
            </tr>
          </thead>
          <tbody>
            {fleets.map((f) => (
              <tr
                key={f.id}
                onClick={() => setSelectedFleet(f)}
                style={{
                  borderBottom: '1px solid #E4DED5',
                  cursor: 'pointer',
                  transition: 'background 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#FAF8F5')}
                onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
              >
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ fontWeight: 600, color: '#1E1915' }}>{f.company}</div>
                  <div style={{ fontSize: '11px', color: '#6F665D' }}>{f.id}</div>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ fontWeight: 500 }}>{f.manager}</div>
                  <div style={{ fontSize: '11px', color: '#6F665D' }}>{f.email}</div>
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                  {f.vehiclesCount} EVs
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                  {f.activeRoutes} routes
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                  ₹{f.monthlySpend.toLocaleString('en-IN')}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: f.status === 'Active' ? '#EBF5EE' : '#FDE8E8',
                      color: f.status === 'Active' ? '#2E7D4F' : '#9B2C1F',
                    }}
                  >
                    {f.status}
                  </span>
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right', color: '#6F665D' }}>
                  <ChevronRight size={16} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Slide-out Drawer for Fleet Details */}
      {selectedFleet && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.5)',
            display: 'flex',
            justifyContent: 'flex-end',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: '#ffffff',
              width: '100%',
              maxWidth: '460px',
              height: '100%',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '-4px 0 20px rgba(0,0,0,0.1)',
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 4px 0', color: '#1E1915' }}>
                    {selectedFleet.company}
                  </h2>
                  <div style={{ fontSize: '12px', color: '#6F665D' }}>Account #{selectedFleet.id}</div>
                </div>
                <button
                  onClick={() => setSelectedFleet(null)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6F665D' }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Status Badge */}
              <div style={{ marginBottom: '20px' }}>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '3px 8px',
                    borderRadius: '4px',
                    background: selectedFleet.status === 'Active' ? '#EBF5EE' : '#FDE8E8',
                    color: selectedFleet.status === 'Active' ? '#2E7D4F' : '#9B2C1F',
                  }}
                >
                  {selectedFleet.status}
                </span>
              </div>

              {/* Manager & Corporate Details */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                  <span style={{ color: '#6F665D' }}>Authorized Manager</span>
                  <span style={{ fontWeight: 600 }}>{selectedFleet.manager}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                  <span style={{ color: '#6F665D' }}>Contact Email</span>
                  <span>{selectedFleet.email}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                  <span style={{ color: '#6F665D' }}>Phone Number</span>
                  <span>{selectedFleet.phone}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                  <span style={{ color: '#6F665D' }}>Corporate Credit Line</span>
                  <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                    ₹{selectedFleet.creditLimit.toLocaleString('en-IN')}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                  <span style={{ color: '#6F665D' }}>Enrolled EV Fleet Size</span>
                  <span style={{ fontWeight: 600 }}>{selectedFleet.vehiclesCount} vehicles</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                  <span style={{ color: '#6F665D' }}>Operating Depots</span>
                  <span style={{ fontWeight: 500 }}>{selectedFleet.depots.join(', ')}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div style={{ borderTop: '1px solid #E4DED5', paddingTop: '16px', display: 'flex', gap: '10px' }}>
              {selectedFleet.status === 'Active' ? (
                <button
                  onClick={() => setShowSuspendModal(true)}
                  style={{
                    flex: 1,
                    height: '38px',
                    borderRadius: '6px',
                    border: '1px solid #9B2C1F',
                    background: '#ffffff',
                    color: '#9B2C1F',
                    fontWeight: 600,
                    fontSize: '13px',
                    cursor: 'pointer',
                  }}
                >
                  Suspend Enterprise Account
                </button>
              ) : (
                <button
                  onClick={handleReactivateFleet}
                  style={{
                    flex: 1,
                    height: '38px',
                    borderRadius: '6px',
                    border: 'none',
                    background: '#2E7D4F',
                    color: '#ffffff',
                    fontWeight: 600,
                    fontSize: '13px',
                    cursor: 'pointer',
                  }}
                >
                  Reactivate Account
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Suspend Confirmation Modal */}
      {showSuspendModal && selectedFleet && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1100,
            padding: '20px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              maxWidth: '480px',
              width: '100%',
              padding: '24px',
              border: '1px solid #E4DED5',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#9B2C1F', marginBottom: '14px' }}>
              <ShieldAlert size={22} />
              <h2 style={{ fontSize: '18px', fontWeight: 600, margin: 0 }}>Suspend Fleet Account</h2>
            </div>
            <p style={{ fontSize: '13px', color: '#6F665D', marginBottom: '16px' }}>
              Suspending <strong>{selectedFleet.company}</strong> will disable automated route booking reservations for all {selectedFleet.vehiclesCount} delivery vehicles.
            </p>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                Reason for Suspension (Mandatory, min 10 chars)
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Overdue postpaid settlement invoice #INV-9102..."
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                style={{ width: '100%', borderRadius: '6px', border: '1px solid #E4DED5', padding: '8px 10px', fontSize: '13px' }}
              />
              {suspendReason.trim().length < 10 && (
                <span style={{ fontSize: '11px', color: '#9B2C1F' }}>
                  Please enter at least 10 characters.
                </span>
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
                disabled={suspendReason.trim().length < 10}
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
                  opacity: suspendReason.trim().length < 10 ? 0.5 : 1,
                }}
              >
                Confirm Suspension
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

