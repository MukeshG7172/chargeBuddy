// Centralized API Client for ChargeBuddy
// Pure JavaScript - handles JWT authentication, headers, and 401 token invalidation

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1'

/** Token lives in localStorage ("Keep me signed in") or sessionStorage (tab only). */
function readToken() {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem('chargebuddy_token') || window.sessionStorage.getItem('chargebuddy_token')
  } catch {
    return null
  }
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

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    })

    // Handle session expiration or unauthorized
    if (response.status === 401) {
      clearToken()
      if (typeof window !== 'undefined') {
        if (window.location.pathname !== '/login' && window.location.pathname !== '/') {
          window.location.href = '/login'
        }
      }
      const err = await response.json().catch(() => null)
      throw new Error(err?.message || 'Session expired or unauthorized')
    }

    const data = await response.json().catch(() => null)

    if (!response.ok) {
      const errorMsg = data?.message || data?.error || `Request failed with status ${response.status}`
      throw new Error(errorMsg)
    }

    return data
  } catch (error) {
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Unable to connect to backend service. Please ensure the Spring Boot server is running on http://localhost:8080.')
    }
    throw error
  }
}

export const apiGet = (endpoint) => apiRequest(endpoint, { method: 'GET' })
export const apiPost = (endpoint, body) => apiRequest(endpoint, { method: 'POST', body: JSON.stringify(body) })
export const apiPut = (endpoint, body) => apiRequest(endpoint, { method: 'PUT', body: JSON.stringify(body) })
export const apiDelete = (endpoint) => apiRequest(endpoint, { method: 'DELETE' })

