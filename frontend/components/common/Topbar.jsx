'use client'

import { CircleHelp, LogOut, Zap, Ticket, Truck } from 'lucide-react'
import Brand from './Brand'

export default function Topbar({ view, onNavigate, onLogout }) {
  const getRoleBadge = () => {
    if (view === 'fleet') {
      return (
        <div className="active-role-pill fleet">
          <Truck size={13} />
          <span>Fleet Dispatcher</span>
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
    if (onLogout) {
      onLogout()
    } else {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('chargebuddy_session')
      }
      onNavigate('/login')
    }
  }

  return (
    <div className="topbar">
      <div className="topbar-inner">
        <button
          className="brand brand-button"
          onClick={() => onNavigate(view === 'fleet' ? '/fleet' : view === 'booking' ? '/booking' : '/driver')}
          aria-label="Go to portal home"
          type="button"
        >
          <Brand />
        </button>

        {/* Current Active Workspace Role Pill (Replaced view-switcher) */}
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
            title="User profile"
          >
            {view === 'fleet' ? 'DF' : view === 'booking' ? 'BK' : 'RK'}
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
