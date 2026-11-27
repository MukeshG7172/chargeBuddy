/**
 * Slot maths and conflict rules. These mirror BookingService on the backend so the
 * driver sees a problem before submitting. The server still has the final say.
 */

export const STEP_MINUTES = 30
const MIN_SESSION_MINUTES = 15
const MAX_SESSION_MINUTES = 24 * 60
// Same constants BookingService.calculateEstimatedCost uses.
const DELIVERY_EFFICIENCY = 0.85
const DEFAULT_POWER_KW = 7.4
const DEFAULT_PRICE_PER_KWH = 13.5
const DEFAULT_PRICE_PER_HOUR = 40
const MIN_KWH_BILL = 15

const ACTIVE_STATUSES = ['PENDING', 'CONFIRMED', 'RESCHEDULED', 'IN_PROGRESS']

const pad = (n) => String(n).padStart(2, '0')

/** Local calendar date as YYYY-MM-DD (toISOString would shift it to UTC). */
export const toDateKey = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

export const addDays = (date, days) => {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

/** LocalDateTime string the backend expects: no zone suffix. */
export const toLocalDateTime = (date) =>
  `${toDateKey(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`

const clock = (date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`
const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm).split(':').map(Number)
  return h * 60 + m
}
/** 1 = Monday … 7 = Sunday */
const isoDay = (date) => date.getDay() || 7
const appliesOn = (entry, date) => entry.dayOfWeek == null || entry.dayOfWeek === isoDay(date)

export const formatTime = (date) =>
  date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase()

export const formatDay = (date, now = new Date()) => {
  const key = toDateKey(date)
  if (key === toDateKey(now)) return 'Today'
  if (key === toDateKey(addDays(now, 1))) return 'Tomorrow'
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
}

export const formatRange = (start, end) => `${formatTime(start)} – ${formatTime(end)}`

/** Energy and time needed to move the battery from currentSoc to targetSoc. */
export function chargeNeed({ batteryKwh, currentSoc, targetSoc, powerKw }) {
  const battery = Number(batteryKwh)
  if (!(battery > 0)) return { error: 'Enter your battery capacity in kWh.' }
  if (targetSoc <= currentSoc) return { error: 'Target charge must be higher than current charge.' }

  const kwh = (battery * (targetSoc - currentSoc)) / 100
  const hours = kwh / ((powerKw ?? DEFAULT_POWER_KW) * DELIVERY_EFFICIENCY)
  // Round up to the next quarter hour so the target is reached.
  const minutes = Math.max(MIN_SESSION_MINUTES, Math.ceil((hours * 60) / 15) * 15)
  if (minutes > MAX_SESSION_MINUTES) {
    return { error: 'This charge needs more than 24 hours here. Lower the target or pick a faster charger.' }
  }
  return { kwh, hours, minutes }
}

/** The amount the server will record for a slot of this length. */
export function estimateCost(charger, minutes) {
  const hours = minutes / 60
  if (charger.pricingModel === 'PER_HOUR') {
    return Number(charger.pricePerHour ?? DEFAULT_PRICE_PER_HOUR) * hours
  }
  const kwh = (charger.powerOutputKw ?? DEFAULT_POWER_KW) * hours * DELIVERY_EFFICIENCY
  return Math.max(MIN_KWH_BILL, Number(charger.pricePerKwh ?? DEFAULT_PRICE_PER_KWH) * kwh)
}

function quietHit(charger, start, end) {
  const s = toMinutes(clock(start))
  const e = toMinutes(clock(end))
  return (charger.quietHours ?? []).find((q) => {
    if (!appliesOn(q, start) || !q.quietStart || !q.quietEnd) return false
    const qs = toMinutes(q.quietStart)
    const qe = toMinutes(q.quietEnd)
    if (qs < qe) return s < qe && e > qs
    return s > qs || s < qe || e > qs || e < qe
  })
}

function outsideHostHours(charger, start, end) {
  const slots = charger.availabilitySlots ?? []
  if (slots.length === 0) return false
  const s = toMinutes(clock(start))
  const e = toMinutes(clock(end))
  return !slots.some(
    (a) => appliesOn(a, start) && s >= toMinutes(a.startTime) && e <= toMinutes(a.endTime)
  )
}

/**
 * Problems with a slot. `blocking` ones would be rejected by the server.
 * @param taken slots the server has already refused: [{ chargerId, start, end }]
 */
export function slotIssues({ charger, start, end, bookings = [], taken = [], excludeId, now = new Date() }) {
  const issues = []
  const overlaps = (from, to) => start < to && end > from

  if (start.getTime() < now.getTime() - 10 * 60 * 1000) {
    issues.push({ kind: 'past', blocking: true, message: 'Start time is in the past.' })
  }

  const quiet = quietHit(charger, start, end)
  if (quiet) {
    issues.push({
      kind: 'quiet',
      blocking: true,
      message: `Overlaps quiet hours ${quiet.quietStart} – ${quiet.quietEnd}${quiet.reason ? ` (${quiet.reason})` : ''}.`,
    })
  }

  if (outsideHostHours(charger, start, end)) {
    issues.push({ kind: 'closed', blocking: true, message: 'Outside the host’s operating hours.' })
  }

  bookings
    .filter((b) => b.id !== excludeId && ACTIVE_STATUSES.includes(b.status))
    .filter((b) => overlaps(new Date(b.startTime), new Date(b.endTime)))
    .forEach((b) => {
      const here = b.chargerId === charger.id
      const when = formatRange(new Date(b.startTime), new Date(b.endTime))
      issues.push({
        kind: 'booking',
        blocking: here,
        message: here
          ? `You already have a booking here, ${when}.`
          : `You also have a booking at ${b.chargerTitle || 'another charger'}, ${when}.`,
      })
    })

  if (taken.some((t) => t.chargerId === charger.id && overlaps(t.start, t.end))) {
    issues.push({ kind: 'taken', blocking: true, message: 'This slot is already reserved on this charger.' })
  }

  return issues
}

/** Every start time on a day, each with its end time and issues. */
export function daySlots({ dateKey, minutes, now = new Date(), ...context }) {
  const slots = []
  for (let offset = 0; offset < 24 * 60; offset += STEP_MINUTES) {
    const start = new Date(`${dateKey}T00:00:00`)
    start.setMinutes(offset)
    if (start < now) continue
    const end = new Date(start.getTime() + minutes * 60000)
    slots.push({ time: clock(start), start, end, issues: slotIssues({ ...context, start, end, now }) })
  }
  return slots
}
