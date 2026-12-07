'use client'

import { useEffect, useRef, useState } from 'react'
import { Crosshair, ExternalLink, Layers, MapPin, Maximize2, Navigation, X } from 'lucide-react'
import { loadLeaflet } from '@/components/map/DriverMapCanvas'
import { attachMapResizeObserver } from '@/components/map/loadLeaflet'
import {
  bearingDegrees,
  distanceKm,
  initialRouteBearing,
  projectPointToRoute,
  shortestAngleDelta,
} from '@/components/driver/trip/tripPlan'

const TAMIL_NADU = [11.4, 78.6]

const TILE_LAYERS = {
  streets: {
    label: 'Map',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri &amp; OpenStreetMap contributors',
    maxZoom: 18,
  },
  terrain: {
    label: 'Terrain',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenTopoMap &amp; OpenStreetMap contributors',
    maxZoom: 17,
  },
  minimal: {
    label: 'Light',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  },
}

const CONNECTOR_NAMES = {
  TYPE_2: 'Type 2',
  CCS_2: 'CCS2 Fast DC',
  BHARAT_AC001: 'Bharat AC-001',
  CHADEMO: 'CHAdeMO',
  THREE_PIN: '3-Pin',
}

function getCarSize(zoom) {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640
  let base = 36
  if (zoom <= 7) base = 30
  else if (zoom <= 9) base = 34
  else if (zoom <= 11) base = 38
  else if (zoom <= 13) base = 44
  else base = 50
  return isMobile ? Math.round(base * 0.88) : base
}

function createBoltSvg(size = 12) {
  const svgNS = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(svgNS, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('width', String(size))
  svg.setAttribute('height', String(size))
  svg.setAttribute('fill', 'currentColor')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS(svgNS, 'path')
  path.setAttribute('d', 'M13 2 3 14h9l-1 8 10-12h-9z')
  svg.appendChild(path)
  return svg
}

function buildChargerIcon(L, status) {
  const dot = document.createElement('span')
  dot.className = `trip-charger-pin__dot ${status === 'AVAILABLE' ? 'is-available' : 'is-busy'}`
  dot.appendChild(createBoltSvg(12))
  return L.divIcon({
    className: 'trip-charger-pin',
    html: dot,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  })
}

function buildCarIcon(L, size, bearing) {
  const wrap = document.createElement('div')
  wrap.className = 'trip-car'
  wrap.style.width = `${size}px`
  wrap.style.height = `${size}px`

  const img = document.createElement('img')
  img.src = '/car.gif?v=2'
  img.alt = ''
  img.draggable = false
  img.className = 'trip-car__img'
  img.style.transform = `rotate(${Number(bearing || 0).toFixed(1)}deg)`
  wrap.appendChild(img)

  return L.divIcon({
    className: 'trip-car-marker',
    html: wrap,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

/** Marker body built with textContent, so names are never read as HTML. */
function node(kind, text) {
  const root = document.createElement('div')
  root.className = `trip-node trip-node--${kind}`

  if (kind === 'destination') {
    const svgNS = 'http://www.w3.org/2000/svg'
    const pin = document.createElementNS(svgNS, 'svg')
    pin.setAttribute('viewBox', '0 0 28 36')
    pin.setAttribute('width', '28')
    pin.setAttribute('height', '36')
    pin.setAttribute('aria-hidden', 'true')
    pin.setAttribute('class', 'trip-node__pin')

    const body = document.createElementNS(svgNS, 'path')
    body.setAttribute('d', 'M14 1C7.37 1 2 6.37 2 13c0 8.5 12 21 12 21s12-12.5 12-21c0-6.63-5.37-12-12-12z')
    body.setAttribute('fill', '#C62828')
    body.setAttribute('stroke', '#FFFFFF')
    body.setAttribute('stroke-width', '2.2')

    const hole = document.createElementNS(svgNS, 'circle')
    hole.setAttribute('cx', '14')
    hole.setAttribute('cy', '13')
    hole.setAttribute('r', '4.2')
    hole.setAttribute('fill', '#FFFFFF')

    pin.append(body, hole)
    const label = document.createElement('span')
    label.className = 'trip-node__label'
    label.textContent = text
    root.append(pin, label)
    return root
  }

  if (kind === 'origin-label') {
    const label = document.createElement('span')
    label.className = 'trip-node__label trip-node__label--origin'
    label.textContent = text
    root.append(label)
    return root
  }

  const dot = document.createElement('span')
  dot.className = 'trip-node__dot'
  if (kind === 'stop') {
    dot.appendChild(createBoltSvg(12))
  }
  const label = document.createElement('span')
  label.className = 'trip-node__label'
  label.textContent = text
  root.append(label, dot)
  return root
}

function buildActionPopup(lat, lng, onChoose) {
  const box = document.createElement('div')
  box.style.cssText = 'min-width:190px;display:flex;flex-direction:column;gap:8px;'

  const title = document.createElement('p')
  title.textContent = 'Pinned location'
  title.style.cssText = 'margin:0;font-size:13px;font-weight:700;color:#141D23;'

  const coords = document.createElement('p')
  coords.textContent = `${lat.toFixed(4)}, ${lng.toFixed(4)}`
  coords.style.cssText = 'margin:0;font-size:11px;color:#6B7280;font-family:monospace;'

  const actions = document.createElement('div')
  actions.style.cssText = 'display:flex;gap:6px;'

  const mkBtn = (label, bg, color, handler) => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.textContent = label
    btn.style.cssText = `flex:1;padding:6px 10px;border:0;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;background:${bg};color:${color};`
    btn.addEventListener('click', handler)
    return btn
  }

  actions.append(
    mkBtn('Set Start', '#006E2A', '#ffffff', () => onChoose('origin')),
    mkBtn('Set Dest', '#C62828', '#ffffff', () => onChoose('destination'))
  )
  box.append(title, coords, actions)
  return box
}

function buildChargerPopup(charger, rangeKm, onPickPoint, onBook) {
  const box = document.createElement('div')
  box.style.cssText = 'min-width:220px;display:flex;flex-direction:column;gap:6px;'

  const title = document.createElement('p')
  title.textContent = charger.title || 'EV Charging Station'
  title.style.cssText = 'margin:0;font-size:13px;font-weight:700;color:#141D23;'

  const sub = document.createElement('p')
  sub.textContent = [charger.city, charger.highway].filter(Boolean).join(' • ') || `${rangeKm} km Grid Station`
  sub.style.cssText = 'margin:0;font-size:11px;color:#6B7280;'

  const specs = document.createElement('p')
  const conn = CONNECTOR_NAMES[charger.connectorType] || charger.connectorType || 'Fast Charger'
  const price = charger.pricePerKwh != null ? `₹${Number(charger.pricePerKwh).toFixed(2)}/kWh` : ''
  specs.textContent = [`${charger.powerOutputKw} kW`, conn, price].filter(Boolean).join(' · ')
  specs.style.cssText = 'margin:0;font-size:12px;font-weight:600;color:#006E2A;'

  const row = document.createElement('div')
  row.style.cssText = 'display:flex;gap:6px;margin-top:4px;'

  const mkBtn = (label, bg, color, handler) => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.textContent = label
    btn.style.cssText = `flex:1;padding:6px 8px;border:0;border-radius:8px;font-size:11px;font-weight:600;cursor:pointer;background:${bg};color:${color};`
    btn.addEventListener('click', handler)
    return btn
  }

  row.append(
    mkBtn('Start Here', '#ECF5FE', '#141D23', () =>
      onPickPoint?.('origin', { lat: charger.latitude, lng: charger.longitude, name: charger.city || charger.title })
    ),
    mkBtn('Go Here', '#ECF5FE', '#141D23', () =>
      onPickPoint?.('destination', { lat: charger.latitude, lng: charger.longitude, name: charger.city || charger.title })
    )
  )

  box.append(title, sub, specs, row)

  if (charger.id && onBook) {
    const bookBtn = document.createElement('button')
    bookBtn.type = 'button'
    bookBtn.textContent = 'Reserve Slot →'
    bookBtn.style.cssText =
      'width:100%;margin-top:2px;padding:7px 10px;border:0;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;background:#0F0F11;color:#ffffff;'
    bookBtn.addEventListener('click', () => onBook(charger.id))
    box.append(bookBtn)
  }

  return box
}

/**
 * Interactive Google Maps-like route map for Trip Planner.
 * Supports wheel zoom, map/satellite/terrain layers, click-to-drop pins,
 * draggable origin/destination markers, interactive charger popups, and turn-step focus.
 */
export default function RouteMap({
  path,
  ends,
  stops,
  mockChargers = [],
  rangeKm = 40,
  routeSource,
  routeSummary = '',
  activeStep = null,
  liveVehicle = null,
  tracking = false,
  navigating = false,
  navBanner = null,
  googleMapsUrl = '',
  focusPoint = null,
  onToggleTracking,
  onExitNavigation,
  onPickLocation,
  onLocate,
  onReserveCharger,
}) {
  const container = useRef(null)
  const mapRef = useRef(null)
  const tileRef = useRef(null)
  const layer = useRef(null)
  const stepLayer = useRef(null)
  const carMarkerRef = useRef(null)
  const carPoseRef = useRef(null)
  const carAnimRef = useRef(null)
  const prevGpsPosRef = useRef(null)

  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [mapStyle, setMapStyle] = useState('streets')
  const [pickMode, setPickMode] = useState(null) // 'origin' | 'destination' | null
  const [followCar, setFollowCar] = useState(true)

  const onPickRef = useRef(onPickLocation)
  onPickRef.current = onPickLocation
  const onBookRef = useRef(onReserveCharger)
  onBookRef.current = onReserveCharger
  const pickModeRef = useRef(pickMode)
  pickModeRef.current = pickMode
  const followCarRef = useRef(followCar)
  followCarRef.current = followCar
  const navigatingRef = useRef(navigating)
  navigatingRef.current = navigating

  useEffect(() => {
    let cancelled = false
    let stopResize = () => {}
    let syncCarZoom = () => {}
    loadLeaflet()
      .then((L) => {
        if (cancelled || !container.current) return
        const map = L.map(container.current, {
          center: TAMIL_NADU,
          zoom: 7,
          zoomControl: false,
          scrollWheelZoom: true,
        })
        L.control.zoom({ position: 'bottomright' }).addTo(map)
        L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map)

        const def = TILE_LAYERS.streets
        tileRef.current = L.tileLayer(def.url, {
          maxZoom: def.maxZoom,
          keepBuffer: 4,
          updateWhenIdle: false,
          attribution: def.attribution,
        }).addTo(map)

        const vPane = map.createPane('vehiclePane')
        vPane.style.zIndex = '680'
        vPane.style.pointerEvents = 'none'

        layer.current = L.layerGroup().addTo(map)
        stepLayer.current = L.layerGroup().addTo(map)

        syncCarZoom = () => {
          const marker = carMarkerRef.current
          if (!marker) return
          const size = getCarSize(map.getZoom())
          const bearing = carPoseRef.current?.bearing ?? 0
          marker.setIcon(buildCarIcon(L, size, bearing))
        }
        map.on('zoomend', syncCarZoom)
        map.on('dragstart', () => {
          if (navigatingRef.current) setFollowCar(false)
        })
        window.addEventListener('resize', syncCarZoom)

        map.on('click', (e) => {
          const { lat, lng } = e.latlng
          if (pickModeRef.current) {
            const target = pickModeRef.current
            setPickMode(null)
            onPickRef.current?.(target, { lat, lng })
            return
          }
          const popupContent = buildActionPopup(lat, lng, (target) => {
            map.closePopup()
            onPickRef.current?.(target, { lat, lng })
          })
          L.popup({ closeButton: true, offset: [0, -4] })
            .setLatLng([lat, lng])
            .setContent(popupContent)
            .openOn(map)
        })

        mapRef.current = map
        stopResize = attachMapResizeObserver(container.current, map)
        setReady(true)
      })
      .catch(() => !cancelled && setFailed(true))

    return () => {
      cancelled = true
      if (carAnimRef.current) cancelAnimationFrame(carAnimRef.current)
      window.removeEventListener('resize', syncCarZoom)
      carMarkerRef.current = null
      stopResize()
      mapRef.current?.remove()
      mapRef.current = null
    }
  }, [])

  // Swap tile layer smoothly when user switches Map / Satellite / Terrain / Light.
  useEffect(() => {
    if (!ready || !mapRef.current || !window.L) return
    const L = window.L
    const spec = TILE_LAYERS[mapStyle] || TILE_LAYERS.streets
    if (tileRef.current) {
      mapRef.current.removeLayer(tileRef.current)
    }
    tileRef.current = L.tileLayer(spec.url, {
      maxZoom: spec.maxZoom,
      keepBuffer: 4,
      updateWhenIdle: false,
      attribution: spec.attribution,
    }).addTo(mapRef.current)
  }, [ready, mapStyle])

  const pathSummary = path.length
    ? [path.length, path[0]?.lat, path[0]?.lng, path[path.length - 1]?.lat, path[path.length - 1]?.lng]
    : [0]
  const signature = JSON.stringify([pathSummary, ends, stops, mockChargers.length, rangeKm, routeSource, routeSummary])
  const fitted = useRef('')

  const fitCurrentBounds = () => {
    const map = mapRef.current
    if (!map) return
    map.invalidateSize({ animate: false, pan: false })
    const points = path.map((p) => [p.lat, p.lng])
    const bounds =
      points.length > 1
        ? points
        : [ends.origin, ends.destination].filter((p) => p?.lat != null && p?.lng != null).map((p) => [p.lat, p.lng])
    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [56, 56], maxZoom: 13 })
    } else {
      map.setView(TAMIL_NADU, 7)
    }
  }

  useEffect(() => {
    if (!ready) return
    const L = window.L
    const map = mapRef.current
    layer.current.clearLayers()
    const points = path.map((p) => [p.lat, p.lng])

    mockChargers.forEach((charger) => {
      if (charger.latitude == null || charger.longitude == null) return
      const pin = L.marker([charger.latitude, charger.longitude], {
        icon: buildChargerIcon(L, charger.status),
        title: charger.title,
        zIndexOffset: 180,
      }).addTo(layer.current)
      pin.bindTooltip(
        `${charger.title} • ${charger.powerOutputKw} kW (${rangeKm} km grid)`,
        { direction: 'top', offset: [0, -14] }
      )
      pin.bindPopup(() =>
        buildChargerPopup(
          charger,
          rangeKm,
          (target, pt) => {
            map.closePopup()
            onPickRef.current?.(target, pt)
          },
          (chargerId) => {
            map.closePopup()
            onBookRef.current?.(chargerId)
          }
        )
      )
    })

    if (points.length > 1) {
      const isFallback = routeSource === 'FALLBACK'
      const casing = L.polyline(points, {
        color: isFallback ? '#004D1D' : '#0B57D0',
        weight: 8.5,
        opacity: isFallback ? 0.25 : 0.9,
        interactive: false,
      }).addTo(layer.current)
      const routeLine = L.polyline(points, {
        color: isFallback ? '#006E2A' : '#1A73E8',
        weight: 5,
        opacity: isFallback ? 0.85 : 0.98,
        dashArray: isFallback ? '8 6' : undefined,
      }).addTo(layer.current)
      casing.bringToFront()
      routeLine.bringToFront()
      if (routeSummary) {
        routeLine.bindTooltip(routeSummary, { sticky: true, direction: 'top', offset: [0, -8] })
      }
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

    const addDestinationPin = (point, text) => {
      const marker = L.marker([point.lat, point.lng], {
        icon: L.divIcon({ className: 'trip-marker', html: node('destination', text), iconSize: [0, 0] }),
        draggable: Boolean(onPickRef.current),
        zIndexOffset: 500,
      }).addTo(layer.current)

      marker.bindTooltip('Drag pin to reroute', { direction: 'top', offset: [0, -28] })
      marker.on('dragend', () => {
        const pos = marker.getLatLng()
        onPickRef.current?.('destination', { lat: pos.lat, lng: pos.lng })
      })
      return marker
    }

    if (ends.origin) {
      const labelAnchor = points.length > 1 ? { lat: points[0][0], lng: points[0][1] } : ends.origin
      L.marker([labelAnchor.lat, labelAnchor.lng], {
        icon: L.divIcon({
          className: 'trip-marker trip-marker--noninteractive',
          html: node('origin-label', ends.origin.name),
          iconSize: [0, 0],
        }),
        interactive: false,
        keyboard: false,
        zIndexOffset: 250,
      }).addTo(layer.current)
    }
    if (ends.destination) addDestinationPin(ends.destination, ends.destination.name)

    stops.forEach((stop) => {
      const m = L.marker([stop.lat, stop.lng], {
        icon: L.divIcon({ className: 'trip-marker', html: node('stop', stop.label), iconSize: [0, 0] }),
        keyboard: false,
        zIndexOffset: 1000,
      }).addTo(layer.current)
      if (stop.detail) {
        m.bindTooltip(stop.detail, { direction: 'top', offset: [0, -14] })
      }
    })

    const routeKey = points.length > 1 ? JSON.stringify([pathSummary, ends]) : 'overview'
    if (fitted.current !== routeKey) {
      fitted.current = routeKey
      if (points.length > 1) fitCurrentBounds()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, signature])

  // Smoothly position, animate, and orient the top-view car marker along the OSRM route or live GPS.
  useEffect(() => {
    if (!ready || !mapRef.current || !window.L) return
    const L = window.L
    const map = mapRef.current

    let targetPos = null
    let targetBearing = carPoseRef.current?.bearing ?? 0

    if (liveVehicle?.lat != null && liveVehicle?.lng != null) {
      const snap = projectPointToRoute(liveVehicle, path, 0.08)
      targetPos = snap?.point || { lat: liveVehicle.lat, lng: liveVehicle.lng }

      const hasCompassHeading =
        Number.isFinite(liveVehicle.heading) &&
        liveVehicle.heading >= 0 &&
        (liveVehicle.speed == null || liveVehicle.speed > 0.4)

      if (hasCompassHeading) {
        targetBearing = liveVehicle.heading
      } else if (snap?.snapped && snap.segmentBearing != null) {
        targetBearing = snap.segmentBearing
      } else if (prevGpsPosRef.current && distanceKm(prevGpsPosRef.current, targetPos) > 0.003) {
        targetBearing = bearingDegrees(prevGpsPosRef.current, targetPos)
      } else if (path.length >= 2 || (ends?.origin && ends?.destination)) {
        targetBearing = initialRouteBearing(path, ends)
      }
      prevGpsPosRef.current = targetPos
    } else {
      prevGpsPosRef.current = null
      if (path.length >= 2) {
        targetPos = path[0]
      } else if (ends?.origin?.lat != null && ends?.origin?.lng != null) {
        targetPos = ends.origin
      }
      if (targetPos) {
        targetBearing = initialRouteBearing(path, ends)
      }
    }

    if (!targetPos) {
      if (carAnimRef.current) cancelAnimationFrame(carAnimRef.current)
      carMarkerRef.current?.remove()
      carMarkerRef.current = null
      carPoseRef.current = null
      return
    }

    const size = getCarSize(map.getZoom())
    if (!carMarkerRef.current) {
      const marker = L.marker([targetPos.lat, targetPos.lng], {
        pane: 'vehiclePane',
        interactive: false,
        keyboard: false,
        icon: buildCarIcon(L, size, targetBearing),
      }).addTo(map)
      carMarkerRef.current = marker
      carPoseRef.current = { lat: targetPos.lat, lng: targetPos.lng, bearing: targetBearing }
      return
    }

    const startPose = carPoseRef.current || { lat: targetPos.lat, lng: targetPos.lng, bearing: targetBearing }
    const jumpKm = distanceKm(startPose, targetPos)
    const bearingDiff = shortestAngleDelta(startPose.bearing, targetBearing)

    const applyPose = (lat, lng, bearing) => {
      carMarkerRef.current?.setLatLng([lat, lng])
      const el = carMarkerRef.current?.getElement()
      const img = el?.querySelector('.trip-car__img')
      if (img) {
        img.style.transform = `rotate(${bearing.toFixed(1)}deg)`
      }
      carPoseRef.current = { lat, lng, bearing }
    }

    if (carAnimRef.current) cancelAnimationFrame(carAnimRef.current)

    // Large city/source switches place the car directly; local/GPS updates animate smoothly.
    if (jumpKm > 25 || (jumpKm < 0.0005 && Math.abs(bearingDiff) < 0.5)) {
      applyPose(targetPos.lat, targetPos.lng, targetBearing)
      if (navigatingRef.current && followCarRef.current) {
        map.panTo([targetPos.lat, targetPos.lng], { animate: true })
      }
      return
    }

    const duration = liveVehicle ? 700 : 480
    const startTime = performance.now()
    const step = (now) => {
      const raw = Math.min(1, (now - startTime) / duration)
      const t = 1 - Math.pow(1 - raw, 3)
      const lat = startPose.lat + (targetPos.lat - startPose.lat) * t
      const lng = startPose.lng + (targetPos.lng - startPose.lng) * t
      const bearing = (startPose.bearing + bearingDiff * t + 360) % 360
      applyPose(lat, lng, bearing)
      if (raw < 1) {
        carAnimRef.current = requestAnimationFrame(step)
      } else {
        carAnimRef.current = null
      }
    }
    carAnimRef.current = requestAnimationFrame(step)
    if (navigatingRef.current && followCarRef.current && liveVehicle) {
      map.panTo([targetPos.lat, targetPos.lng], { animate: true })
    }
  }, [ready, path, ends, liveVehicle])

  // Enter navigation camera mode centered on the vehicle when Navigate starts.
  useEffect(() => {
    if (!ready || !mapRef.current) return
    if (!navigating) return
    setFollowCar(true)
    const pose = carPoseRef.current || (path.length >= 2 ? path[0] : ends?.origin)
    if (pose?.lat != null && pose?.lng != null) {
      mapRef.current.flyTo([pose.lat, pose.lng], Math.max(mapRef.current.getZoom(), 14), { duration: 0.7 })
    }
  }, [ready, navigating])

  // Smoothly focus map when the user grabs their current GPS location.
  useEffect(() => {
    if (!ready || !mapRef.current || !focusPoint?.lat || !focusPoint?.lng) return
    mapRef.current.flyTo([focusPoint.lat, focusPoint.lng], Math.max(mapRef.current.getZoom(), 13), { duration: 0.65 })
  }, [ready, focusPoint])

  const recenterOnVehicle = () => {
    setFollowCar(true)
    const pose = carPoseRef.current || (path.length >= 2 ? path[0] : ends?.origin)
    if (pose?.lat != null && pose?.lng != null && mapRef.current) {
      mapRef.current.flyTo([pose.lat, pose.lng], Math.max(mapRef.current.getZoom(), 15), { duration: 0.55 })
    }
  }

  // Fly cleanly to a clicked Turn-by-Turn step like Google Maps directions.
  useEffect(() => {
    if (!ready || !stepLayer.current || !window.L) return
    const L = window.L
    stepLayer.current.clearLayers()
    if (!activeStep || activeStep.latitude == null || activeStep.longitude == null) return

    const marker = L.marker([activeStep.latitude, activeStep.longitude], {
      icon: L.divIcon({
        className: 'trip-marker',
        html: node('step-focus', activeStep.instruction),
        iconSize: [0, 0],
      }),
      zIndexOffset: 1400,
    }).addTo(stepLayer.current)

    mapRef.current?.flyTo([activeStep.latitude, activeStep.longitude], Math.max(mapRef.current.getZoom(), 13), {
      duration: 0.6,
    })
    marker.bindTooltip(activeStep.instruction, { permanent: false, direction: 'top' })
  }, [ready, activeStep])

  const togglePick = (mode) => setPickMode((curr) => (curr === mode ? null : mode))

  return (
    <div
      className={`trip-map ${mapStyle === 'minimal' ? 'trip-map--minimal' : ''} ${pickMode ? 'trip-map--picking' : ''} relative h-[380px] w-full overflow-hidden rounded-[16px] bg-[#E6EFF8] md:h-[520px]`}
    >
      <div ref={container} className="h-full w-full" />

      {/* Live Turn-by-Turn Navigation HUD */}
      {navigating && navBanner && (
        <div
          role="region"
          aria-label="Live navigation"
          className="absolute inset-x-3 top-3 z-[550] flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-[#0F0F11]/95 px-4 py-3 text-white shadow-[0_12px_28px_rgba(0,0,0,0.3)] backdrop-blur-md"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#006E2A] text-white">
              <Navigation size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[14px] font-bold">{navBanner.instruction}</p>
              <p className="truncate text-[12px] text-[#D1D5DB]">
                {[navBanner.distanceText, navBanner.etaText, navBanner.stopText].filter(Boolean).join(' • ')}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {!followCar && (
              <button
                type="button"
                onClick={recenterOnVehicle}
                className="rounded-full bg-[#ECF5FE] px-3 py-1.5 text-[12px] font-semibold text-[#141D23] hover:bg-white"
              >
                Recenter
              </button>
            )}
            {googleMapsUrl && (
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-[#1F2937] px-3 py-1.5 text-[12px] font-semibold text-white no-underline hover:bg-[#374151]"
              >
                Maps <ExternalLink size={12} aria-hidden="true" />
              </a>
            )}
            {onExitNavigation && (
              <button
                type="button"
                onClick={onExitNavigation}
                aria-label="Exit navigation"
                className="flex size-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Top-right pick-on-map controls (like Google Maps drop pin) */}
      {onPickLocation && !navigating && (
        <div className="absolute top-3 right-3 z-[500] flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => togglePick('origin')}
            aria-pressed={pickMode === 'origin'}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold shadow-[0_2px_8px_rgba(0,0,0,0.18)] transition-colors ${
              pickMode === 'origin' ? 'bg-[#006E2A] text-white' : 'bg-white text-[#141D23] hover:bg-[#ECF5FE]'
            }`}
          >
            <MapPin size={13} className={pickMode === 'origin' ? 'text-white' : 'text-[#006E2A]'} aria-hidden="true" />
            {pickMode === 'origin' ? 'Click map for Start…' : 'Pick Start'}
          </button>
          <button
            type="button"
            onClick={() => togglePick('destination')}
            aria-pressed={pickMode === 'destination'}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold shadow-[0_2px_8px_rgba(0,0,0,0.18)] transition-colors ${
              pickMode === 'destination' ? 'bg-[#C62828] text-white' : 'bg-white text-[#141D23] hover:bg-[#ECF5FE]'
            }`}
          >
            <MapPin size={13} className={pickMode === 'destination' ? 'text-white' : 'text-[#C62828]'} aria-hidden="true" />
            {pickMode === 'destination' ? 'Click map for Dest…' : 'Pick Dest'}
          </button>
        </div>
      )}

      {/* Bottom-left Google Maps-style layer switcher */}
      <div
        role="group"
        aria-label="Map style"
        className="absolute bottom-8 left-3 z-[500] flex items-center gap-1 rounded-[12px] bg-white/95 p-1 shadow-[0_2px_10px_rgba(0,0,0,0.2)] backdrop-blur-sm"
      >
        <Layers size={14} className="mx-1.5 text-[#4B5563]" aria-hidden="true" />
        {Object.entries(TILE_LAYERS).map(([key, spec]) => {
          const active = mapStyle === key
          return (
            <button
              key={key}
              type="button"
              onClick={() => setMapStyle(key)}
              aria-pressed={active}
              className={`rounded-[8px] px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                active ? 'bg-[#0F0F11] text-white' : 'text-[#4B5563] hover:bg-[#ECF5FE] hover:text-[#141D23]'
              }`}
            >
              {spec.label}
            </button>
          )
        })}
      </div>

      {/* Bottom-right Fit Route, Live GPS & Recenter above zoom +/- */}
      <div className="absolute right-[10px] bottom-[92px] z-[500] flex flex-col gap-1.5">
        {onToggleTracking && (
          <button
            type="button"
            onClick={onToggleTracking}
            aria-pressed={tracking}
            aria-label={tracking ? 'Stop live GPS tracking' : 'Track live vehicle GPS'}
            title={tracking ? 'Live GPS tracking active' : 'Track live GPS vehicle'}
            className={`flex size-[32px] items-center justify-center rounded-[10px] border border-solid shadow-[0_2px_10px_rgba(15,15,17,0.14)] transition-colors ${
              tracking
                ? 'border-[#006E2A] bg-[#006E2A] text-white'
                : 'border-black/10 bg-white text-[#141D23] hover:bg-[#ECF5FE]'
            }`}
          >
            <Navigation size={15} aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={fitCurrentBounds}
          aria-label="Fit route on map"
          title="Fit route on map"
          className="flex size-[32px] items-center justify-center rounded-[10px] border border-solid border-black/10 bg-white text-[#141D23] shadow-[0_2px_10px_rgba(15,15,17,0.14)] hover:bg-[#ECF5FE]"
        >
          <Maximize2 size={15} aria-hidden="true" />
        </button>
        {onLocate && (
          <button
            type="button"
            onClick={onLocate}
            aria-label="Center on my location"
            title="Use my current location"
            className="flex size-[32px] items-center justify-center rounded-[10px] border border-solid border-black/10 bg-white text-[#006E2A] shadow-[0_2px_10px_rgba(15,15,17,0.14)] hover:bg-[#ECF5FE]"
          >
            <Crosshair size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      {failed && (
        <p role="alert" className="absolute inset-0 flex items-center justify-center text-[14px] text-[#141D23]">
          The map could not be loaded.
        </p>
      )}
    </div>
  )
}
