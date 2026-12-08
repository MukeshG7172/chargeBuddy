'use client'

import { useEffect, useRef, useState } from 'react'
import { Layers } from 'lucide-react'
import { attachMapResizeObserver, loadLeaflet } from './loadLeaflet'
import { TILE_LAYERS, applyTileStyle } from './tileLayers'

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
  const tileRefs = useRef({ base: null, overlay: null })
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
  const [mapStyle, setMapStyle] = useState('streets')
  const [layersOpen, setLayersOpen] = useState(false)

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
        applyTileStyle(L, map, tileRefs.current, mapStyle)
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
      tileRefs.current = { base: null, overlay: null }
      markersRef.current.clear()
      mapRef.current?.remove()
      mapRef.current = null
      rangeLayerRef.current = null
      layerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Switch between Map / Satellite / Hybrid / Terrain tile layers cleanly.
  useEffect(() => {
    if (!ready || !mapRef.current || !window.L) return
    applyTileStyle(window.L, mapRef.current, tileRefs.current, mapStyle)
  }, [ready, mapStyle])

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
        radius: 18,
        color: '#2563EB',
        weight: 1,
        opacity: 0.35,
        fillColor: '#2563EB',
        fillOpacity: 0.18,
        interactive: false,
      }).addTo(rangeLayerRef.current)

      L.marker([userLocation.lat, userLocation.lng], {
        zIndexOffset: 2000,
        interactive: true,
        title: 'Your Current Location',
        icon: L.divIcon({
          className: 'driver-user-location',
          html:
            '<div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);pointer-events:auto;">' +
            '<span style="margin-bottom:4px;padding:2px 8px;border-radius:9999px;background:#2563EB;color:#FFFFFF;font-size:11px;font-weight:700;line-height:1.3;white-space:nowrap;box-shadow:0 2px 6px rgba(37,99,235,0.45);border:1.5px solid #FFFFFF;">You</span>' +
            '<span style="width:16px;height:16px;border-radius:9999px;background:#2563EB;border:3px solid #FFFFFF;box-shadow:0 0 0 2px rgba(37,99,235,0.35),0 2px 6px rgba(0,0,0,0.3);"></span>' +
            '</div>',
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
      })
        .bindTooltip('Your Current Location', { direction: 'top', offset: [0, -24] })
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
    <div className={`driver-map driver-map--${mapStyle} absolute inset-0`}>
      <div ref={containerRef} className="h-full w-full bg-[#E6EFF8]" />
      {mapStyle === 'streets' && <div aria-hidden="true" className="driver-map__fade" />}

      {/* Desktop floating Map Type Bar (Map / Satellite / Hybrid / Terrain) */}
      <div
        role="group"
        aria-label="Map style"
        className="pointer-events-auto absolute right-4 bottom-8 z-[500] hidden items-center gap-1 rounded-[12px] bg-white/95 p-1 shadow-[0_4px_16px_rgba(15,15,17,0.18)] backdrop-blur-md md:flex"
      >
        <Layers size={14} className="mx-1.5 shrink-0 text-[#4B5563]" aria-hidden="true" />
        {Object.entries(TILE_LAYERS).map(([key, spec]) => {
          const active = mapStyle === key
          return (
            <button
              key={key}
              type="button"
              onClick={() => setMapStyle(key)}
              aria-pressed={active}
              className={`rounded-[8px] px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                active ? 'bg-[#0F0F11] text-white' : 'text-[#4B5563] hover:bg-[#ECF5FE] hover:text-[#141D23]'
              }`}
            >
              {spec.label}
            </button>
          )
        })}
      </div>

      {/* Mobile compact Map Layers toggle + popover above bottom sheet */}
      <div className="pointer-events-auto absolute right-3 bottom-[calc(58%+36px)] z-[500] flex flex-col items-end gap-2 md:hidden">
        {layersOpen && (
          <div
            role="group"
            aria-label="Choose map style"
            className="grid grid-cols-2 gap-1.5 rounded-[14px] bg-white/95 p-2 shadow-[0_8px_24px_rgba(15,15,17,0.22)] backdrop-blur-md"
          >
            {Object.entries(TILE_LAYERS).map(([key, spec]) => {
              const active = mapStyle === key
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setMapStyle(key)
                    setLayersOpen(false)
                  }}
                  aria-pressed={active}
                  className={`rounded-[8px] px-3 py-1.5 text-[12px] font-semibold whitespace-nowrap transition-colors ${
                    active ? 'bg-[#0F0F11] text-white' : 'bg-[#F6FAFF] text-[#141D23] hover:bg-[#ECF5FE]'
                  }`}
                >
                  {spec.label}
                </button>
              )
            })}
          </div>
        )}
        <button
          type="button"
          onClick={() => setLayersOpen((v) => !v)}
          aria-expanded={layersOpen}
          aria-label="Toggle map style"
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/95 px-3 text-[12px] font-semibold text-[#141D23] shadow-[0_4px_14px_rgba(15,15,17,0.2)] backdrop-blur-md"
        >
          <Layers size={14} className="text-[#006E2A]" aria-hidden="true" />
          <span>{TILE_LAYERS[mapStyle]?.label || 'Map'}</span>
        </button>
      </div>

      {failed && (
        <p role="alert" className="absolute top-1/2 right-6 text-[13px] text-[#BA1A1A]">
          The map could not be loaded.
        </p>
      )}
    </div>
  )
}
