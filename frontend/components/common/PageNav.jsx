'use client'

import {
  driverNavItems,
  hostNavItems,
  fleetNavItems,
  adminNavItems,
} from '@/data/navItems'
import { Star } from 'lucide-react'

export default function PageNav({ pathname, onNavigate }) {
  if (pathname === '/login' || pathname === '/') return null

  // Remove top nav bar for driver & booking flows (replaced by guided sequential flow from Instant Book)
  if (pathname.startsWith('/driver') || pathname.startsWith('/booking')) {
    return null
  }

  const isAdmin = pathname.startsWith('/admin')
  const isHost = pathname.startsWith('/host')
  const isFleet = pathname.startsWith('/fleet')

  let items = fleetNavItems
  let roleClass = 'fleet'

  if (isAdmin) {
    items = adminNavItems
    roleClass = 'admin'
  } else if (isHost) {
    items = hostNavItems
    roleClass = 'host'
  }

  return (
    <nav className={`page-nav ${roleClass}`} aria-label="Portal section navigation">
      <div className="page-nav-inner">
        {items.map((item) => {
          const isActive =
            pathname === item.path ||
            (item.path !== '/fleet' &&
              item.path !== '/driver' &&
              item.path !== '/host' &&
              item.path !== '/admin' &&
              pathname.startsWith(item.path + '/'))

          return (
            <button
              key={item.path}
              className={`nav-tab-btn ${isActive ? 'active' : ''}`}
              onClick={() => onNavigate(item.path)}
              type="button"
            >
              {item.starred && <Star size={11} className="nav-star-icon" fill="currentColor" />}
              <span>{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
