// Derived booking figures. The formulas mirror the backend services.
import { formatDayLabel, formatTime } from './dashboard/dashboardData'

const HOST_SHARE = 0.95 // PaymentService: host keeps 95%
const CHARGING_EFFICIENCY = 0.85 // BookingService.calculateEstimatedCost

export function slotLabel(booking, now = new Date()) {
  return `${formatDayLabel(booking.startTime, now)}, ${formatTime(booking.startTime)} – ${formatTime(booking.endTime)}`
}

/** Expected kWh for the slot, or null. The API has no requested-energy field. */
export function estimatedKwh(booking) {
  const hours = (new Date(booking.endTime) - new Date(booking.startTime)) / 3600000
  const power = Number(booking.powerOutputKw)
  return hours > 0 && power > 0 ? power * hours * CHARGING_EFFICIENCY : null
}

/** What the host should receive, or null when the booking has no cost yet. */
export function payoutEstimate(booking) {
  const cost = booking.finalCost ?? booking.estimatedCost
  return cost == null ? null : Number(cost) * HOST_SHARE
}
