'use client'

import { useState } from 'react'
import {
  User,
  ShieldCheck,
  Key,
  Smartphone,
  LogOut,
  CheckCircle2,
  Lock,
  Globe,
} from 'lucide-react'
import { mockAdminAuditLog } from '@/src/mocks/admin'

export default function AdminProfilePage({ onShowToast }) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState(false)
  const [otherSessionsTerminated, setOtherSessionsTerminated] = useState(false)

  const handleUpdatePassword = (e) => {
    e.preventDefault()
    if (!currentPassword || newPassword.length < 8 || newPassword !== confirmPassword) return

    const auditId = `AUD-${Math.floor(1000 + Math.random() * 9000)}`
    mockAdminAuditLog.unshift({
      id: auditId,
      timestamp: new Date().toISOString(),
      adminName: 'Admin (You)',
      action: 'ADMIN_CREDENTIALS_ROTATED',
      targetEntity: 'Self (Super Admin)',
      reason: 'Periodic administrator password rotation',
    })

    setPasswordSuccess(true)
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: 'Security credentials updated successfully',
        auditId,
      })
    }
  }

  const handleTerminateOtherSessions = () => {
    const auditId = `AUD-${Math.floor(1000 + Math.random() * 9000)}`
    mockAdminAuditLog.unshift({
      id: auditId,
      timestamp: new Date().toISOString(),
      adminName: 'Admin (You)',
      action: 'ADMIN_SESSIONS_REVOKED',
      targetEntity: 'Self (Super Admin)',
      reason: 'Revoked all active secondary web tokens',
    })

    setOtherSessionsTerminated(true)

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: 'All secondary administrator sessions terminated',
        auditId,
      })
    }
  }

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
      {/* Title */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', margin: '0 0 4px 0' }}>
          Administrator Security Profile
        </h1>
        <p style={{ fontSize: '13px', color: '#6F665D', margin: 0 }}>
          Manage cryptographic 2FA enforcement, credential rotations and active security sessions.
        </p>
      </div>

      {/* Admin Identity Card */}
      <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '24px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '8px',
              background: '#3A271C',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '20px',
              fontWeight: 700,
            }}
          >
            CB
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 600, margin: 0, color: '#1E1915' }}>
                Platform Super Admin
              </h2>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  background: '#3A271C',
                  color: '#ffffff',
                  padding: '2px 8px',
                  borderRadius: '4px',
                }}
              >
                SUPER_ADMIN
              </span>
            </div>
            <div style={{ fontSize: '13px', color: '#6F665D', marginTop: '2px' }}>
              admin@chargebuddy.in · Chennai Operations Command
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', borderTop: '1px solid #F6F3EE', paddingTop: '16px', fontSize: '13px' }}>
          <div>
            <span style={{ color: '#6F665D', display: 'block', fontSize: '12px' }}>Access Permissions</span>
            <strong style={{ color: '#2E7D4F' }}>Full Mutation & Audit Clearance</strong>
          </div>
          <div>
            <span style={{ color: '#6F665D', display: 'block', fontSize: '12px' }}>Two-Factor Enforcement</span>
            <strong style={{ color: '#2E7D4F' }}>Hardware TOTP Enforced</strong>
          </div>
          <div>
            <span style={{ color: '#6F665D', display: 'block', fontSize: '12px' }}>Assigned Cluster</span>
            <strong>India-South (Chennai-VPC-01)</strong>
          </div>
        </div>
      </div>

      {/* Two-Column Security Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '24px' }}>
        {/* Password Rotation Form */}
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Key size={18} color="#3A271C" />
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              Rotate Administrative Password
            </h3>
          </div>

          <form onSubmit={handleUpdatePassword} style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13px' }}>
            <div>
              <label style={{ display: 'block', fontWeight: 500, marginBottom: '4px' }}>
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #E4DED5', padding: '0 10px' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 500, marginBottom: '4px' }}>
                New Password (Min 8 chars, 1 symbol)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #E4DED5', padding: '0 10px' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 500, marginBottom: '4px' }}>
                Confirm New Password
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #E4DED5', padding: '0 10px' }}
              />
              {newPassword && confirmPassword && newPassword !== confirmPassword && (
                <span style={{ fontSize: '11px', color: '#9B2C1F' }}>Passwords do not match.</span>
              )}
            </div>

            {passwordSuccess && (
              <div style={{ background: '#EBF5EE', color: '#2E7D4F', padding: '8px 12px', borderRadius: '6px', fontSize: '12px' }}>
                Credentials updated and logged to audit trail.
              </div>
            )}

            <button
              type="submit"
              disabled={!currentPassword || newPassword.length < 8 || newPassword !== confirmPassword}
              style={{
                marginTop: '6px',
                height: '38px',
                borderRadius: '6px',
                border: 'none',
                background: '#3A271C',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '13px',
                cursor: 'pointer',
                opacity: !currentPassword || newPassword.length < 8 || newPassword !== confirmPassword ? 0.5 : 1,
              }}
            >
              Update Password
            </button>
          </form>
        </div>

        {/* Active Sessions */}
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Globe size={18} color="#3A271C" />
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              Active Administrator Sessions
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13px', marginBottom: '20px' }}>
            <div style={{ border: '1px solid #EBF5EE', background: '#F8FAF9', padding: '12px', borderRadius: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <strong>Current Session (This device)</strong>
                <span style={{ fontSize: '11px', color: '#2E7D4F', fontWeight: 600 }}>ACTIVE NOW</span>
              </div>
              <div style={{ fontSize: '12px', color: '#6F665D' }}>
                Chrome 128 · Windows 11 · Chennai, India (192.168.1.42)
              </div>
            </div>

            {!otherSessionsTerminated && (
              <div style={{ border: '1px solid #E4DED5', padding: '12px', borderRadius: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <strong>Admin Bastion HQ</strong>
                  <span style={{ fontSize: '11px', color: '#6F665D' }}>3 days ago</span>
                </div>
                <div style={{ fontSize: '12px', color: '#6F665D' }}>
                  Firefox 129 · macOS Sonoma · Bengaluru HQ (10.0.12.8)
                </div>
              </div>
            )}
          </div>

          {!otherSessionsTerminated ? (
            <button
              onClick={handleTerminateOtherSessions}
              style={{
                width: '100%',
                height: '38px',
                borderRadius: '6px',
                border: '1px solid #9B2C1F',
                background: '#ffffff',
                color: '#9B2C1F',
                fontWeight: 600,
                fontSize: '13px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <LogOut size={14} /> Terminate All Other Sessions
            </button>
          ) : (
            <div style={{ fontSize: '12px', color: '#2E7D4F', fontWeight: 500, textAlign: 'center' }}>
              All other concurrent sessions terminated.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

