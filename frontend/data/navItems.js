export const driverNavItems = [
  { path: '/driver', label: 'Grid map search', starred: true },
  { path: '/driver/charger-details', label: 'Charger details', starred: false },
  { path: '/driver/book', label: 'Book, reschedule', starred: true },
  { path: '/booking', label: 'Ticket QR + code', starred: true },
  { path: '/driver/live-session', label: 'Live session', starred: false },
  { path: '/driver/payment', label: 'UPI QR payment', starred: true },
  { path: '/driver/trip-planner', label: 'Trip planner', starred: true },
  { path: '/driver/impact', label: 'Impact, reviews', starred: true },
]

export const hostNavItems = [
  { path: '/host', label: 'KYC verification', starred: false },
  { path: '/host/add-charger', label: 'Add charger', starred: false },
  { path: '/host/slots', label: 'Slots, quiet hrs', starred: true },
  { path: '/host/checkin-codes', label: 'Check-in codes', starred: true },
  { path: '/host/pricing-hint', label: 'Pricing hint', starred: true },
  { path: '/host/earnings', label: 'Earnings', starred: false },
  { path: '/host/reviews', label: 'Reviews, issues', starred: false },
]

export const fleetNavItems = [
  { path: '/fleet/vehicles', label: 'Fleet vehicles', starred: false },
  { path: '/fleet/routes', label: 'Daily routes', starred: true },
  { path: '/fleet/charging-plan', label: 'Charging plan', starred: true },
  { path: '/fleet/recurring', label: 'Recurring slots', starred: true },
  { path: '/fleet', label: 'Live ops map', starred: true },
  { path: '/fleet/alerts', label: 'At-risk alerts', starred: true },
  { path: '/fleet/kpis', label: 'Fleet KPIs', starred: true },
]

export const adminNavItems = [
  { path: '/admin', label: 'Host approvals', starred: false },
  { path: '/admin/disputes', label: 'Disputes', starred: false },
  { path: '/admin/platform-stats', label: 'Platform stats', starred: false },
  { path: '/admin/grid-heatmap', label: 'Grid heat map', starred: true },
  { path: '/admin/users-chargers', label: 'Users, chargers', starred: false },
]

export const fleetTabs = fleetNavItems

export const mainNavItems = [
  ['/driver', 'Driver'],
  ['/host', 'Host'],
  ['/fleet', 'Fleet manager'],
  ['/admin', 'Admin'],
]
