'use client'

import { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Zap,
  CalendarCheck,
  TrendingUp,
  Star,
  AlertOctagon,
  User,
  Bell,
  Lock,
  ChevronDown,
  ShieldCheck,
  AlertTriangle,
  LogOut,
  ExternalLink,
  X,
  CheckCircle2,
  Info,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import {
  mockHostChargers,
  mockHostVerification,
  mockHostNotifications,
  USE_MOCKS,
} from '@/src/mocks/host'
import { apiGet } from '@/lib/api'

export const HOST_SIDEBAR_ITEMS = [
  { key: 'overview', label: 'Overview', path: '/host', icon: LayoutDashboard },
  { key: 'chargers', label: 'Chargers', path: '/host/chargers', icon: Zap },
  { key: 'bookings', label: 'Bookings', path: '/host/bookings', icon: CalendarCheck },
  { key: 'earnings', label: 'Earnings', path: '/host/earnings', icon: TrendingUp },
  { key: 'reviews', label: 'Reviews', path: '/host/reviews', icon: Star },
  { key: 'disputes', label: 'Disputes', path: '/host/disputes', icon: AlertOctagon },
  { key: 'profile', label: 'Profile', path: '/host/profile', icon: User },
]

export default function HostLayout({
  children,
  currentSection = 'overview',
  activeChargerId,
  onChangeCharger,
  kycStatus = 'APPROVED', // 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED'
  onKycStatusChange,
  externalToast = null, // { type, message, undoAction } raised by a child page
  onDismissExternalToast = null,
}) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, logout } = useAuth()

  const [chargers, setChargers] = useState(mockHostChargers)
  const [selectedCharger, setSelectedCharger] = useState(mockHostChargers[0])
  const [unreadCount, setUnreadCount] = useState(2)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [showChargerMenu, setShowChargerMenu] = useState(false)
  const [notifications, setNotifications] = useState(mockHostNotifications)
  const [showNotifDrawer, setShowNotifDrawer] = useState(false)

  // Toast Notification state
  const [toast, setToast] = useState(null) // { type: 'success' | 'error' | 'info', message: '', undoAction: fn }

  // Load host's real live chargers
  useEffect(() => {
    let isMounted = true
    async function loadLiveChargers() {
      try {
        const res = await apiGet('/chargers/my-listings')
        const list = res?.data || res
        if (isMounted && Array.isArray(list) && list.length > 0) {
          const mapped = list.map((c) => ({
            id: c.id,
            name: c.title || c.name || 'EV Charger',
            status: c.status === 'AVAILABLE' ? 'ACTIVE' : c.status || 'ACTIVE',
            address: c.address,
            pricePerKwh: c.pricePerKwh,
            powerOutputKw: c.powerOutputKw,
          }))
          setChargers(mapped)
          const matched = mapped.find((c) => c.id === activeChargerId)
          if (matched) {
            setSelectedCharger(matched)
          } else {
            setSelectedCharger(mapped[0])
            if (onChangeCharger) onChangeCharger(mapped[0].id)
          }
        }
      } catch (err) {
        console.warn('HostLayout: using mock chargers fallback:', err)
      }
    }
    loadLiveChargers()
    return () => {
      isMounted = false
    }
  }, [activeChargerId, onChangeCharger])

  // Sync selected charger
  useEffect(() => {
    if (activeChargerId) {
      const found = chargers.find((c) => c.id === activeChargerId)
      if (found) setSelectedCharger(found)
    }
  }, [activeChargerId, chargers])

  // Verification Gate Redirect
  // If host's KYC status is not APPROVED, every /host/** route except /host/verification and /host/profile redirects to /host/verification
  const isKycApproved = kycStatus === 'APPROVED'
  const isWhitelistedPage = pathname === '/host/verification' || pathname === '/host/profile'

  useEffect(() => {
    if (!isKycApproved && !isWhitelistedPage) {
      router.replace('/host/verification')
    }
  }, [isKycApproved, isWhitelistedPage, router])

  const showToast = (message, type = 'success', undoAction = null) => {
    setToast({ message, type, undoAction })
    if (!undoAction) {
      setTimeout(() => setToast(null), 4000)
    } else {
      setTimeout(() => setToast(null), 10000) // 10s for undo toasts
    }
  }

  // Child pages raise toasts through HostView; fall back to the layout's own toast.
  const activeToast = externalToast
    ? { message: externalToast.message, type: externalToast.type || 'success', undoAction: externalToast.undoAction || null }
    : toast

  const navigateTo = (path) => {
    router.push(path)
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#F6F3EE',
        color: '#1E1915',
        fontFamily: '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* ── TOP BAR (Height 60px, hairline border #E4DED5) ────────────────── */}
      <header
        style={{
          height: '60px',
          background: '#FFFFFF',
          borderBottom: '1px solid #E4DED5',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 24px',
          position: 'sticky',
          top: 0,
          zIndex: 40,
        }}
      >
        {/* Brand Logo & Tag */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            onClick={() => navigateTo('/host')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '15px',
              color: '#3A271C',
            }}
          >
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '6px',
                background: '#F0A500',
                display: 'grid',
                placeItems: 'center',
                color: '#3A271C',
              }}
            >
              <Zap size={16} />
            </div>
            <span>ChargeBuddy Host</span>
          </div>

          <span style={{ color: '#E4DED5', fontSize: '18px' }}>|</span>

          {/* Active Charger Selector Dropdown */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setShowChargerMenu(!showChargerMenu)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: '#F6F3EE',
                border: '1px solid #E4DED5',
                borderRadius: '6px',
                padding: '6px 12px',
                fontSize: '12.5px',
                fontWeight: 500,
                color: '#1E1915',
                cursor: 'pointer',
              }}
            >
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: selectedCharger.status === 'ACTIVE' ? '#2E7D4F' : '#9A5B00',
                }}
              />
              <span>{selectedCharger.name}</span>
              <ChevronDown size={14} color="#6F665D" />
            </button>

            {showChargerMenu && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  marginTop: '4px',
                  background: '#FFFFFF',
                  border: '1px solid #E4DED5',
                  borderRadius: '6px',
                  minWidth: '260px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                  zIndex: 50,
                  overflow: 'hidden',
                }}
              >
                <div style={{ padding: '8px 12px', fontSize: '11px', color: '#6F665D', fontWeight: 600, borderBottom: '1px solid #E4DED5' }}>
                  SELECT ACTIVE CHARGER
                </div>
                {chargers.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setSelectedCharger(ch)
                      if (onChangeCharger) onChangeCharger(ch.id)
                      setShowChargerMenu(false)
                    }}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: selectedCharger.id === ch.id ? '#F6F3EE' : '#FFFFFF',
                      border: 'none',
                      borderBottom: '1px solid #F6F3EE',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontSize: '12px',
                    }}
                  >
                    <div>
                      <strong style={{ display: 'block', color: '#1E1915' }}>{ch.name}</strong>
                      <span style={{ fontSize: '11px', color: '#6F665D' }}>{ch.connectorType} · {ch.powerOutputKw} kW</span>
                    </div>
                    <span
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 600,
                        color: ch.status === 'ACTIVE' ? '#2E7D4F' : '#9A5B00',
                      }}
                    >
                      {ch.status}
                    </span>
                  </button>
                ))}
                <div style={{ padding: '8px', background: '#FAFAFA', borderTop: '1px solid #E4DED5' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setShowChargerMenu(false)
                      navigateTo('/host/chargers/new')
                    }}
                    style={{
                      width: '100%',
                      padding: '6px',
                      borderRadius: '6px',
                      background: '#F0A500',
                      color: '#3A271C',
                      border: 'none',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    + Add New Charger
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Controls: KYC Tag, Notifications, Avatar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {/* KYC Status Pill */}
          <div
            onClick={() => navigateTo('/host/verification')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: '6px',
              fontSize: '11.5px',
              fontWeight: 600,
              cursor: 'pointer',
              background: isKycApproved ? '#EBF5EE' : kycStatus === 'PENDING' ? '#FEF6E7' : '#FBEAE9',
              color: isKycApproved ? '#2E7D4F' : kycStatus === 'PENDING' ? '#9A5B00' : '#B42323',
              border: `1px solid ${isKycApproved ? '#C3E6CD' : kycStatus === 'PENDING' ? '#F9DEAF' : '#F4BDBA'}`,
            }}
          >
            {isKycApproved ? <ShieldCheck size={14} /> : <AlertTriangle size={14} />}
            <span>
              {isKycApproved ? 'Verified Host' : kycStatus === 'PENDING' ? 'KYC In Review' : 'KYC Required'}
            </span>
          </div>

          {/* Notification Bell */}
          <button
            type="button"
            onClick={() => setShowNotifDrawer(true)}
            style={{
              position: 'relative',
              background: '#F6F3EE',
              border: '1px solid #E4DED5',
              borderRadius: '6px',
              width: '34px',
              height: '34px',
              display: 'grid',
              placeItems: 'center',
              color: '#1E1915',
              cursor: 'pointer',
            }}
            title="View notifications"
          >
            <Bell size={16} />
            {unreadCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '6px',
                  right: '6px',
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  background: '#F0A500',
                  border: '1.5px solid #FFFFFF',
                }}
              />
            )}
          </button>

          {/* User Profile Avatar */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '6px',
                background: '#3A271C',
                color: '#F0A500',
                border: 'none',
                fontWeight: 700,
                fontSize: '12px',
                cursor: 'pointer',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              SM
            </button>

            {showProfileMenu && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  marginTop: '4px',
                  background: '#FFFFFF',
                  border: '1px solid #E4DED5',
                  borderRadius: '6px',
                  minWidth: '220px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                  zIndex: 50,
                  padding: '6px 0',
                }}
              >
                <div style={{ padding: '8px 14px', borderBottom: '1px solid #E4DED5' }}>
                  <strong style={{ display: 'block', fontSize: '13px', color: '#1E1915' }}>Senthil Murugan</strong>
                  <span style={{ fontSize: '11px', color: '#6F665D' }}>host@chargebuddy.in</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu(false)
                    navigateTo('/host/profile')
                  }}
                  style={{
                    width: '100%',
                    padding: '8px 14px',
                    textAlign: 'left',
                    background: 'none',
                    border: 'none',
                    fontSize: '12px',
                    color: '#1E1915',
                    cursor: 'pointer',
                  }}
                >
                  Host Profile & Payout Settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu(false)
                    navigateTo('/driver')
                  }}
                  style={{
                    width: '100%',
                    padding: '8px 14px',
                    textAlign: 'left',
                    background: 'none',
                    border: 'none',
                    fontSize: '12px',
                    color: '#1E1915',
                    cursor: 'pointer',
                  }}
                >
                  Switch to Driver View
                </button>
                <div style={{ borderTop: '1px solid #E4DED5', margin: '4px 0' }} />
                <button
                  type="button"
                  onClick={() => {
                    if (logout) logout()
                    navigateTo('/login')
                  }}
                  style={{
                    width: '100%',
                    padding: '8px 14px',
                    textAlign: 'left',
                    background: 'none',
                    border: 'none',
                    fontSize: '12px',
                    color: '#B42323',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <LogOut size={14} />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── VERIFICATION GATE WARNING BANNER ──────────────────────────────── */}
      {!isKycApproved && (
        <div
          style={{
            background: kycStatus === 'PENDING' ? '#FEF6E7' : '#FBEAE9',
            borderBottom: `1px solid ${kycStatus === 'PENDING' ? '#F9DEAF' : '#F4BDBA'}`,
            padding: '10px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '12.5px',
            color: kycStatus === 'PENDING' ? '#9A5B00' : '#B42323',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Lock size={15} />
            <span>
              {kycStatus === 'PENDING'
                ? 'Your verification is under review (1-2 business days). Host features are locked until approved.'
                : 'Account Verification Required: Submit your government ID and EB details to activate your chargers.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('/host/verification')}
            style={{
              padding: '4px 12px',
              borderRadius: '6px',
              background: '#F0A500',
              color: '#3A271C',
              border: 'none',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {kycStatus === 'PENDING' ? 'Check Status' : 'Verify Identity Now'}
          </button>
        </div>
      )}

      {/* ── MAIN BODY: 240px SIDEBAR + MAX 1120px CONTENT AREA ────────────── */}
      <div style={{ display: 'flex', minHeight: 'calc(100vh - 60px)' }}>
        {/* Left Sidebar (240px, flat surface, 1px border) */}
        <aside
          style={{
            width: '240px',
            minWidth: '240px',
            maxWidth: '240px',
            background: '#FFFFFF',
            borderRight: '1px solid #E4DED5',
            padding: '18px 12px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          {/* Nav Items */}
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {HOST_SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon
              const isLocked = !isKycApproved && item.key !== 'verification' && item.key !== 'profile'
              const isActive =
                item.key === 'overview'
                  ? pathname === '/host' || pathname === '/host/'
                  : pathname.startsWith(item.path)

              return (
                <button
                  key={item.key}
                  type="button"
                  disabled={isLocked}
                  onClick={() => !isLocked && navigateTo(item.path)}
                  title={isLocked ? 'Locked until KYC is approved' : item.label}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    background: isActive ? '#F6F3EE' : 'transparent',
                    border: 'none',
                    color: isLocked ? '#A89F95' : isActive ? '#3A271C' : '#6F665D',
                    fontWeight: isActive ? 600 : 500,
                    fontSize: '13px',
                    cursor: isLocked ? 'not-allowed' : 'pointer',
                    transition: 'all 0.15s ease',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Icon size={16} color={isLocked ? '#A89F95' : isActive ? '#F0A500' : '#6F665D'} />
                    <span>{item.label}</span>
                  </div>
                  {isLocked && <Lock size={13} color="#A89F95" />}
                </button>
              )
            })}
          </nav>

          {/* Quick Help & TNEB Grid Status footer */}
          <div
            style={{
              padding: '12px',
              borderRadius: '6px',
              background: '#F6F3EE',
              border: '1px solid #E4DED5',
              fontSize: '11px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', color: '#2E7D4F', fontWeight: 600 }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#2E7D4F' }} />
              <span>TNEB Grid: Normal</span>
            </div>
            <span style={{ color: '#6F665D' }}>Base tariff: ₹7.50/kWh (Tier 1A)</span>
          </div>
        </aside>

        {/* Content Area (Max width 1120px) */}
        <main
          style={{
            flex: 1,
            padding: '28px 36px',
            maxWidth: '1120px',
            margin: '0 auto',
            width: '100%',
          }}
        >
          {children}
        </main>
      </div>

      {/* ── NOTIFICATIONS SIDE DRAWER (Page H11) ──────────────────────────── */}
      {showNotifDrawer && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.4)',
            zIndex: 100,
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <div
            style={{
              width: '380px',
              maxWidth: '90vw',
              background: '#FFFFFF',
              height: '100%',
              borderLeft: '1px solid #E4DED5',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Drawer Header */}
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid #E4DED5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <strong style={{ fontSize: '15px', color: '#1E1915' }}>Notifications</strong>
                <span style={{ display: 'block', fontSize: '11px', color: '#6F665D' }}>Real-time host alerts</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setNotifications((list) => list.map((n) => ({ ...n, read: true })))
                    setUnreadCount(0)
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '11px',
                    color: '#F0A500',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  Mark all read
                </button>
                <button
                  type="button"
                  onClick={() => setShowNotifDrawer(false)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6F665D' }}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Notification list */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px' }}>
              {notifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    setShowNotifDrawer(false)
                    navigateTo(item.targetUrl)
                  }}
                  style={{
                    padding: '12px',
                    borderRadius: '6px',
                    border: '1px solid #E4DED5',
                    background: item.read ? '#FFFFFF' : '#F6F3EE',
                    marginBottom: '8px',
                    cursor: 'pointer',
                    position: 'relative',
                  }}
                >
                  {!item.read && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '12px',
                        right: '12px',
                        width: '7px',
                        height: '7px',
                        borderRadius: '50%',
                        background: '#F0A500',
                      }}
                    />
                  )}
                  <strong style={{ display: 'block', fontSize: '12.5px', color: '#1E1915', marginBottom: '3px' }}>
                    {item.title}
                  </strong>
                  <p style={{ margin: 0, fontSize: '11.5px', color: '#6F665D', lineHeight: 1.4 }}>
                    {item.description}
                  </p>
                  <span style={{ display: 'block', fontSize: '10px', color: '#A89F95', marginTop: '6px' }}>
                    {item.category} · {item.timestamp}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── TOAST CONTAINER (Floating at bottom-right) ─────────────────────── */}
      {activeToast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: '#1E1915',
            color: '#FFFFFF',
            padding: '12px 18px',
            borderRadius: '6px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            fontSize: '12.5px',
            zIndex: 9999,
            border: '1px solid #3A271C',
            maxWidth: '420px',
          }}
        >
          {activeToast.type === 'success' && <CheckCircle2 size={16} color="#2E7D4F" />}
          {activeToast.type === 'error' && <AlertTriangle size={16} color="#B42323" />}
          {activeToast.type === 'info' && <Info size={16} color="#F0A500" />}
          <span style={{ flex: 1 }}>{activeToast.message}</span>
          {activeToast.undoAction && (
            <button
              type="button"
              onClick={() => {
                activeToast.undoAction()
                setToast(null)
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#F0A500',
                fontWeight: 700,
                fontSize: '12px',
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Undo
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setToast(null)
              if (onDismissExternalToast) onDismissExternalToast()
            }}
            style={{ background: 'none', border: 'none', color: '#A89F95', cursor: 'pointer' }}
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  )
}

