'use client'

import { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import {
  ShieldCheck,
  LayoutDashboard,
  FileCheck,
  Users,
  Zap,
  CalendarCheck,
  AlertOctagon,
  CreditCard,
  BarChart3,
  Truck,
  Settings,
  Activity,
  History,
  User,
  LogOut,
  X,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import {
  mockAdminVerifications,
  mockAdminDisputes,
  mockAdminPayments,
  mockAdminSystemHealth,
  USE_MOCKS,
} from '@/src/mocks/admin'

export const ADMIN_SIDEBAR_ITEMS = [
  { key: 'overview', label: 'Overview', path: '/admin', icon: LayoutDashboard },
  { key: 'verifications', label: 'Verifications', path: '/admin/verifications', icon: FileCheck, getBadge: (p) => p.pendingVerifications },
  { key: 'users', label: 'Users', path: '/admin/users', icon: Users },
  { key: 'chargers', label: 'Chargers', path: '/admin/chargers', icon: Zap },
  { key: 'bookings', label: 'Bookings', path: '/admin/bookings', icon: CalendarCheck },
  { key: 'disputes', label: 'Disputes', path: '/admin/disputes', icon: AlertOctagon, getBadge: (p) => p.overdueDisputes, isRed: true },
  { key: 'payments', label: 'Payments', path: '/admin/payments', icon: CreditCard, getBadge: (p) => p.failedPayments },
  { key: 'analytics', label: 'Analytics', path: '/admin/analytics', icon: BarChart3 },
  { key: 'fleet', label: 'Fleet accounts', path: '/admin/fleet', icon: Truck },
  { key: 'settings', label: 'Settings', path: '/admin/settings', icon: Settings },
  { key: 'system', label: 'System health', path: '/admin/system', icon: Activity, getBadge: (p) => p.deadLettersCount },
  { key: 'audit', label: 'Audit log', path: '/admin/audit', icon: History },
  { key: 'profile', label: 'Profile', path: '/admin/profile', icon: User },
]

export default function AdminLayout({
  children,
  activeSection = 'overview',
  toast,
  setToast,
}) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, logout } = useAuth()

  // Dynamic counts for attention badges
  const pendingVerifications = mockAdminVerifications.filter((v) => v.status === 'Pending').length
  const overdueDisputes = mockAdminDisputes.filter((d) => d.status === 'Open' || d.status === 'Under review').length
  const failedPayments = mockAdminPayments.filter((p) => p.status === 'Failed').length
  const deadLettersCount = mockAdminSystemHealth.deadLetters.length

  const badgeProps = {
    pendingVerifications,
    overdueDisputes,
    failedPayments,
    deadLettersCount,
  }

  // Toast auto-clear
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => {
      if (setToast) setToast(null)
    }, 6000)
    return () => clearTimeout(timer)
  }, [toast, setToast])

  const handleLogout = async () => {
    if (logout) await logout()
    router.push('/login')
  }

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
      {/* Top Header Bar */}
      <header
        style={{
          background: '#1E1915',
          color: '#ffffff',
          height: '56px',
          borderBottom: '1px solid #332b24',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 24px',
          position: 'sticky',
          top: 0,
          zIndex: 40,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            onClick={() => router.push('/admin')}
            style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
          >
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '6px',
                background: '#F0A500',
                color: '#1E1915',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 800,
                fontSize: '14px',
              }}
            >
              🛡️
            </div>
            <span style={{ fontSize: '15px', fontWeight: 600, color: '#ffffff', letterSpacing: '-0.3px' }}>
              ChargeBuddy Admin Console
            </span>
          </div>

          <div style={{ height: '18px', width: '1px', background: 'rgba(255,255,255,0.2)' }} />

          <span style={{ fontSize: '12px', color: '#ded9d3' }}>
            Production Oversight • Chennai Grid
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#ded9d3' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#2E7D4F' }} />
            <span>Audit Trail Active</span>
          </div>

          <div
            onClick={() => router.push('/admin/profile')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              background: 'rgba(255,255,255,0.08)',
              padding: '4px 10px',
              borderRadius: '6px',
            }}
          >
            <div
              style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                background: '#F0A500',
                color: '#1E1915',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 700,
                fontSize: '11px',
              }}
            >
              A
            </div>
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#ffffff' }}>Admin Desk</span>
          </div>

          <button
            onClick={handleLogout}
            style={{
              background: 'none',
              border: 'none',
              color: '#ded9d3',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
            }}
            title="Sign out of Administrator Session"
          >
            <LogOut size={15} />
          </button>
        </div>
      </header>

      {/* Main Body: Left Sidebar + Content Area */}
      <div style={{ display: 'flex', flex: 1 }}>
        {/* Left Sidebar (240px) */}
        <aside
          style={{
            width: '240px',
            minWidth: '240px',
            background: '#ffffff',
            borderRight: '1px solid #E4DED5',
            padding: '16px 10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          }}
        >
          {ADMIN_SIDEBAR_ITEMS.map((item) => {
            const isCurrent =
              item.path === '/admin'
                ? pathname === '/admin'
                : pathname.startsWith(item.path)

            const badgeVal = item.getBadge ? item.getBadge(badgeProps) : 0
            const Icon = item.icon

            return (
              <button
                key={item.key}
                onClick={() => router.push(item.path)}
                style={{
                  width: '100%',
                  height: '38px',
                  padding: '0 12px',
                  borderRadius: '6px',
                  border: 'none',
                  background: isCurrent ? '#F6F3EE' : 'transparent',
                  color: isCurrent ? '#1E1915' : '#6F665D',
                  fontWeight: isCurrent ? 600 : 500,
                  fontSize: '13px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  if (!isCurrent) e.currentTarget.style.background = '#FBF9F6'
                }}
                onMouseLeave={(e) => {
                  if (!isCurrent) e.currentTarget.style.background = 'transparent'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Icon size={16} style={{ color: isCurrent ? '#3A271C' : '#6F665D' }} />
                  <span>{item.label}</span>
                </div>

                {badgeVal > 0 && (
                  <span
                    style={{
                      background: item.isRed ? '#9B2C1F' : '#F0A500',
                      color: item.isRed ? '#ffffff' : '#1E1915',
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '1px 6px',
                      borderRadius: '10px',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {badgeVal}
                  </span>
                )}
              </button>
            )
          })}
        </aside>

        {/* Content Area (max width 1240px) */}
        <main style={{ flex: 1, padding: '24px 28px', maxWidth: '1240px', width: '100%', margin: '0 auto' }}>
          {children}
        </main>
      </div>

      {/* Audit-tagged Global Toast */}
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
            gap: '12px',
            zIndex: 9999,
            boxShadow: '0 4px 16px rgba(0,0,0,0.25)',
          }}
        >
          {toast.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} style={{ color: '#F0A500' }} />}
          <div>
            <div>{toast.message}</div>
            {toast.auditId && (
              <div style={{ fontSize: '11px', color: '#F0A500', marginTop: '2px', fontFamily: 'monospace' }}>
                Audit ID: #{toast.auditId}
              </div>
            )}
          </div>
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
