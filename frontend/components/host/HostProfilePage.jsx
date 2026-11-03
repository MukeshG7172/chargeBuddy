'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  User,
  Mail,
  Phone,
  ShieldCheck,
  CreditCard,
  Globe,
  LogOut,
  AlertTriangle,
  CheckCircle2,
  Lock,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { mockHostEarnings, mockHostVerification, USE_MOCKS } from '@/src/mocks/host'

export default function HostProfilePage({ onShowToast }) {
  const router = useRouter()
  const { user, logout } = useAuth()

  const [fullName, setFullName] = useState(user?.fullName || 'Senthil Murugan')
  const [email, setEmail] = useState(user?.email || 'host@chargebuddy.in')
  const [phone, setPhone] = useState('+91 94440 18291')
  const [language, setLanguage] = useState('en') // 'en' | 'ta'
  const [upiId, setUpiId] = useState(mockHostEarnings.payoutUpiId)
  const [saving, setSaving] = useState(false)
  const [showDeactivateDialog, setShowDeactivateDialog] = useState(false)
  const [confirmText, setConfirmText] = useState('')

  const handleSaveProfile = (e) => {
    e.preventDefault()
    setSaving(true)
    setTimeout(() => {
      setSaving(false)
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: 'Profile settings saved successfully.',
        })
      }
    }, 400)
  }

  const handleLogout = async () => {
    if (logout) {
      await logout()
    }
    router.push('/login')
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
          Host Profile & Preferences
        </h1>
        <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
          Manage your host contact details, language, and payout credentials.
        </p>
      </div>

      {/* Profile Form Card */}
      <form
        onSubmit={handleSaveProfile}
        style={{
          background: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #E4DED5',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
          Personal Information
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              style={{
                width: '100%',
                height: '38px',
                padding: '0 12px',
                background: '#F6F3EE',
                border: '1px solid #E4DED5',
                borderRadius: '6px',
                fontSize: '13px',
                color: '#1E1915',
                outline: 'none',
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
              Email Address
            </label>
            <input
              type="email"
              value={email}
              disabled
              style={{
                width: '100%',
                height: '38px',
                padding: '0 12px',
                background: '#f3efea',
                border: '1px solid #E4DED5',
                borderRadius: '6px',
                fontSize: '13px',
                color: '#6F665D',
                cursor: 'not-allowed',
              }}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
              Mobile Phone
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              style={{
                width: '100%',
                height: '38px',
                padding: '0 12px',
                background: '#F6F3EE',
                border: '1px solid #E4DED5',
                borderRadius: '6px',
                fontSize: '13px',
                color: '#1E1915',
                outline: 'none',
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
              Portal Language (next-intl)
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                style={{
                  flex: 1,
                  height: '38px',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  background: language === 'en' ? '#3A271C' : '#F6F3EE',
                  color: language === 'en' ? '#ffffff' : '#1E1915',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ta')}
                style={{
                  flex: 1,
                  height: '38px',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  background: language === 'ta' ? '#3A271C' : '#F6F3EE',
                  color: language === 'ta' ? '#ffffff' : '#1E1915',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                தமிழ் (Tamil)
              </button>
            </div>
          </div>
        </div>

        {/* KYC Verification Status Box */}
        <div style={{ background: '#F6F3EE', padding: '16px', borderRadius: '6px', border: '1px solid #E4DED5', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: '#1E1915', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <ShieldCheck size={16} style={{ color: '#2E7D4F' }} /> Government Identity Verification
            </div>
            <div style={{ fontSize: '12px', color: '#6F665D', marginTop: '2px' }}>
              Aadhaar Card ending with •••• 8912 & TANGEDCO Consumer #04-182-019-912 verified
            </div>
          </div>
          <button
            type="button"
            onClick={() => router.push('/host/verification')}
            style={{
              padding: '6px 12px',
              background: '#ffffff',
              border: '1px solid #E4DED5',
              borderRadius: '6px',
              fontSize: '12px',
              color: '#1E1915',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            View KYC file
          </button>
        </div>

        <button
          type="submit"
          disabled={saving}
          style={{
            height: '38px',
            alignSelf: 'flex-start',
            padding: '0 20px',
            background: '#F0A500',
            border: 'none',
            borderRadius: '6px',
            color: '#1E1915',
            fontSize: '13px',
            fontWeight: 600,
            cursor: saving ? 'not-allowed' : 'pointer',
            opacity: saving ? 0.6 : 1,
          }}
        >
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
      </form>

      {/* Payout Information Card */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #E4DED5',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
          Payout Destination
        </h3>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F6F3EE', padding: '14px', borderRadius: '6px', border: '1px solid #E4DED5' }}>
          <div>
            <div style={{ fontSize: '11px', color: '#6F665D', textTransform: 'uppercase' }}>Active UPI ID</div>
            <div style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', marginTop: '2px' }}>{upiId}</div>
          </div>
          <button
            onClick={() => router.push('/host/earnings')}
            style={{
              padding: '6px 12px',
              background: '#ffffff',
              border: '1px solid #E4DED5',
              borderRadius: '6px',
              fontSize: '12px',
              color: '#1E1915',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Manage in Earnings
          </button>
        </div>
      </div>

      {/* Account Session Actions */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #E4DED5',
          padding: '24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
            Session & Authentication
          </h3>
          <p style={{ fontSize: '12px', color: '#6F665D', margin: '2px 0 0 0' }}>
            Sign out of your host portal account on this device.
          </p>
        </div>

        <button
          onClick={handleLogout}
          style={{
            height: '38px',
            padding: '0 16px',
            background: '#ffffff',
            border: '1px solid #E4DED5',
            borderRadius: '6px',
            color: '#1E1915',
            fontSize: '13px',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
          }}
        >
          <LogOut size={16} /> Sign out
        </button>
      </div>

      {/* Danger Zone */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #fecaca',
          padding: '24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#b91c1c', margin: 0 }}>
            Deactivate Host Account
          </h3>
          <p style={{ fontSize: '12px', color: '#6F665D', margin: '2px 0 0 0' }}>
            Permanently withdraw all listed chargers and cancel any pending bookings.
          </p>
        </div>

        <button
          onClick={() => setShowDeactivateDialog(true)}
          style={{
            height: '36px',
            padding: '0 14px',
            background: '#ffffff',
            border: '1px solid #b91c1c',
            borderRadius: '6px',
            color: '#b91c1c',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Deactivate Account
        </button>
      </div>

      {/* Deactivate Account Confirmation Dialog */}
      {showDeactivateDialog && (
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#b91c1c' }}>
              <AlertTriangle size={20} />
              <h3 style={{ fontSize: '16px', fontWeight: 600, margin: 0 }}>Deactivate Host Account?</h3>
            </div>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '12px 0 16px 0', lineHeight: 1.5 }}>
              This will remove all your chargers from the driver map. Type <strong>DEACTIVATE</strong> below to confirm.
            </p>

            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DEACTIVATE"
              style={{
                width: '100%',
                height: '38px',
                padding: '0 12px',
                background: '#F6F3EE',
                border: '1px solid #E4DED5',
                borderRadius: '6px',
                fontSize: '13px',
                color: '#1E1915',
                outline: 'none',
                marginBottom: '20px',
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowDeactivateDialog(false)}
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
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmText !== 'DEACTIVATE'}
                onClick={handleLogout}
                style={{
                  height: '36px',
                  padding: '0 16px',
                  background: '#b91c1c',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: confirmText !== 'DEACTIVATE' ? 'not-allowed' : 'pointer',
                  opacity: confirmText !== 'DEACTIVATE' ? 0.5 : 1,
                }}
              >
                Confirm Deactivation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

