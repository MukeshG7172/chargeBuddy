// Pure helpers for the host dashboard. Every number comes from API data.
import { impactFor } from '@/components/session/impact'

export const PERIODS = [
  { key: 'today', label: 'Today' },
  { key: '7days', label: '7 days' },
  { key: 'month', label: 'This month' },
  { key: 'all', label: 'All time' },
]

export const STATUS_META = {
  AVAILABLE: { label: 'Available', headline: 'Online & Ready for Dispatch', tone: 'bg-[#5CFD80] text-[#00732C]', dot: 'bg-[#006E2A]' },
  BUSY: { label: 'In use', headline: 'Charging in Progress', tone: 'bg-[#5CFD80] text-[#00732C]', dot: 'bg-[#006E2A]' },
  OFFLINE: { label: 'Offline', headline: 'Offline, hidden from drivers', tone: 'bg-[#E0E9F2] text-[#47464A]', dot: 'bg-[#47464A]' },
  MAINTENANCE: { label: 'Maintenance', headline: 'Under Maintenance', tone: 'bg-[#FEF3C7] text-[#92400E]', dot: 'bg-[#F59E0B]' },
}

const UPCOMING = ['PENDING', 'CONFIRMED', 'RESCHEDULED', 'IN_PROGRESS']
const CHECKABLE = ['CONFIRMED', 'RESCHEDULED']

const toDate = (value) => {
  const date = value ? new Date(value) : null
  return date && !Number.isNaN(date.getTime()) ? date : null
}

const startOfDay = (date, offset = 0) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset)

export const formatInr = (value, digits = 0) =>
  `₹${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`

export const formatTime = (value) =>
  toDate(value)?.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase() || '—'

export function formatDayLabel(value, now) {
  const date = toDate(value)
  if (!date) return 'Date unknown'
  const diff = Math.round((startOfDay(date) - startOfDay(now)) / 86400000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
}

export const initialsOf = (name) =>
  (name || 'EV Driver')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')

/** Splits bookings into the four slot tabs, soonest first (completed: newest first). */
export function groupBookings(bookings, now) {
  const tomorrow = startOfDay(now, 1)
  const dayAfter = startOfDay(now, 2)
  const today = startOfDay(now)
  const groups = { today: [], tomorrow: [], later: [], completed: [] }

  for (const booking of bookings) {
    if (booking.status === 'COMPLETED') {
      groups.completed.push(booking)
      continue
    }
    if (!UPCOMING.includes(booking.status)) continue
    const start = toDate(booking.startTime)
    if (!start) continue
    const end = toDate(booking.endTime) || start
    // Skip today's slots that have already ended unless the session is still running.
    if (booking.status !== 'IN_PROGRESS' && end <= now) continue
    // A running session stays under Today even if it began yesterday.
    if (booking.status === 'IN_PROGRESS' || (start >= today && start < tomorrow)) groups.today.push(booking)
    else if (start >= tomorrow && start < dayAfter) groups.tomorrow.push(booking)
    else if (start >= dayAfter) groups.later.push(booking)
  }

  const byStart = (a, b) => new Date(a.startTime) - new Date(b.startTime)
  groups.today.sort(byStart)
  groups.tomorrow.sort(byStart)
  groups.later.sort(byStart)
  groups.completed.sort((a, b) => byStart(b, a))
  return groups
}

/** The booking that should get the primary check-in button. */
export function nextCheckIn(todayBookings, now) {
  return todayBookings.find((b) => CHECKABLE.includes(b.status) && toDate(b.endTime) > now) || null
}

export const isCheckable = (booking) => CHECKABLE.includes(booking.status)

/** Booked share of today's published availability, or null when no hours are published. */
export function slotUtilisation(charger, todayBookings, now) {
  const weekday = now.getDay() || 7 // backend: 1 = Monday ... 7 = Sunday
  const minutes = (hhmm) => {
    const [h, m] = String(hhmm || '').split(':').map(Number)
    return Number.isFinite(h) ? h * 60 + (m || 0) : null
  }
  const open = (charger?.availabilitySlots || [])
    .filter((s) => s.dayOfWeek == null || s.dayOfWeek === weekday)
    .reduce((sum, s) => {
      const from = minutes(s.startTime)
      const to = minutes(s.endTime)
      return from == null || to == null || to <= from ? sum : sum + (to - from)
    }, 0)
  if (!open) return null
  const booked = todayBookings.reduce((sum, b) => {
    const from = toDate(b.startTime)
    const to = toDate(b.endTime)
    return from && to ? sum + Math.max(0, (to - from) / 60000) : sum
  }, 0)
  return Math.min(100, Math.round((booked / open) * 100))
}

function periodStart(period, now) {
  if (period === 'today') return startOfDay(now)
  if (period === '7days') return startOfDay(now, -6)
  if (period === 'month') return new Date(now.getFullYear(), now.getMonth(), 1)
  return null
}

/**
 * Earnings and energy for a period, from the wallet summary.
 * The API returns only the latest 20 settlements, so `partial` flags totals
 * that may be missing older sessions.
 */
export function walletMetrics(wallet, period, now) {
  if (!wallet) return null
  const all = wallet.recentSettlements || []
  const from = periodStart(period, now)
  const inRange = from ? all.filter((s) => toDate(s.completedAt) >= from) : all
  const sum = (list, key) => list.reduce((total, item) => total + Number(item[key] || 0), 0)

  const truncated = Number(wallet.totalSettledSessions || 0) > all.length
  const dates = all.map((s) => toDate(s.completedAt)).filter(Boolean)
  const oldest = dates.length ? Math.min(...dates) : null
  const covers = (date) => !truncated || (oldest != null && date != null && oldest < date)

  // Month-to-date against the same span of last month, only when fully known.
  let trendPct = null
  if (period === 'month') {
    const previousStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const previousEnd = Math.min(previousStart.getTime() + (now - from), from.getTime())
    const previous = sum(
      all.filter((s) => {
        const date = toDate(s.completedAt)
        return date >= previousStart && date <= previousEnd
      }),
      'hostEarnings'
    )
    if (previous > 0 && covers(previousStart)) {
      trendPct = Math.round(((sum(inRange, 'hostEarnings') - previous) / previous) * 100)
    }
  }

  const energyKwh = sum(inRange, 'energyDeliveredKwh')
  const sessions = period === 'all' ? Number(wallet.totalSettledSessions || 0) : inRange.length

  return {
    earnings: period === 'all' ? Number(wallet.lifetimeEarnings || 0) : sum(inRange, 'hostEarnings'),
    earningsPartial: period !== 'all' && !covers(from),
    energyKwh,
    energyPartial: period === 'all' ? truncated : !covers(from),
    avgKwh: inRange.length ? energyKwh / inRange.length : null,
    sessions,
    co2Kg: impactFor(energyKwh).netCo2SavedKg,
    trendPct,
    bars: [...inRange]
      .sort((a, b) => new Date(a.completedAt) - new Date(b.completedAt))
      .slice(-12)
      .map((s) => Number(s.hostEarnings || 0)),
  }
}

/** Downloads bookings as CSV. Check-in codes are deliberately left out. */
export function exportBookingsCsv(bookings) {
  const columns = [
    ['Booking ID', 'id'],
    ['Charger', 'chargerTitle'],
    ['Driver', 'driverName'],
    ['Vehicle', 'vehicleMakeModel'],
    ['Plate', 'vehicleRegNumber'],
    ['Start', 'startTime'],
    ['End', 'endTime'],
    ['Status', 'status'],
    ['Estimated cost (INR)', 'estimatedCost'],
    ['Final cost (INR)', 'finalCost'],
  ]
  const cell = (value) => {
    let text = value == null ? '' : String(value)
    // Stop spreadsheet apps from running user-entered text as a formula.
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
    return `"${text.replace(/"/g, '""')}"`
  }
  const rows = [
    columns.map(([title]) => cell(title)).join(','),
    ...bookings.map((b) => columns.map(([, key]) => cell(b[key])).join(',')),
  ]
  const url = URL.createObjectURL(new Blob(['﻿' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `chargebuddy-host-bookings-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
