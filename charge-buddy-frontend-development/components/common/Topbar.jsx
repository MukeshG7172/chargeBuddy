'use client'

import { CircleHelp } from 'lucide-react'
import Brand from './Brand'

export default function Topbar({ view, onNavigate }) {
  return (
    <div className="topbar">
      <div className="topbar-inner">
        <button
          className="brand brand-button"
          onClick={() => onNavigate('/driver')}
          aria-label="Go to driver home"
          type="button"
        >
          <Brand />
        </button>

        <div className="view-switcher">
          <button
            className={view === 'driver' ? 'active' : ''}
            onClick={() => onNavigate('/driver')}
            type="button"
          >
            Driver app
          </button>
          <button
            className={view === 'booking' ? 'active' : ''}
            onClick={() => onNavigate('/booking')}
            type="button"
          >
            Booking ticket
          </button>
          <button
            className={view === 'fleet' ? 'active' : ''}
            onClick={() => onNavigate('/fleet')}
            type="button"
          >
            Fleet dashboard
          </button>
        </div>

        <div className="top-actions">
          <button
            className="top-icon"
            onClick={() => onNavigate('/help')}
            aria-label="Open help"
            type="button"
          >
            <CircleHelp size={17} />
          </button>
          <button
            className="top-language"
            onClick={() => onNavigate('/settings')}
            type="button"
          >
            EN
          </button>
          <button
            className="avatar avatar-button"
            onClick={() => onNavigate('/profile')}
            aria-label="Open profile"
            type="button"
          >
            RK
          </button>
        </div>
      </div>
    </div>
  )
}

