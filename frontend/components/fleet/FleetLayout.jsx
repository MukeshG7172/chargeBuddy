'use client'

import { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import {
  Map,
  Truck,
  Route,
  Zap,
  Repeat,
  Warehouse,
  AlertTriangle,
  BarChart3,
  Bell,
  User,
  LogOut,
  CheckCircle2,
  X,
  Info,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { mockFleetCompany, mockFleetAlerts, USE_MOCKS } from '@/src/mocks/fleet'

export const FLEET_TABS = [
  { key: 'map', label: 'Live map', path: '/fleet', icon: Map },
  { key: 'vehicles', label: 'Vehicles', path: '/fleet/vehicles', icon: Truck },
  { key: 'routes', label: 'Routes', path: '/fleet/routes', icon: Route },
  { key: 'recurring', label: 'Recurring', path: '/fleet/recurring', icon: Repeat },
  { key: 'depots', label: 'Depot chargers', path: '/fleet/depots', icon: Warehouse },
  { key: 'alerts', label: 'Alerts', path: '/fleet/alerts', icon: AlertTriangle, badgeCount: 1 },
  { key: 'reports', label: 'Reports', path: '/fleet/reports', icon: BarChart3 },
]

export default function FleetLayout({
  children,
  activeTab = 'map',
  onShowToast,
}) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, logout } = useAuth()

  const [toast, setToast] = useState(null)
  const [showUserMenu, setShowUserMenu] = useState(false)

  // Handle toast display
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 5000)
    return () => clearTimeout(timer)
  }, [toast])

  const openAlertsCount = mockFleetAlerts.filter((a) => a.status === 'Open').length

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#F6F3EE',
        fontFamily: "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, sans-serif",
        color: '#1E1915',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top Bar with Brand + Navigation Tabs */}
      <header
        style={{
          background: '#3A271C',
          color: '#ffffff',
          borderBottom: '1px solid #2a1b13',
          position: 'sticky',
          top: 0,
          zIndex: 50,
        }}
      >
        <div
          style={{
            maxWidth: '1440px',
            margin: '0 auto',
            padding: '0 20px',
            height: '56px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {/* Brand & Hub info */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              onClick={() => router.push('/fleet')}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
            >
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  background: '#F0A500',
                  color: '#1E1915',
                  borderRadius: '6px',
                  display: 'grid',
                  placeItems: 'center',
                  fontWeight: 800,
                  fontSize: '14px',
                }}
              >
                ⚡
              </div>
              <span style={{ fontSize: '15px', fontWeight: 600, letterSpacing: '-0.3px', color: '#ffffff' }}>
                ChargeBuddy Fleet
              </span>
            </div>

            <div
              style={{
                height: '18px',
                width: '1px',
                background: 'rgba(255,255,255,0.2)',
              }}
            />

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#ded9d3' }}>
              <span style={{ fontWeight: 600, color: '#F0A500' }}>{mockFleetCompany.name}</span>
              <span>•</span>
              <span>Chennai Hub</span>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav style={{ display: 'flex', alignItems: 'center', gap: '4px', height: '100%' }}>
            {FLEET_TABS.map((tab) => {
              const isCurrent =
                tab.path === '/fleet'
                  ? pathname === '/fleet'
                  : pathname.startsWith(tab.path)

              return (
                <button
                  key={tab.key}
                  onClick={() => router.push(tab.path)}
                  style={{
                    height: '56px',
                    padding: '0 14px',
                    background: 'transparent',
                    border: 'none',
                    borderBottom: isCurrent ? '3px solid #F0A500' : '3px solid transparent',
                    color: isCurrent ? '#ffffff' : '#b0a9a1',
                    fontSize: '13px',
                    fontWeight: isCurrent ? 600 : 500,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!isCurrent) e.currentTarget.style.color = '#ffffff'
                  }}
                  onMouseLeave={(e) => {
                    if (!isCurrent) e.currentTarget.style.color = '#b0a9a1'
                  }}
                >
                  <span>{tab.label}</span>
                  {tab.key === 'alerts' && openAlertsCount > 0 && (
                    <span
                      style={{
                        background: '#9B2C1F',
                        color: '#ffffff',
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '1px 5px',
                        borderRadius: '10px',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {openAlertsCount}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Right quick tools: notifications, profile */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              onClick={() => router.push('/fleet/notifications')}
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '6px',
                background: 'rgba(255,255,255,0.08)',
                border: 'none',
                color: '#ffffff',
                cursor: 'pointer',
                display: 'grid',
                placeItems: 'center',
                position: 'relative',
              }}
              title="Notifications"
            >
              <Bell size={16} />
              <span
                style={{
                  position: 'absolute',
                  top: '6px',
                  right: '6px',
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  background: '#F0A500',
                }}
              />
            </button>

            <button
              onClick={() => router.push('/fleet/profile')}
              style={{
                height: '32px',
                padding: '0 10px',
                borderRadius: '6px',
                background: 'rgba(255,255,255,0.08)',
                border: 'none',
                color: '#ffffff',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '12px',
                fontWeight: 600,
              }}
            >
              <div
                style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  background: '#F0A500',
                  color: '#1E1915',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: '10px',
                }}
              >
                SP
              </div>
              <span>Sundar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main style={{ flex: 1, padding: '24px 20px', maxWidth: '1440px', width: '100%', margin: '0 auto' }}>
        {children}
      </main>

      {/* Global Toast */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: toast.type === 'error' ? '#9B2C1F' : '#1E1915',
            color: '#ffffff',
            padding: '12px 18px',
            borderRadius: '6px',
            fontSize: '13px',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            zIndex: 9999,
            boxShadow: '0 4px 14px rgba(0,0,0,0.2)',
          }}
        >
          {toast.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} style={{ color: '#F0A500' }} />}
          <span>{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            style={{ background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer', marginLeft: '6px' }}
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  )
}

