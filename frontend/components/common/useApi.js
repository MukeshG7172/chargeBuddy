'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Loads data from an API helper. `fetcher` must be a stable function.
 * Keeps old data during a reload and ignores responses that arrive late.
 */
export default function useApi(fetcher, { enabled = true } = {}) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(enabled)
  const latest = useRef(0)

  const reload = useCallback(async () => {
    const request = ++latest.current
    setLoading(true)
    setError(null)
    try {
      const result = await fetcher()
      if (request === latest.current) setData(result)
    } catch (err) {
      if (request === latest.current) setError(err)
    } finally {
      if (request === latest.current) setLoading(false)
    }
  }, [fetcher])

  useEffect(() => {
    if (enabled) reload()
    return () => {
      latest.current += 1
    }
  }, [enabled, reload])

  return { data, setData, error, loading, reload }
}
