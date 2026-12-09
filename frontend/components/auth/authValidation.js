/**
 * Shared validation and input-sanitization helpers for authentication forms.
 */

export const BATTERY_KWH_LIMITS = { min: 1, max: 250 }
export const ALLOWED_CONNECTOR_TYPES = ['CCS_2', 'TYPE_2', 'CHADEMO']

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const NAME_RE = /^[a-zA-Z][a-zA-Z\s.'-]*$/
const INDIAN_MOBILE_RE = /^[6-9]\d{9}$/

/** Strip everything except digits, spaces, hyphens, and an optional leading '+'. */
export function sanitizePhoneInput(raw) {
  const value = String(raw || '')
  const hasPlus = value.startsWith('+')
  const body = value.replace(/[^0-9\s-]/g, '')
  return (hasPlus ? '+' : '') + body.slice(0, hasPlus ? 15 : 14)
}

/**
 * Extract a 10-digit Indian mobile number from inputs like:
 *   "9876543210", "+91 98765 43210", "919876543210", "09876543210".
 * Returns "+91XXXXXXXXXX" when valid, or null otherwise.
 */
export function normalizeIndianPhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '')
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2)
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1)
  }
  return INDIAN_MOBILE_RE.test(digits) ? `+91${digits}` : null
}

/** Block non-numeric scientific/sign characters in positive decimal number inputs. */
export function preventInvalidNumberKeys(event) {
  if (['e', 'E', '+', '-'].includes(event.key)) {
    event.preventDefault()
  }
}

export function validateEmail(email) {
  const trimmed = String(email || '').trim()
  if (!trimmed) return 'Email address is required.'
  if (trimmed.length > 254 || !EMAIL_RE.test(trimmed)) {
    return 'Enter a valid email address (e.g. name@example.com).'
  }
  return ''
}

export function validatePhoneNumber(phoneNumber, { required = false } = {}) {
  const trimmed = String(phoneNumber || '').trim()
  if (!trimmed) return required ? 'Mobile phone number is required.' : ''
  if (!normalizeIndianPhone(trimmed)) {
    return 'Enter a valid 10-digit Indian mobile number (starting with 6–9).'
  }
  return ''
}

export function validateOtpCode(otp) {
  if (!/^\d{6}$/.test(String(otp || '').trim())) {
    return 'Enter the 6-digit verification code sent to your email.'
  }
  return ''
}

export function validateLoginForm({ email, password }) {
  const errors = {}
  const emailError = validateEmail(email)
  if (emailError) errors.email = emailError

  const pwd = String(password || '')
  if (!pwd.trim()) {
    errors.password = 'Enter your password or 6-digit PIN.'
  } else if (pwd.length < 6) {
    errors.password = 'Password or PIN must be at least 6 characters.'
  } else if (pwd.length > 128) {
    errors.password = 'Password cannot exceed 128 characters.'
  }

  return errors
}

export function validateRegistrationForm(regData) {
  const errors = {}

  const fullName = String(regData.fullName || '').trim()
  if (!fullName) {
    errors.fullName = 'Full name is required.'
  } else if (fullName.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.'
  } else if (fullName.length > 100) {
    errors.fullName = 'Full name cannot exceed 100 characters.'
  } else if (!NAME_RE.test(fullName)) {
    errors.fullName = 'Full name must contain letters only (no numbers or symbols).'
  }

  const emailError = validateEmail(regData.email)
  if (emailError) errors.email = emailError

  const phoneError = validatePhoneNumber(regData.phoneNumber, { required: false })
  if (phoneError) errors.phoneNumber = phoneError

  const password = String(regData.password || '')
  if (!password.trim()) {
    errors.password = 'Password is required.'
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters.'
  } else if (password.length > 128) {
    errors.password = 'Password cannot exceed 128 characters.'
  }

  if (regData.role === 'DRIVER') {
    const model = String(regData.vehicleModel || '').trim()
    if (!model) {
      errors.vehicleModel = 'EV model is required for driver accounts.'
    } else if (model.length < 2 || model.length > 80) {
      errors.vehicleModel = 'EV model must be between 2 and 80 characters.'
    }

    const rawCap = String(regData.batteryCapacityKwh ?? '').trim()
    const cap = Number(rawCap)
    if (!rawCap) {
      errors.batteryCapacityKwh = 'Battery capacity is required.'
    } else if (!Number.isFinite(cap) || cap < BATTERY_KWH_LIMITS.min || cap > BATTERY_KWH_LIMITS.max) {
      errors.batteryCapacityKwh = `Enter a value between ${BATTERY_KWH_LIMITS.min} and ${BATTERY_KWH_LIMITS.max} kWh.`
    } else if (Math.abs(cap * 100 - Math.round(cap * 100)) > 1e-6) {
      errors.batteryCapacityKwh = 'Use at most 2 decimal places.'
    }

    if (!ALLOWED_CONNECTOR_TYPES.includes(regData.connectorType)) {
      errors.connectorType = 'Choose a valid connector port type.'
    }
  }

  return errors
}
