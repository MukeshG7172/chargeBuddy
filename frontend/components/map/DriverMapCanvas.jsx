'use client'

import { useEffect, useRef, useState } from 'react'

const LEAFLET_SRC = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'

const BOLT =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 3 14h9l-1 8 10-12h-9z"/></svg>'

export function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L)
  return new Promise((resolve, reject) => {
    let script = document.querySelector(`script[src="${LEAFLET_SRC}"]`)
    if (!script) {
      script = document.createElement('script')
      script.src = LEAFLET_SRC
      document.head.appendChild(script)
    }
    script.addEventListener('load', () => resolve(window.L))
    script.addEventListener('error', () => {
      script.remove()
      reject(new Error('Map library failed to load'))
    })
  })
}

// Only numbers are interpolated into this HTML, never API strings.
function pinHtml(charger, selected) {
  const color = charger.status === 'AVAILABLE' || selected ? '#006E2A' : '#1B1B1D'
  const label = [
    charger.powerOutputKw != null ? `${Number(charger.powerOutputKw)} kW` : null,
    charger.distance != null ? `${Number(charger.distance).toFixed(1)} km` : null,
  ]
    .filter(Boolean)
    .join(' • ')

  const decorations = selected
    ? `<span class="driver-pin__halo"></span>
       ${label ? `<span class="driver-pin__tip"><b>${BOLT}</b>${label}</span>` : ''}`
    : ''

  return `${decorations}<span class="driver-pin__dot" style="background:${color}">${BOLT}</span>`
}

export default function DriverMapCanvas({ origin, chargers, selectedId, onSelect }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)

  // Create the map once.
  useEffect(() => {
    let cancelled = false
    loadLeaflet()
      .then((L) => {
        if (cancelled || !containerRef.current) return
        const map = L.map(containerRef.current, {
          center: [origin.lat, origin.lng],
          zoom: 13,
          zoomControl: false,
          scrollWheelZoom: false, // lets the page scroll to the footer
        })
        L.control.zoom({ position: 'topright' }).addTo(map)
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap contributors',
        }).addTo(map)
        mapRef.current = map
        layerRef.current = L.layerGroup().addTo(map)
        setReady(true)
      })
      .catch(() => !cancelled && setFailed(true))

    return () => {
      cancelled = true
      mapRef.current?.remove()
      mapRef.current = null
    }
  }, [origin.lat, origin.lng])

  // Redraw pins when the data or selection changes.
  useEffect(() => {
    if (!ready) return
    const L = window.L
    layerRef.current.clearLayers()
    chargers.forEach((charger) => {
      if (charger.lat == null || charger.lng == null) return
      const selected = charger.id === selectedId
      L.marker([charger.lat, charger.lng], {
        icon: L.divIcon({
          className: 'driver-pin',
          html: pinHtml(charger, selected),
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        }),
        title: charger.title,
        zIndexOffset: selected ? 1000 : 0,
      })
        .on('click', () => onSelect(charger.id))
        .addTo(layerRef.current)
    })
  }, [ready, chargers, selectedId, onSelect])

  // Keep the selected charger in the part of the map the panels don't cover.
  useEffect(() => {
    const target = chargers.find((c) => c.id === selectedId)
    if (!ready || target?.lat == null || target?.lng == null) return
    const map = mapRef.current
    const { x: width, y: height } = map.getSize()
    const desktop = width >= 768
    map.fitBounds([[target.lat, target.lng], [target.lat, target.lng]], {
      paddingTopLeft: [desktop ? Math.min(600, width * 0.6) : 0, desktop ? 0 : 120],
      paddingBottomRight: [0, desktop ? 0 : height * 0.55],
      maxZoom: map.getZoom(),
    })
  }, [ready, selectedId, chargers])

  return (
    <div className="driver-map absolute inset-0">
      <div ref={containerRef} className="h-full w-full bg-[#E6EFF8]" />
      <div aria-hidden="true" className="driver-map__fade" />
      {failed && (
        <p role="alert" className="absolute top-1/2 right-6 text-[13px] text-[#BA1A1A]">
          The map could not be loaded.
        </p>
      )}
    </div>
  )
}
