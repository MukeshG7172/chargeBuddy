'use client'

import { useEffect, useRef, useState } from 'react'
import { loadLeaflet } from '@/components/map/DriverMapCanvas'

const TAMIL_NADU = [11.8, 78.8]

/** Marker body built with textContent, so names are never read as HTML. */
function node(kind, text) {
  const root = document.createElement('div')
  root.className = `trip-node trip-node--${kind}`
  const dot = document.createElement('span')
  dot.className = 'trip-node__dot'
  const label = document.createElement('span')
  label.className = 'trip-node__label'
  label.textContent = text
  root.append(label, dot)
  return root
}

/**
 * @param path   [{ lat, lng }] route points in driving order
 * @param ends   { origin, destination } with lat, lng, name
 * @param stops  [{ lat, lng, label }] recommended charging stops
 */
export default function RouteMap({ path, ends, stops }) {
  const container = useRef(null)
  const mapRef = useRef(null)
  const layer = useRef(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    loadLeaflet()
      .then((L) => {
        if (cancelled || !container.current) return
        // The planner may be the first screen to need the map styles.
        if (!document.querySelector('link[href*="leaflet.css"]')) {
          const link = document.createElement('link')
          link.rel = 'stylesheet'
          link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
          document.head.appendChild(link)
        }
        const map = L.map(container.current, { center: TAMIL_NADU, zoom: 7, zoomControl: false, scrollWheelZoom: false })
        L.control.zoom({ position: 'bottomright' }).addTo(map)
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 18,
          attribution: '&copy; OpenStreetMap contributors',
        }).addTo(map)
        mapRef.current = map
        layer.current = L.layerGroup().addTo(map)
        setReady(true)
      })
      .catch(() => !cancelled && setFailed(true))

    return () => {
      cancelled = true
      mapRef.current?.remove()
      mapRef.current = null
    }
  }, [])

  const signature = JSON.stringify([path, ends, stops])
  const fitted = useRef('')

  useEffect(() => {
    if (!ready) return
    const L = window.L
    const map = mapRef.current
    layer.current.clearLayers()
    const points = path.map((p) => [p.lat, p.lng])

    if (points.length > 1) {
      L.polyline(points, { color: '#006E2A', weight: 10, opacity: 0.16, interactive: false }).addTo(layer.current)
      L.polyline(points, { color: '#006E2A', weight: 4.5, opacity: 0.95, interactive: false }).addTo(layer.current)
    }

    const add = (point, kind, text) =>
      L.marker([point.lat, point.lng], {
        icon: L.divIcon({ className: 'trip-marker', html: node(kind, text), iconSize: [0, 0] }),
        keyboard: false,
        zIndexOffset: kind === 'stop' ? 1000 : 200,
      }).addTo(layer.current)

    if (ends.origin) add(ends.origin, 'origin', ends.origin.name)
    if (ends.destination) add(ends.destination, 'destination', ends.destination.name)
    stops.forEach((stop) => add(stop, 'stop', stop.label))

    // Refit only when the route itself changes, not when a slider moves a stop.
    const routeKey = JSON.stringify([path, ends])
    if (fitted.current !== routeKey) {
      fitted.current = routeKey
      const bounds = points.length > 1 ? points : [ends.origin, ends.destination].filter(Boolean).map((p) => [p.lat, p.lng])
      if (bounds.length > 1) map.fitBounds(bounds, { padding: [56, 56], maxZoom: 11 })
    }
    // `signature` covers path, ends and stops.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, signature])

  return (
    <div className="trip-map relative h-[320px] w-full overflow-hidden rounded-[16px] bg-[#E6EFF8] md:h-[440px]">
      <div ref={container} className="h-full w-full" />
      {failed && (
        <p role="alert" className="absolute inset-0 flex items-center justify-center text-[14px] text-[#141D23]">
          The map could not be loaded.
        </p>
      )}
    </div>
  )
}
