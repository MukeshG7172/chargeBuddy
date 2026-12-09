// Centralized API Client for ChargeBuddy
// Pure JavaScript - handles JWT authentication, headers, and 401 token invalidation

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'https://chargebuddy.onrender.com/api/v1').replace(/\/+$/, '')

/** Token lives in localStorage ("Keep me signed in") or sessionStorage (tab only). */
function readToken() {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem('chargebuddy_token') || window.sessionStorage.getItem('chargebuddy_token')
  } catch {
    return null
  }
}

/** Error that keeps the HTTP status, so views can tell 404/501 from other faults. */
function httpError(message, status) {
  const error = new Error(message)
  error.status = status
  return error
}

/** Wipes any persisted credentials from both stores. */
function clearToken() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem('chargebuddy_token')
    window.localStorage.removeItem('chargebuddy_user')
    window.localStorage.removeItem('chargebuddy_session')
    window.sessionStorage.removeItem('chargebuddy_token')
    window.sessionStorage.removeItem('chargebuddy_user')
    window.sessionStorage.removeItem('chargebuddy_session')
  } catch {
    // ignore
  }
}

export async function apiRequest(endpoint, options = {}) {
  const token = readToken()
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    })

    // Handle session expiration or unauthorized (skip redirect on credential login/register endpoints)
    if (response.status === 401) {
      const err = await response.json().catch(() => null)
      const isCredentialAuth =
        endpoint.startsWith('/auth/login') ||
        endpoint.startsWith('/auth/register') ||
        endpoint.startsWith('/auth/google')

      if (!isCredentialAuth) {
        clearToken()
        if (typeof window !== 'undefined') {
          if (window.location.pathname !== '/login' && window.location.pathname !== '/') {
            window.location.href = '/login'
          }
        }
      }
      throw httpError(err?.message || 'Invalid credentials or unauthorized session', 401)
    }

    const data = await response.json().catch(() => null)

    if (!response.ok) {
      const fieldError = data?.errors && typeof data.errors === 'object'
        ? Object.values(data.errors).filter(Boolean).join('. ')
        : ''
      const errorMsg = fieldError || data?.message || data?.error || `Request failed with status ${response.status}`
      throw httpError(errorMsg, response.status)
    }

    return data
  } catch (error) {
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error(`Unable to connect to backend service (${API_BASE_URL}). Please ensure the server is reachable.`)
    }
    throw error
  }
}

export const apiGet = (endpoint) => apiRequest(endpoint, { method: 'GET' })
export const apiPost = (endpoint, body) => apiRequest(endpoint, { method: 'POST', body: JSON.stringify(body) })
export const apiPut = (endpoint, body) => apiRequest(endpoint, { method: 'PUT', body: JSON.stringify(body) })
export const apiDelete = (endpoint) => apiRequest(endpoint, { method: 'DELETE' })
export const apiPatch = (endpoint, body) => apiRequest(endpoint, { method: 'PATCH', body: JSON.stringify(body) })
export const apiUpload = (endpoint, formData) => apiRequest(endpoint, { method: 'POST', body: formData })

/** Backend wraps payloads as { success, message, data }. */
const unwrap = (res) => res?.data ?? res

const asList = (res) => {
  const data = unwrap(res)
  if (Array.isArray(data)) return data
  return Array.isArray(data?.content) ? data.content : []
}

const segment = (value) => encodeURIComponent(value)

/**
 * True when the server has no such endpoint yet. Spring Boot 3.3 reports an
 * unmapped route as 500 through the catch-all handler, so 500 counts here too.
 * Only use this for endpoints that are still pending on the backend.
 */
export const isEndpointPending = (error) => [404, 500, 501].includes(error?.status)

/* ─── Chargers ─── */
export const getHostChargers = () => apiGet('/chargers/my-listings').then(asList)
export const getChargerById = (chargerId) => apiGet(`/chargers/${segment(chargerId)}`).then(unwrap)
export const createCharger = (payload) => apiPost('/chargers', payload).then(unwrap)
export const updateCharger = (chargerId, payload) => apiPut(`/chargers/${segment(chargerId)}`, payload).then(unwrap)
export const updateChargerAvailability = (chargerId, payload) =>
  apiPut(`/chargers/${segment(chargerId)}/availability`, payload).then(unwrap)
export const updateChargerStatus = (chargerId, status) =>
  apiPatch(`/chargers/${segment(chargerId)}/status`, { status }).then(unwrap)
export const deleteCharger = (chargerId) => apiDelete(`/chargers/${segment(chargerId)}`).then(unwrap)

/* ─── Bookings ─── */
export const getHostBookings = ({ chargerId, upcomingOnly } = {}) => {
  const params = new URLSearchParams()
  if (chargerId) params.set('chargerId', chargerId)
  if (upcomingOnly) params.set('upcomingOnly', 'true')
  const qs = params.toString()
  return apiGet(`/bookings/host-bookings${qs ? `?${qs}` : ''}`).then(asList)
}
export const getDriverBookings = () => apiGet('/bookings/my-bookings').then(asList)
export const cancelBooking = (bookingId, reason) =>
  apiPost(`/bookings/${segment(bookingId)}/cancel`, { reason }).then(unwrap)
export const verifyCheckinOtp = ({ checkinOtp, chargerId }) =>
  apiPost('/bookings/verify-otp', { checkinOtp, chargerId }).then(unwrap)

/* ─── Trips ─── */
export const planTrip = (payload) => apiPost('/trips/plan', payload).then(unwrap)
export const getNearbyChargers = ({ lat, lng, radiusKm }) =>
  apiGet(`/chargers/nearby?${new URLSearchParams({ lat, lng, radiusKm })}`).then(asList)

/* ─── Payments ─── */
export const getHostWallet = () => apiGet('/payments/wallet').then(unwrap)

/* ─── Host Verification (KYC) ─── */
export const getHostVerification = () => apiGet('/verification/host').then(unwrap)
export const uploadHostVerificationDocument = (file, documentKey = 'GOVERNMENT_ID') => {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('documentKey', documentKey)
  return apiUpload('/verification/host/upload', formData).then(unwrap)
}
export const submitHostVerification = (payload) =>
  apiPost('/verification/host', payload).then(unwrap)

/* ─── Reviews and disputes (backend pending) ─── */
export const getReviews = () => apiGet('/reviews').then(asList)
export const createReview = (payload) => apiPost('/reviews', payload).then(unwrap)
export const getDisputes = () => apiGet('/disputes').then(asList)
export const createDispute = (payload) => apiPost('/disputes', payload).then(unwrap)

