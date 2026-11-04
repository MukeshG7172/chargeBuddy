'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  User,
  Building,
  Mail,
  MapPin,
  Leaf,
  LogOut,
  CheckCircle2,
  Globe,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { mockFleetCompany, USE_MOCKS } from '@/src/mocks/fleet'

export default function FleetProfilePage({ onShowToast }) {
  const router = useRouter()
  const { user, logout } = useAuth()

  const [managerName, setManagerName] = useState(mockFleetCompany.managerName)
  const [email, setEmail] = useState(mockFleetCompany.managerEmail)
  const [language, setLanguage] = useState('en') // 'en' | 'ta'
  const [saving, setSaving] = useState(false)

  const handleSaveProfile = (e) => {
    e.preventDefault()
    setSaving(true)
    setTimeout(() => {
      setSaving(false)
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: 'Fleet manager profile updated successfully.',
        })
      }
    }, 400)
  }

  const handleSignOut = async () => {
    if (logout) {
      await logout()
    }
    router.push('/login')
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
          Fleet Manager Profile
        </h1>
        <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
          Operations credentials, assigned company hub, and decarbonization constants.
        </p>
      </div>

      {/* Form Card */}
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
          Manager Credentials
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
              Full Name
            </label>
            <input
              type="text"
              value={managerName}
              onChange={(e) => setManagerName(e.target.value)}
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
              Email Address (Login ID)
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
              Operating Company & Hub
            </label>
            <input
              type="text"
              value={`${mockFleetCompany.name} (Chennai)`}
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

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
              Portal Language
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
          }}
        >
          {saving ? 'Saving…' : 'Save profile'}
        </button>
      </form>

      {/* CO2 Emissions Configuration Constants Card (Read Only) */}
      <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '24px' }}>
        <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: '0 0 14px 0', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Leaf size={16} style={{ color: '#2E7D4F' }} /> Configured Decarbonization Constants
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px', fontSize: '12px' }}>
          <div style={{ background: '#F6F3EE', padding: '12px', borderRadius: '6px', border: '1px solid #E4DED5' }}>
            <span style={{ color: '#6F665D' }}>Diesel Van Factor</span>
            <div style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>
              {mockFleetCompany.dieselFactorKgPerKm} kg / km
            </div>
          </div>

          <div style={{ background: '#F6F3EE', padding: '12px', borderRadius: '6px', border: '1px solid #E4DED5' }}>
            <span style={{ color: '#6F665D' }}>Grid Emission Factor</span>
            <div style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>
              {mockFleetCompany.gridFactorKgPerKwh} kg / kWh
            </div>
          </div>

          <div style={{ background: '#F6F3EE', padding: '12px', borderRadius: '6px', border: '1px solid #E4DED5' }}>
            <span style={{ color: '#6F665D' }}>Fleet Avg Mileage</span>
            <div style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>
              {mockFleetCompany.evKmPerKwh} km / kWh
            </div>
          </div>
        </div>
      </div>

      {/* Sign Out Card */}
      <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915' }}>Active Fleet Session</div>
          <div style={{ fontSize: '12px', color: '#6F665D', marginTop: '2px' }}>Sign out of dispatch terminal on this workstation</div>
        </div>

        <button
          onClick={handleSignOut}
          style={{
            height: '36px',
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
          <LogOut size={15} /> Sign out
        </button>
      </div>
    </div>
  )
}

