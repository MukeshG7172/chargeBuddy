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

export const adminNavItems = [
  { path: '/admin', label: 'Overview', starred: false },
  { path: '/admin/verifications', label: 'Verifications', starred: false },
  { path: '/admin/users', label: 'Users', starred: false },
  { path: '/admin/chargers', label: 'Chargers', starred: false },
  { path: '/admin/bookings', label: 'Bookings', starred: false },
  { path: '/admin/disputes', label: 'Disputes', starred: false },
  { path: '/admin/payments', label: 'Payments', starred: false },
  { path: '/admin/analytics', label: 'Analytics', starred: true },
]

export const mainNavItems = [
  ['/driver', 'Driver'],
  ['/host', 'Host'],
  ['/admin', 'Admin'],
]
