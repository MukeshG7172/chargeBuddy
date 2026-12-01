'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { apiGet, apiRequest } from '@/lib/api'

const REFRESH_MS = 30000

const unwrap = (res) => res?.data ?? res

/** Live chargers, bookings, wallet and session telemetry for the signed-in host. */
export default function useHostDashboard() {
  const [chargers, setChargers] = useState([])
  const [bookings, setBookings] = useState([])
  const [wallet, setWallet] = useState(null)
  const [telemetry, setTelemetry] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errors, setErrors] = useState({})
  const [syncedAt, setSyncedAt] = useState(null)
  const [pendingStatus, setPendingStatus] = useState(null)
  // Bumped on every status change so an older refresh cannot overwrite it.
  const statusVersion = useRef(0)
  const mounted = useRef(true)

  const refresh = useCallback(async () => {
    const version = statusVersion.current
    const [chargerRes, bookingRes, walletRes, sessionRes] = await Promise.allSettled([
      apiGet('/chargers/my-listings'),
      apiGet('/bookings/host-bookings'),
      apiGet('/payments/wallet'),
      apiGet('/sessions/active'),
    ])
    if (!mounted.current) return

    const nextErrors = {}
    const apply = (result, key, setter) => {
      if (result.status === 'fulfilled') setter(unwrap(result.value))
      else nextErrors[key] = result.reason?.message || 'Request failed'
    }
    if (version === statusVersion.current) {
      apply(chargerRes, 'chargers', (data) => setChargers(Array.isArray(data) ? data : []))
    }
    apply(bookingRes, 'bookings', (data) => setBookings(Array.isArray(data) ? data : []))
    apply(walletRes, 'wallet', setWallet)
    // The API answers 404 when the host has no session yet, which just means idle.
    setTelemetry(sessionRes.status === 'fulfilled' ? unwrap(sessionRes.value) : null)

    setErrors(nextErrors)
    if (!nextErrors.chargers && !nextErrors.bookings) setSyncedAt(Date.now())
    setLoading(false)
  }, [])

  useEffect(() => {
    mounted.current = true
    refresh()
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return
      refresh()
    }, REFRESH_MS)
    return () => {
      mounted.current = false
      clearInterval(timer)
    }
  }, [refresh])

  /** PATCH the charger status. Throws on failure and leaves the old status shown. */
  const changeStatus = useCallback(async (chargerId, status) => {
    statusVersion.current += 1
    setPendingStatus(status)
    try {
      const res = await apiRequest(`/chargers/${encodeURIComponent(chargerId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      const updated = unwrap(res)
      statusVersion.current += 1
      setChargers((list) =>
        list.map((c) => (c.id === chargerId ? { ...c, status: updated?.status || status } : c))
      )
    } finally {
      setPendingStatus(null)
    }
  }, [])

  return { chargers, bookings, wallet, telemetry, loading, errors, syncedAt, pendingStatus, refresh, changeStatus }
}
