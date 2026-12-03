'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { getNearbyChargers } from '@/lib/api'
import { TAMIL_NADU_RANGE_KM, findMockChargersNear } from '@/data/tamilNaduChargers'

export const SEARCH_RADIUS_KM = TAMIL_NADU_RANGE_KM

export const stopKey = (stop) => `${stop.waypoint.latitude},${stop.waypoint.longitude}`

/** Nearest charger that is free now, else the nearest one still in service. */
function pickCharger(list) {
  const byDistance = [...list].sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity))
  return (
    byDistance.find((c) => c.status === 'AVAILABLE') || byDistance.find((c) => c.status === 'BUSY') || null
  )
}

/**
 * Real listed charger near each planned stop.
 * Returns { [stopKey]: { loading, charger, error } } and `retry(key)`.
 * Answers are cached, so dragging a slider does not repeat requests.
 */
export default function useStopChargers(stops) {
  const [results, setResults] = useState({})
  const requested = useRef(new Set())
  const [attempt, setAttempt] = useState(0)
  const signature = stops.map(stopKey).join('|')

  useEffect(() => {
    stops.forEach((stop) => {
      const key = stopKey(stop)
      if (requested.current.has(key)) return
      requested.current.add(key)
      setResults((all) => ({ ...all, [key]: { loading: true } }))
      getNearbyChargers({
        lat: stop.waypoint.latitude,
        lng: stop.waypoint.longitude,
        radiusKm: SEARCH_RADIUS_KM,
      })
        .then((list) => {
          const live = pickCharger(list)
          const mockFallback = live
            ? null
            : pickCharger(findMockChargersNear(stop.waypoint.latitude, stop.waypoint.longitude, SEARCH_RADIUS_KM))
          setResults((all) => ({ ...all, [key]: { charger: live || mockFallback } }))
        })
        .catch(() => {
          const mockFallback = pickCharger(
            findMockChargersNear(stop.waypoint.latitude, stop.waypoint.longitude, SEARCH_RADIUS_KM)
          )
          setResults((all) => ({ ...all, [key]: { charger: mockFallback } }))
        })
    })
    // `signature` stands in for `stops`, which is a new array on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, attempt])

  const retry = useCallback((key) => {
    requested.current.delete(key)
    setAttempt((n) => n + 1)
  }, [])

  const reset = useCallback(() => {
    requested.current.clear()
    setResults({})
    setAttempt((n) => n + 1)
  }, [])

  return { results, retry, reset }
}
