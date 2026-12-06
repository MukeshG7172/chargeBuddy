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
 * @param path         [{ lat, lng }] route points in driving order
 * @param ends         { origin, destination } with lat, lng, name
 * @param stops        [{ lat, lng, label }] recommended charging stops
 * @param mockChargers [{ id, title, latitude, longitude, powerOutputKw, connectorType }] TN 40km grid points
 * @param rangeKm      coverage radius per station/stop in km (defaults to 40)
 */
export default function RouteMap({ path, ends, stops, mockChargers = [], rangeKm = 40 }) {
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

  const signature = JSON.stringify([path, ends, stops, mockChargers.map((c) => c.id), rangeKm])
  const fitted = useRef('')

  useEffect(() => {
    if (!ready) return
    const L = window.L
    const map = mapRef.current
    layer.current.clearLayers()
    const points = path.map((p) => [p.lat, p.lng])

    mockChargers.forEach((charger) => {
      if (charger.latitude == null || charger.longitude == null) return
      const dot = L.circleMarker([charger.latitude, charger.longitude], {
        radius: 5,
        color: '#006E2A',
        weight: 1.5,
        fillColor: '#10B981',
        fillOpacity: 0.9,
      }).addTo(layer.current)
      dot.bindTooltip(
        `${charger.title} • ${charger.powerOutputKw} kW (${rangeKm} km grid)`,
        { direction: 'top', offset: [0, -6] }
      )
    })

    if (points.length > 1) {
      L.polyline(points, { color: '#006E2A', weight: 10, opacity: 0.16, interactive: false }).addTo(layer.current)
      L.polyline(points, { color: '#006E2A', weight: 4.5, opacity: 0.95, interactive: false }).addTo(layer.current)
    }

    stops.forEach((stop) => {
      L.circle([stop.lat, stop.lng], {
        radius: rangeKm * 1000,
        color: '#006E2A',
        weight: 1,
        dashArray: '4 4',
        fillColor: '#006E2A',
        fillOpacity: 0.06,
        interactive: false,
      }).addTo(layer.current)
    })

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
    // `signature` covers path, ends, stops and mock corridor chargers.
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
