/**
 * Shared client-side form validation helpers for ChargeBuddy.
 */

export function sanitizeMobileInput(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 10)
}

export function validateFullName(name) {
  const trimmed = String(name || '').trim()
  if (!trimmed) return 'Full name is required.'
  if (trimmed.length < 2) return 'Full name must be at least 2 characters.'
  if (!/^[A-Za-z][A-Za-z\s.'-]{1,79}$/.test(trimmed)) {
    return 'Full name can only contain letters, spaces, dots, or hyphens.'
  }
  return ''
}

export function validateEmail(email) {
  const trimmed = String(email || '').trim()
  if (!trimmed) return 'Email address is required.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
    return 'Please enter a valid email address (e.g. name@example.com).'
  }
  return ''
}

export function validateMobile10(phone, { required = true } = {}) {
  const raw = String(phone || '').trim()
  if (!raw) return required ? 'Mobile number is required.' : ''
  const digits = raw.replace(/\D/g, '')
  if (digits.length !== 10) {
    return 'Mobile number must be exactly 10 digits.'
  }
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return 'Enter a valid 10-digit Indian mobile number starting with 6–9.'
  }
  return ''
}

export function validatePassword(password, { minLength = 6, label = 'Password' } = {}) {
  const val = String(password || '')
  if (!val) return `${label} is required.`
  if (val.length < minLength) {
    return `${label} must be at least ${minLength} characters.`
  }
  return ''
}

export function validateOtp(otp, { length = 6, label = 'OTP' } = {}) {
  const digits = String(otp || '').trim()
  if (!digits) return `Please enter the ${length}-digit ${label}.`
  if (!new RegExp(`^\\d{${length}}$`).test(digits)) {
    return `${label} must be exactly ${length} digits.`
  }
  return ''
}

export function validatePincode(pincode) {
  const trimmed = String(pincode || '').trim()
  if (!/^\d{6}$/.test(trimmed)) {
    return 'PIN code must be a 6-digit postal code.'
  }
  return ''
}
