'use client'

import { fleetTabs } from '@/data/navItems'

const driverNavItems = [
  ['/driver', 'Find Charger'],
  ['/booking', 'My Booking Ticket'],
  ['/driver/navigation', 'Turn-by-Turn Route'],
  ['/help', 'Help Center'],
]

const bookingNavItems = [
  ['/booking', 'Charging Pass & QR'],
  ['/booking/reschedule', 'Reschedule Slot'],
  ['/driver', 'Back to Live Map'],
  ['/help', 'Support Guidelines'],
]

export default function PageNav({ pathname, onNavigate }) {
  if (pathname === '/login') return null

  const isFleet = pathname.startsWith('/fleet')
  const isBooking = pathname.startsWith('/booking')

  let items = driverNavItems
  if (isFleet) {
    items = fleetTabs.map((t) => [t.path, t.label])
  } else if (isBooking) {
    items = bookingNavItems
  }

  return (
    <nav className="page-nav" aria-label="Primary navigation">
      {items.map(([path, label]) => {
        const isActive = pathname === path || (path !== '/fleet' && path !== '/driver' && pathname.startsWith(path + '/'))
        return (
          <button
            key={path}
            className={isActive ? 'active' : ''}
            onClick={() => onNavigate(path)}
            type="button"
          >
            {label}
          </button>
        )
      })}
    </nav>
  )
}
