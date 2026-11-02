'use client'

import { CircleHelp, LogOut, Zap, Ticket, Truck, Home, ShieldCheck } from 'lucide-react'
import Brand from './Brand'
import { useAuth } from '@/context/AuthContext'

export default function Topbar({ view, onNavigate, onLogout }) {
  const { user, logout, getInitials } = useAuth()
  const getRoleBadge = () => {
    if (view === 'fleet') {
      return (
        <div className="active-role-pill fleet">
          <Truck size={13} />
          <span>Fleet Manager (UPS)</span>
        </div>
      )
    }
    if (view === 'host') {
      return (
        <div className="active-role-pill host">
          <Home size={13} />
          <span>Host Portal</span>
        </div>
      )
    }
    if (view === 'admin') {
      return (
        <div className="active-role-pill admin">
          <ShieldCheck size={13} />
          <span>Admin Console</span>
        </div>
      )
    }
    if (view === 'booking') {
      return (
        <div className="active-role-pill booking">
          <Ticket size={13} />
          <span>Booking Ticket</span>
        </div>
      )
    }
    return (
      <div className="active-role-pill driver">
        <Zap size={13} />
        <span>Driver App</span>
      </div>
    )
  }

  const handleLogout = () => {
    logout()
    if (onLogout) {
      onLogout()
    } else {
      onNavigate('/login')
    }
  }

  const getHomePath = () => {
    if (view === 'fleet') return '/fleet'
    if (view === 'host') return '/host'
    if (view === 'admin') return '/admin'
    if (view === 'booking') return '/booking'
    return '/driver'
  }

  return (
    <div className="topbar">
      <div className="topbar-inner">
        <button
          className="brand brand-button"
          onClick={() => onNavigate(getHomePath())}
          aria-label="Go to portal home"
          type="button"
        >
          <Brand />
        </button>

        {/* Current Active Workspace Role Pill */}
        <div className="topbar-role-container">
          {getRoleBadge()}
        </div>

        {/* Right Top Actions */}
        <div className="top-actions">
          <button
            className="top-icon"
            onClick={() => onNavigate('/help')}
            aria-label="Open help"
            type="button"
            title="Help center"
          >
            <CircleHelp size={17} />
          </button>
          <button
            className="top-language"
            onClick={() => onNavigate('/settings')}
            type="button"
            title="Settings"
          >
            EN
          </button>
          <button
            className="avatar avatar-button"
            onClick={() => onNavigate('/profile')}
            aria-label="Open profile"
            type="button"
            title={user ? `${user.fullName || 'User'} (${user.email || user.role})` : 'User profile'}
          >
            {user?.fullName
              ? getInitials(user.fullName)
              : view === 'fleet'
              ? 'UPS'
              : view === 'host'
              ? 'HP'
              : view === 'admin'
              ? 'AD'
              : view === 'booking'
              ? 'BK'
              : 'RK'}
          </button>
          <button
            className="topbar-logout-btn"
            onClick={handleLogout}
            aria-label="Log out or switch portal"
            type="button"
            title="Log out / Switch portal"
          >
            <LogOut size={14} />
            <span>Switch Role</span>
          </button>
        </div>
      </div>
    </div>
  )
}
