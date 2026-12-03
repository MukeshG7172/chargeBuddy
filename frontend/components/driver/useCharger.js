'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiGet } from '@/lib/api'
import { getMockChargerById } from '@/data/tamilNaduChargers'

/**
 * Live charger from GET /api/v1/chargers/{id}, or mock Tamil Nadu station.
 * Only ever returns data for the id passed in, never a previously loaded charger.
 */
export default function useCharger(chargerId) {
  const [result, setResult] = useState({ id: '', charger: null, error: '' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!chargerId) return
    const mockCharger = getMockChargerById(chargerId)
    if (mockCharger) {
      setResult({ id: chargerId, charger: mockCharger, error: '' })
      return
    }
    let isMounted = true
    setResult({ id: '', charger: null, error: '' })

    async function load() {
      try {
        const res = await apiGet(`/chargers/${encodeURIComponent(chargerId)}`)
        if (!res?.data?.id) throw new Error('Charger not found.')
        if (isMounted) setResult({ id: chargerId, charger: res.data, error: '' })
      } catch (err) {
        if (isMounted) setResult({ id: chargerId, charger: null, error: err.message })
      }
    }

    load()
    return () => {
      isMounted = false
    }
  }, [chargerId, attempt])

  const isCurrent = Boolean(chargerId) && result.id === chargerId
  const charger = isCurrent ? result.charger : null
  const error = isCurrent ? result.error : ''
  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  return { charger, error, loading: Boolean(chargerId) && !charger && !error, retry }
}
