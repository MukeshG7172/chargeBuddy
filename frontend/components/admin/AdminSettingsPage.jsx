'use client'

import { useState } from 'react'
import {
  Settings,
  Save,
  CheckCircle2,
  AlertCircle,
  Shield,
  Percent,
  Clock,
  MapPin,
  Bell,
} from 'lucide-react'
import {
  mockAdminSettings,
  mockAdminAuditLog,
} from '@/src/mocks/admin'

export default function AdminSettingsPage({ onShowToast }) {
  const [settings, setSettings] = useState(mockAdminSettings)
  const [isSaving, setIsSaving] = useState(false)

  const handleChange = (group, key, value) => {
    setSettings((prev) => ({
      ...prev,
      [group]: {
        ...prev[group],
        [key]: value,
      },
    }))
  }

  const handleSave = () => {
    setIsSaving(true)
    setTimeout(() => {
      const auditId = `AUD-${Math.floor(1000 + Math.random() * 9000)}`
      mockAdminAuditLog.unshift({
        id: auditId,
        timestamp: new Date().toISOString(),
        adminName: 'Admin (You)',
        action: 'PLATFORM_SETTINGS_UPDATED',
        targetEntity: 'Global System Parameters',
        reason: 'Updated commission rates, cancellation cutoff, and geofence tolerances',
      })

      setIsSaving(false)
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: 'Platform configuration updated across all clusters',
          auditId,
        })
      }
    }, 400)
  }

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
      {/* Title & Save */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', margin: '0 0 4px 0' }}>
            Platform System Settings
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: 0 }}>
            Configure global business rules, driver check-in timeouts, platform commission, and webhook integrations.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={isSaving}
          style={{
            height: '38px',
            padding: '0 20px',
            borderRadius: '6px',
            border: 'none',
            background: '#F0A500',
            color: '#1E1915',
            fontWeight: 600,
            fontSize: '13px',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Save size={16} /> {isSaving ? 'Updating...' : 'Save Configuration'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
        {/* 1. Booking Rules */}
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Clock size={18} color="#3A271C" />
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              Booking & Rescheduling Rules
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13px' }}>
            <div>
              <label style={{ display: 'block', fontWeight: 500, color: '#1E1915', marginBottom: '4px' }}>
                Max Advance Reservation (Days)
              </label>
              <input
                type="number"
                value={settings.booking?.maxAdvanceDays || 7}
                onChange={(e) => handleChange('booking', 'maxAdvanceDays', Number(e.target.value))}
                style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #E4DED5', padding: '0 10px' }}
              />
              <span style={{ fontSize: '11px', color: '#6F665D' }}>Drivers cannot book slots further ahead than this window.</span>
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 500, color: '#1E1915', marginBottom: '4px' }}>
                Free Cancellation Cutoff (Hours)
              </label>
              <input
                type="number"
                value={settings.booking?.cancellationCutoffHours || 2}
                onChange={(e) => handleChange('booking', 'cancellationCutoffHours', Number(e.target.value))}
                style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #E4DED5', padding: '0 10px' }}
              />
              <span style={{ fontSize: '11px', color: '#6F665D' }}>Cancellations within this window forfeit 50% booking fee to host.</span>
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 500, color: '#1E1915', marginBottom: '4px' }}>
                Driver Arrival Grace Period (Minutes)
              </label>
              <input
                type="number"
                value={settings.booking?.gracePeriodMinutes || 15}
                onChange={(e) => handleChange('booking', 'gracePeriodMinutes', Number(e.target.value))}
                style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #E4DED5', padding: '0 10px' }}
              />
              <span style={{ fontSize: '11px', color: '#6F665D' }}>Time before slot is marked as No-Show.</span>
            </div>
          </div>
        </div>

        {/* 2. Check-in & Security */}
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Shield size={18} color="#2E7D4F" />
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              Check-in & Geofence Security
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13px' }}>
            <div>
              <label style={{ display: 'block', fontWeight: 500, color: '#1E1915', marginBottom: '4px' }}>
                Max Failed OTP Attempts Before Lockout
              </label>
              <input
                type="number"
                value={settings.checkin?.maxFailedOtp || 3}
                onChange={(e) => handleChange('checkin', 'maxFailedOtp', Number(e.target.value))}
                style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #E4DED5', padding: '0 10px' }}
              />
              <span style={{ fontSize: '11px', color: '#6F665D' }}>Triggers manual admin reset requirement.</span>
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 500, color: '#1E1915', marginBottom: '4px' }}>
                Geofence Radius (Meters)
              </label>
              <input
                type="number"
                value={settings.checkin?.geofenceMeters || 50}
                onChange={(e) => handleChange('checkin', 'geofenceMeters', Number(e.target.value))}
                style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #E4DED5', padding: '0 10px' }}
              />
              <span style={{ fontSize: '11px', color: '#6F665D' }}>Driver phone GPS must fall within radius to reveal gate OTP.</span>
            </div>

            <div style={{ paddingTop: '8px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={settings.checkin?.requireHostConfirmation ?? true}
                  onChange={(e) => handleChange('checkin', 'requireHostConfirmation', e.target.checked)}
                />
                <span style={{ fontWeight: 500 }}>Require Host manual check-in acceptance</span>
              </label>
            </div>
          </div>
        </div>

        {/* 3. Platform Economics */}
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Percent size={18} color="#9A5B00" />
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              Platform Economics & Commission
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13px' }}>
            <div>
              <label style={{ display: 'block', fontWeight: 500, color: '#1E1915', marginBottom: '4px' }}>
                Platform Commission Fee (%)
              </label>
              <input
                type="number"
                step="0.5"
                value={settings.pricing?.commissionPct || 12}
                onChange={(e) => handleChange('pricing', 'commissionPct', Number(e.target.value))}
                style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #E4DED5', padding: '0 10px' }}
              />
              <span style={{ fontSize: '11px', color: '#6F665D' }}>Deducted from driver session payments before host payout.</span>
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 500, color: '#1E1915', marginBottom: '4px' }}>
                Floor Tariff Minimum (₹ / kWh)
              </label>
              <input
                type="number"
                value={settings.pricing?.minPricePerUnit || 8}
                onChange={(e) => handleChange('pricing', 'minPricePerUnit', Number(e.target.value))}
                style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #E4DED5', padding: '0 10px' }}
              />
              <span style={{ fontSize: '11px', color: '#6F665D' }}>Prevents predatory below-cost dumping.</span>
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 500, color: '#1E1915', marginBottom: '4px' }}>
                Statutory GST Rate (%)
              </label>
              <input
                type="number"
                value={settings.pricing?.gstPct || 18}
                onChange={(e) => handleChange('pricing', 'gstPct', Number(e.target.value))}
                style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #E4DED5', padding: '0 10px' }}
              />
              <span style={{ fontSize: '11px', color: '#6F665D' }}>Applied to convenience fee portion.</span>
            </div>
          </div>
        </div>

        {/* 4. Notifications & Webhooks */}
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Bell size={18} color="#1A56DB" />
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              Dispatch & Webhooks
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13px' }}>
            <div>
              <label style={{ display: 'block', fontWeight: 500, color: '#1E1915', marginBottom: '4px' }}>
                Event Webhook Dispatch URL
              </label>
              <input
                type="text"
                value={settings.notifications?.webhookUrl || 'https://api.chargebuddy.in/v1/events/dispatch'}
                onChange={(e) => handleChange('notifications', 'webhookUrl', e.target.value)}
                style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #E4DED5', padding: '0 10px' }}
              />
              <span style={{ fontSize: '11px', color: '#6F665D' }}>Receives telemetry and booking lifecycle hooks.</span>
            </div>

            <div style={{ paddingTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={settings.notifications?.smsAlerts ?? true}
                  onChange={(e) => handleChange('notifications', 'smsAlerts', e.target.checked)}
                />
                <span style={{ fontWeight: 500 }}>Enable transactional SMS for driver OTPs</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={settings.notifications?.whatsappAlerts ?? true}
                  onChange={(e) => handleChange('notifications', 'whatsappAlerts', e.target.checked)}
                />
                <span style={{ fontWeight: 500 }}>Enable WhatsApp booking confirmations to hosts</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

