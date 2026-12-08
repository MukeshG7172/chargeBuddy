'use client'

import { useEffect, useRef, useState } from 'react'
import { attachMapResizeObserver, loadLeaflet } from './loadLeaflet'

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

const NEIGHBORHOOD_DELTA = 0.018 // ~2 km half-span (~4 km bounding box)

function getViewportPadding(map) {
  const { x: width, y: height } = map.getSize()
  const desktop = width >= 768
  return {
    paddingTopLeft: [desktop ? Math.min(540, Math.round(width * 0.45)) : 16, desktop ? 88 : 112],
    paddingBottomRight: [24, desktop ? 24 : Math.round(height * 0.52)],
  }
}

function buildBoxAround(points) {
  const valid = points.filter((p) => p?.lat != null && p?.lng != null)
  if (valid.length === 0) return null
  const lats = valid.map((p) => Number(p.lat))
  const lngs = valid.map((p) => Number(p.lng))
  return [
    [Math.min(...lats) - NEIGHBORHOOD_DELTA, Math.min(...lngs) - NEIGHBORHOOD_DELTA],
    [Math.max(...lats) + NEIGHBORHOOD_DELTA, Math.max(...lngs) + NEIGHBORHOOD_DELTA],
  ]
}

export default function DriverMapCanvas({
  origin,
  userLocation = null,
  chargers,
  selectedId,
  onSelect,
  rangeKm = 0,
  scope = 'local',
  selectionTick = 0,
  locateTick = 0,
}) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)
  const rangeLayerRef = useRef(null)
  const markersRef = useRef(new Map())
  const prevSelectedRef = useRef(null)
  const prevScopeRef = useRef(null)
  const prevLocateTickRef = useRef(0)
  const selectedIdRef = useRef(selectedId)
  selectedIdRef.current = selectedId
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)

  // Create the map once on mount so geolocation updates never tear down Leaflet mid-render.
  useEffect(() => {
    let cancelled = false
    let stopResize = () => {}
    loadLeaflet()
      .then((L) => {
        if (cancelled || !containerRef.current) return
        const map = L.map(containerRef.current, {
          center: scope === 'tn' ? [11.15, 78.65] : [origin.lat, origin.lng],
          zoom: scope === 'tn' ? 7 : 13,
          zoomControl: false,
          scrollWheelZoom: true,
        })
        L.control.zoom({ position: 'topright' }).addTo(map)
        L.control.scale({ imperial: false, position: 'bottomright' }).addTo(map)
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          keepBuffer: 4,
          updateWhenIdle: false,
          attribution: '&copy; OpenStreetMap contributors',
        }).addTo(map)
        mapRef.current = map
        rangeLayerRef.current = L.layerGroup().addTo(map)
        layerRef.current = L.layerGroup().addTo(map)
        stopResize = attachMapResizeObserver(containerRef.current, map)
        map.whenReady(() => {
          if (!cancelled && mapRef.current === map) setReady(true)
        })
      })
      .catch(() => !cancelled && setFailed(true))

    return () => {
      cancelled = true
      setReady(false)
      stopResize()
      markersRef.current.clear()
      mapRef.current?.remove()
      mapRef.current = null
      rangeLayerRef.current = null
      layerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Reframe map cleanly when switching between Tamil Nadu 40 km grid and local view.
  useEffect(() => {
    if (!ready || !mapRef.current) return
    if (prevScopeRef.current === scope) return
    prevScopeRef.current = scope
    const raf = requestAnimationFrame(() => {
      const map = mapRef.current
      if (!map) return
      map.invalidateSize({ animate: false, pan: false })
      const padding = getViewportPadding(map)
      if (scope === 'tn') {
        map.fitBounds(
          [
            [8.05, 76.2],
            [13.35, 80.45],
          ],
          {
            ...padding,
            maxZoom: 8,
            animate: false,
          }
        )
      } else {
        const focus = userLocation?.lat != null && userLocation?.lng != null ? userLocation : origin
        const bounds = buildBoxAround([focus])
        if (bounds) {
          map.fitBounds(bounds, { ...padding, maxZoom: 14, animate: false })
        }
      }
    })
    return () => cancelAnimationFrame(raf)
  }, [ready, scope, origin, userLocation])

  // Rebuild markers only when the visible chargers list changes (avoid DOM thrash on pin selection).
  useEffect(() => {
    if (!ready || !layerRef.current || !window.L) return
    const L = window.L
    layerRef.current.clearLayers()
    markersRef.current.clear()
    const activeId = selectedIdRef.current
    chargers.forEach((charger) => {
      if (charger.lat == null || charger.lng == null) return
      const selected = charger.id === activeId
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
    prevSelectedRef.current = activeId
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

  // Draw 40 km coverage ring, "Your Location" marker, and center safely when ready.
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map || !rangeLayerRef.current || !window.L) return
    const L = window.L
    rangeLayerRef.current.clearLayers()

    const target = chargers.find((c) => c.id === selectedId) || null
    const hasTarget = target?.lat != null && target?.lng != null
    const hasUser = userLocation?.lat != null && userLocation?.lng != null

    if (hasTarget && rangeKm > 0) {
      L.circle([target.lat, target.lng], {
        radius: rangeKm * 1000,
        color: '#006E2A',
        weight: 1.5,
        dashArray: '5 5',
        fillColor: '#006E2A',
        fillOpacity: 0.06,
        interactive: false,
      }).addTo(rangeLayerRef.current)
    }

    if (hasUser) {
      L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 8,
        color: '#FFFFFF',
        weight: 3,
        fillColor: '#2563EB',
        fillOpacity: 1,
      })
        .bindTooltip('Your Location', { direction: 'top', offset: [0, -8] })
        .addTo(rangeLayerRef.current)
    }

    const locateTriggered = locateTick !== prevLocateTickRef.current
    if (locateTriggered) {
      prevLocateTickRef.current = locateTick
    }

    const focusPoints = []
    if (locateTriggered && hasUser) {
      focusPoints.push(userLocation)
      if (hasTarget && (target.distance == null || Number(target.distance) <= 15)) {
        focusPoints.push(target)
      }
    } else if ((scope !== 'tn' || selectionTick > 0) && hasTarget) {
      focusPoints.push(target)
    } else {
      return
    }

    const bounds = buildBoxAround(focusPoints)
    if (!bounds) return

    map.whenReady(() => {
      const activeMap = mapRef.current
      if (!activeMap) return
      const padding = getViewportPadding(activeMap)
      activeMap.fitBounds(bounds, {
        ...padding,
        maxZoom: 14,
        animate: true,
      })
    })
  }, [ready, selectedId, chargers, rangeKm, scope, selectionTick, locateTick, userLocation])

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
