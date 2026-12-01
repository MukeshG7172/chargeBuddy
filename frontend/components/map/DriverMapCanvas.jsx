'use client'

import { useEffect, useRef, useState } from 'react'
import { loadLeaflet } from './loadLeaflet'

export { loadLeaflet }

const BOLT =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 3 14h9l-1 8 10-12h-9z"/></svg>'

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
  const markersRef = useRef(new Map())
  const prevSelectedRef = useRef(null)
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect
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
      markersRef.current.clear()
      mapRef.current?.remove()
      mapRef.current = null
    }
  }, [origin.lat, origin.lng])

  // Rebuild markers only when the visible chargers list changes (avoid DOM thrash on pin selection).
  useEffect(() => {
    if (!ready) return
    const L = window.L
    layerRef.current.clearLayers()
    markersRef.current.clear()
    chargers.forEach((charger) => {
      if (charger.lat == null || charger.lng == null) return
      const selected = charger.id === selectedId
      const marker = L.marker([charger.lat, charger.lng], {
        icon: L.divIcon({
          className: 'driver-pin',
          html: pinHtml(charger, selected),
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        }),
        title: charger.title,
        zIndexOffset: selected ? 1000 : 0,
      })
        .on('click', () => onSelectRef.current?.(charger.id))
        .addTo(layerRef.current)
      markersRef.current.set(charger.id, { marker, charger })
    })
    prevSelectedRef.current = selectedId
  }, [ready, chargers])

  // Update only the previous and newly selected pin icons in O(1) when selection changes.
  useEffect(() => {
    if (!ready || !window.L) return
    const L = window.L
    const updatePin = (id, selected) => {
      const entry = id ? markersRef.current.get(id) : null
      if (!entry) return
      entry.marker.setIcon(
        L.divIcon({
          className: 'driver-pin',
          html: pinHtml(entry.charger, selected),
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        })
      )
      entry.marker.setZIndexOffset(selected ? 1000 : 0)
    }
    if (prevSelectedRef.current !== selectedId) {
      updatePin(prevSelectedRef.current, false)
      updatePin(selectedId, true)
      prevSelectedRef.current = selectedId
    }
  }, [ready, selectedId])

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
