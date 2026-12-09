// Fields, validation and API mapping for the charger-setup screen.

export const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((short, i) => ({
  id: i + 1,
  short,
}))

export const EVERY_DAY = ALL_DAYS.map((day) => day.id)

/** Every value of the backend `ConnectorType` enum. */
export const CONNECTORS = [
  { value: 'TYPE_2', label: 'Type 2 AC', spec: '7 – 22 kW AC' },
  { value: 'CCS_2', label: 'CCS2 DC Fast', spec: 'High speed DC' },
  { value: 'BHARAT_AC001', label: 'GB/T Standard', spec: 'Bharat AC001' },
  { value: 'CHADEMO', label: 'CHAdeMO', spec: 'DC fast' },
  { value: 'THREE_PIN', label: '3-Pin 15A', spec: 'Slow AC' },
]

export const POWER_PRESETS = [
  { value: 7.4, note: 'Single Phase' },
  { value: 11, note: '3-Phase Opt.' },
  { value: 22, note: 'Three Phase' },
]

export const POWER_LIMITS = { min: 1, max: 350 }

const DC_CONNECTORS = new Set(['CCS_2', 'CHADEMO'])

/**
 * Government-permitted EV charging tariff bounds (TNERC LT-VII + MoP Guidelines 2024).
 * AC (Type 2, GB/T, 3-Pin) and DC Fast (CCS2, CHAdeMO) carry distinct ceilings.
 */
export const GOV_RATE_LIMITS = {
  AC: {
    PER_KWH: { min: 6.5, max: 16, unit: '/ kWh', step: 0.5 },
    PER_HOUR: { min: 25, max: 150, unit: '/ hour', step: 5 },
  },
  DC: {
    PER_KWH: { min: 6.5, max: 24, unit: '/ kWh', step: 0.5 },
    PER_HOUR: { min: 50, max: 300, unit: '/ hour', step: 10 },
  },
}

export function getRateLimits(pricingModel = 'PER_KWH', connectorType = 'TYPE_2') {
  const tier = DC_CONNECTORS.has(connectorType) ? 'DC' : 'AC'
  const model = pricingModel === 'PER_HOUR' ? 'PER_HOUR' : 'PER_KWH'
  return GOV_RATE_LIMITS[tier][model]
}

/** Default fallback bounds (AC tier). */
export const RATE_LIMITS = {
  PER_KWH: GOV_RATE_LIMITS.AC.PER_KWH,
  PER_HOUR: GOV_RATE_LIMITS.AC.PER_HOUR,
}

export const ACCESS_NOTE_PRESETS = [
  'Ring the bell beside the gate',
  'Enter 6-digit PIN on wallbox screen',
  'Driveway gate open 06:00 to 22:00',
  'Park inside the gate, not on the road',
]

export const DEFAULT_FORM = {
  // Step 1: hardware, tariff, quiet hours
  title: '',
  connectorType: 'TYPE_2',
  powerOutputKw: 7.4,
  pricingModel: 'PER_KWH',
  baseRate: 12.5,
  quietEnabled: true,
  quietStart: '22:00',
  quietEnd: '06:00',
  quietDays: EVERY_DAY,
  quietReason: 'Residential quiet hours',
  operatingStart: '06:00',
  operatingEnd: '22:00',
  availableDays: EVERY_DAY,
  // Step 2: location and access
  address: 'Plot 42, 2nd Avenue, Anna Nagar East, Chennai',
  pincode: '600040',
  lat: 13.08502,
  lng: 80.21014,
  gridArea: 'Chennai West - Anna Nagar East (Zone 8)',
  accessNotes: 'Enter 6-digit PIN on wallbox screen. Driveway gate open 06:00 to 22:00.',
  // Carried, not rendered
  checkinPasscode: '2026',
  status: 'AVAILABLE',
}

/** Changing any of these means the stored schedule must be rewritten. */
export const QUIET_FIELDS = ['quietEnabled', 'quietStart', 'quietEnd', 'quietDays']
export const SLOT_FIELDS = ['operatingStart', 'operatingEnd']

/** "HH:mm" -> minutes after midnight, or null when malformed. */
export function toMinutes(hhmm) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/.exec(String(hhmm || ''))
  return match ? Number(match[1]) * 60 + Number(match[2]) : null
}

/** A clock window as linear [start, end) ranges, so overnight windows compare correctly. */
const toRanges = (start, end) =>
  start < end
    ? [[start, end]]
    : [
        [start, 1440],
        [0, end],
      ]

export function windowsOverlap(aStart, aEnd, bStart, bEnd) {
  return toRanges(aStart, aEnd).some(([s1, e1]) =>
    toRanges(bStart, bEnd).some(([s2, e2]) => s1 < e2 && s2 < e1)
  )
}

/**
 * Validate quiet-hour fields independently of hardware or operating-window rules.
 * @returns {Object<string,string>} field -> message
 */
export function validateQuietHours(form) {
  const errors = {}
  if (!form.quietEnabled) return errors

  const start = toMinutes(form.quietStart)
  const end = toMinutes(form.quietEnd)
  if (start === null || end === null) {
    errors.quietRange = 'Set both a quiet-hours start and end time.'
  } else if (start === end) {
    errors.quietRange = 'Quiet hours cannot start and end at the same time.'
  }

  if (!form.quietDays?.length) {
    errors.quietDays = 'Select at least one day for quiet hours.'
  }

  return errors
}

/**
 * @param {boolean} checkSchedule false when editing and the stored schedule is left untouched
 * @returns {Object<string,string>} field -> message
 */
export function validateHardwareStep(form, { checkSchedule = true } = {}) {
  const errors = {}

  if (!String(form.title || '').trim()) {
    errors.title = 'Give your charger a name drivers will recognise.'
  }

  if (!CONNECTORS.some((c) => c.value === form.connectorType)) {
    errors.connectorType = 'Choose a connector type.'
  }

  const power = Number(form.powerOutputKw)
  if (!Number.isFinite(power) || power < POWER_LIMITS.min || power > POWER_LIMITS.max) {
    errors.powerOutputKw = `Power output must be between ${POWER_LIMITS.min} and ${POWER_LIMITS.max} kW.`
  }

  const limits = getRateLimits(form.pricingModel, form.connectorType)
  const rate = Number(form.baseRate)
  if (!Number.isFinite(rate) || rate < limits.min || rate > limits.max) {
    errors.baseRate = `Base rate must be within the government-permitted range (₹${limits.min} – ₹${limits.max} ${limits.unit}).`
  } else if (Math.abs(rate * 100 - Math.round(rate * 100)) > 1e-6) {
    errors.baseRate = 'Base rate can have at most 2 decimal places.'
  }

  if (!checkSchedule) return errors

  const openStart = toMinutes(form.operatingStart)
  const openEnd = toMinutes(form.operatingEnd)
  const openValid = openStart !== null && openEnd !== null && openStart !== openEnd
  if (!openValid) {
    errors.operatingRange = 'Set a bookable window with different start and end times.'
  }

  Object.assign(errors, validateQuietHours(form))

  if (form.quietEnabled && !errors.quietRange && openValid) {
    const start = toMinutes(form.quietStart)
    const end = toMinutes(form.quietEnd)
    if (windowsOverlap(start, end, openStart, openEnd)) {
      errors.quietRange = `Quiet hours (${form.quietStart}–${form.quietEnd}) overlap your bookable window (${form.operatingStart}–${form.operatingEnd}).`
    }
  }

  return errors
}

export function validateLocationStep(form) {
  const errors = {}

  if (!String(form.address || '').trim()) errors.address = 'Street address is required.'
  if (!/^\d{6}$/.test(String(form.pincode || '').trim())) {
    errors.pincode = 'Valid 6-digit postal PIN is required.'
  }
  if (!String(form.accessNotes || '').trim()) {
    errors.accessNotes = 'Gate access and start instructions are required.'
  }

  const lat = Number(form.lat)
  const lng = Number(form.lng)
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    errors.address = 'Drop the pin on the map to set your charger location.'
  }

  return errors
}

/** Human grid-area label from a reverse-geocoded address. */
export function deriveGridArea(address) {
  const parts = String(address || '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
  return parts.length < 2 ? 'Pinned location' : `Chennai West - ${parts[1]} (Zone 8)`
}

const uniqueDays = (list) =>
  [...new Set(list.map((item) => Number(item.dayOfWeek)).filter(Boolean))].sort((a, b) => a - b)

/** Extract quiet-hour form fields from a charger API object. */
export function quietFormFromCharger(data) {
  const quiet = data?.quietHours || []
  return {
    quietEnabled: quiet.length > 0,
    quietStart: quiet[0]?.quietStart || DEFAULT_FORM.quietStart,
    quietEnd: quiet[0]?.quietEnd || DEFAULT_FORM.quietEnd,
    quietDays: quiet.length ? uniqueDays(quiet) : EVERY_DAY,
    quietReason: quiet[0]?.reason || DEFAULT_FORM.quietReason,
  }
}

/** Build the quietHours array for charger create/update/availability endpoints. */
export function buildQuietHoursPayload(form) {
  return form.quietEnabled
    ? form.quietDays.map((dayOfWeek) => ({
        dayOfWeek,
        quietStart: form.quietStart,
        quietEnd: form.quietEnd,
        reason: form.quietReason || DEFAULT_FORM.quietReason,
      }))
    : []
}

/** GET /chargers/{id} response -> form state. */
export function formFromCharger(data) {
  const slots = data.availabilitySlots || []
  const pricingModel = data.pricingModel === 'PER_HOUR' ? 'PER_HOUR' : 'PER_KWH'
  const storedRate = pricingModel === 'PER_HOUR' ? data.pricePerHour : data.pricePerKwh

  return {
    ...DEFAULT_FORM,
    title: data.title || '',
    connectorType: data.connectorType || DEFAULT_FORM.connectorType,
    powerOutputKw: data.powerOutputKw ?? '',
    pricingModel,
    baseRate: storedRate ?? '',
    ...quietFormFromCharger(data),
    operatingStart: slots[0]?.startTime || DEFAULT_FORM.operatingStart,
    operatingEnd: slots[0]?.endTime || DEFAULT_FORM.operatingEnd,
    availableDays: slots.length ? uniqueDays(slots) : EVERY_DAY,
    address: data.address || '',
    // The API does not return a PIN; recover it from the address when present.
    pincode: String(data.address || '').match(/\b\d{6}\b/)?.[0] || DEFAULT_FORM.pincode,
    lat: data.latitude ?? DEFAULT_FORM.lat,
    lng: data.longitude ?? DEFAULT_FORM.lng,
    gridArea: deriveGridArea(data.address),
    accessNotes: data.accessInstructions || DEFAULT_FORM.accessNotes,
    status: data.status || DEFAULT_FORM.status,
  }
}

/**
 * Form state -> ChargerCreateRequestDTO.
 * On PUT the backend keeps the stored schedule when `slots` / `quietHours` are
 * absent, so they are only sent when asked for.
 */
export function buildPayload(form, { includeSlots = true, includeQuiet = true } = {}) {
  const perHour = form.pricingModel === 'PER_HOUR'
  const payload = {
    title: String(form.title || '').trim(),
    address: String(form.address || '').trim(),
    latitude: Number(form.lat),
    longitude: Number(form.lng),
    connectorType: form.connectorType,
    powerOutputKw: Number(form.powerOutputKw),
    pricingModel: form.pricingModel,
    pricePerKwh: perHour ? 0 : Number(form.baseRate),
    pricePerHour: perHour ? Number(form.baseRate) : 0,
    accessInstructions: String(form.accessNotes || '').trim(),
    checkinPasscode: form.checkinPasscode,
    status: form.status,
  }

  if (includeSlots) {
    payload.slots = form.availableDays.map((dayOfWeek) => ({
      dayOfWeek,
      startTime: form.operatingStart,
      endTime: form.operatingEnd,
    }))
  }

  if (includeQuiet) {
    payload.quietHours = buildQuietHoursPayload(form)
  }

  return payload
}
