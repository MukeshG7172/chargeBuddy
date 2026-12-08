// Pure trip maths. The route (distance, stop points) comes from POST /trips/plan;
// the stops are chosen here so both battery sliders take effect.

export const RESERVE_SOC = 15 // never arrive anywhere below this
const FAST_CHARGE_LIMIT = 85
const AVERAGE_SPEED_KMH = 60 // same as the backend estimate
const TAPER_FACTOR = 1.12 // same as the backend estimate

export const VEHICLES = [
  { id: 'nexon', label: 'Tata Nexon EV · 40.5 kWh', capacity: 40.5, consumption: 140 },
  { id: 'zs', label: 'MG ZS EV · 50.3 kWh', capacity: 50.3, consumption: 150 },
  { id: 'atto3', label: 'BYD Atto 3 · 60.5 kWh', capacity: 60.5, consumption: 155 },
  { id: 'xuv400', label: 'Mahindra XUV400 · 39.4 kWh', capacity: 39.4, consumption: 145 },
]

import { TAMIL_NADU_CITIES } from '@/data/tamilNaduChargers'

export const CITIES = TAMIL_NADU_CITIES

export const findCity = (text) =>
  CITIES.find((c) => c.name.toLowerCase() === String(text || '').trim().toLowerCase()) || null

export function distanceKm(a, b) {
  const rad = (deg) => (deg * Math.PI) / 180
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

export function chargeMinutes(fromSoc, toSoc, capacityKwh, powerKw) {
  if (!(powerKw > 0) || toSoc <= fromSoc) return 0
  const energy = ((toSoc - fromSoc) / 100) * capacityKwh
  return Math.max(15, Math.round((energy / powerKw) * 60 * TAPER_FACTOR))
}

export const driveMinutes = (km) => Math.round((km / AVERAGE_SPEED_KMH) * 60)

/** Decode an OSRM/Google Encoded Polyline (precision 1e5) into [{ lat, lng }]. */
export function decodePolyline(encoded) {
  if (!encoded || typeof encoded !== 'string') return []
  const points = []
  let index = 0
  let lat = 0
  let lng = 0

  while (index < encoded.length) {
    let shift = 0
    let result = 0
    let b
    do {
      if (index >= encoded.length) return points
      b = encoded.charCodeAt(index++) - 63
      result |= (b & 0x1f) << shift
      shift += 5
    } while (b >= 0x20)
    const dLat = result & 1 ? ~(result >> 1) : result >> 1
    lat += dLat

    shift = 0
    result = 0
    do {
      if (index >= encoded.length) return points
      b = encoded.charCodeAt(index++) - 63
      result |= (b & 0x1f) << shift
      shift += 5
    } while (b >= 0x20)
    const dLng = result & 1 ? ~(result >> 1) : result >> 1
    lng += dLng

    points.push({
      lat: Math.round((lat / 1e5) * 100000) / 100000,
      lng: Math.round((lng / 1e5) * 100000) / 100000,
    })
  }
  return points
}

/** Forward compass bearing in degrees [0, 360) from point `a` to point `b`. */
export function bearingDegrees(a, b) {
  if (!a || !b) return 0
  const lat1 = (Number(a.lat) * Math.PI) / 180
  const lat2 = (Number(b.lat) * Math.PI) / 180
  const dLng = ((Number(b.lng) - Number(a.lng)) * Math.PI) / 180
  if (Math.abs(lat2 - lat1) < 1e-9 && Math.abs(dLng) < 1e-9) return 0
  const y = Math.sin(dLng) * Math.cos(lat2)
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng)
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360
}

/** Signed shortest angular difference (-180, 180] from `fromDeg` to `toDeg`. */
export function shortestAngleDelta(fromDeg, toDeg) {
  return ((((toDeg - fromDeg) % 360) + 540) % 360) - 180
}

/** Initial compass bearing along an OSRM route path (or origin -> destination fallback). */
export function initialRouteBearing(path, ends) {
  if (Array.isArray(path) && path.length >= 2) {
    const start = path[0]
    for (let i = 1; i < path.length; i++) {
      if (distanceKm(start, path[i]) >= 0.02 || i === path.length - 1) {
        return bearingDegrees(start, path[i])
      }
    }
  }
  if (ends?.origin && ends?.destination) {
    return bearingDegrees(ends.origin, ends.destination)
  }
  return 0
}

/**
 * Snap a GPS coordinate onto the nearest OSRM polyline segment when within `maxSnapKm`.
 * Uses local equirectangular scaling so road-segment projection stays accurate across zooms.
 */
export function projectPointToRoute(point, path, maxSnapKm = 0.08) {
  if (!point || !Number.isFinite(point.lat) || !Number.isFinite(point.lng)) return null
  if (!Array.isArray(path) || path.length < 2) {
    return { point: { lat: point.lat, lng: point.lng }, snapped: false, distanceKm: Infinity, segmentBearing: null }
  }

  const cosLat = Math.cos((point.lat * Math.PI) / 180) || 1
  let bestDistSq = Infinity
  let bestPoint = null
  let bestBearing = null

  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i]
    const b = path[i + 1]
    const ax = (a.lng - point.lng) * cosLat
    const ay = a.lat - point.lat
    const bx = (b.lng - point.lng) * cosLat
    const by = b.lat - point.lat
    const dx = bx - ax
    const dy = by - ay
    const lenSq = dx * dx + dy * dy
    const t = lenSq > 1e-16 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lenSq)) : 0
    const px = ax + t * dx
    const py = ay + t * dy
    const dSq = px * px + py * py
    if (dSq < bestDistSq) {
      bestDistSq = dSq
      bestPoint = {
        lat: a.lat + t * (b.lat - a.lat),
        lng: a.lng + t * (b.lng - a.lng),
      }
      bestBearing = bearingDegrees(a, b)
    }
  }

  const distKm = bestPoint ? distanceKm(point, bestPoint) : Infinity
  if (bestPoint && distKm <= maxSnapKm) {
    return { point: bestPoint, snapped: true, distanceKm: distKm, segmentBearing: bestBearing }
  }
  return { point: { lat: point.lat, lng: point.lng }, snapped: false, distanceKm: distKm, segmentBearing: bestBearing }
}

/** Prefer OSRM decoded road geometry, else decode polyline string, else itinerary waypoints. */
export function resolveRoutePath(route) {
  if (!route) return []
  if (Array.isArray(route.routeGeometry) && route.routeGeometry.length >= 2) {
    const valid = route.routeGeometry
      .filter((p) => Number.isFinite(Number(p?.lat)) && Number.isFinite(Number(p?.lng)))
      .map((p) => ({ lat: Number(p.lat), lng: Number(p.lng) }))
    if (valid.length >= 2) return valid
  }
  if (route.encodedPolyline) {
    const decoded = decodePolyline(route.encodedPolyline)
    if (decoded.length >= 2) return decoded
  }
  return (route.itinerary || [])
    .filter((w) => Number.isFinite(Number(w?.latitude)) && Number.isFinite(Number(w?.longitude)))
    .map((w) => ({ lat: Number(w.latitude), lng: Number(w.longitude) }))
}

/** Downsample dense road polylines while keeping endpoints for fast spatial matching. */
export function samplePathPoints(points, maxPoints = 80) {
  if (!Array.isArray(points) || points.length <= maxPoints) return points || []
  const step = (points.length - 1) / (maxPoints - 1)
  const out = []
  for (let i = 0; i < maxPoints; i++) {
    out.push(points[Math.round(i * step)])
  }
  return out
}

function formatOsrmInstruction(type = '', modifier = '', roadName = '', exit = 0) {
  const modText = modifier ? modifier.replace(/_/g, ' ') : ''
  const onto = roadName ? ` onto ${roadName}` : ''
  switch (type) {
    case 'depart':
      return roadName ? `Start on ${roadName}` : `Start${modText ? ` heading ${modText}` : ''}`
    case 'arrive':
      return 'Arrive at destination'
    case 'turn':
      return `Turn ${modText || 'ahead'}${onto}`
    case 'new name':
    case 'continue':
      return `Continue ${modText || 'straight'}${onto}`
    case 'merge':
      return `Merge ${modText}${onto}`.trim()
    case 'on ramp':
    case 'off ramp':
      return `${type === 'on ramp' ? 'Take ramp' : 'Take exit ramp'}${modText ? ` ${modText}` : ''}${onto}`
    case 'fork':
      return `Keep ${modText || 'straight'} at fork${onto}`
    case 'roundabout':
    case 'rotary':
      return `Enter roundabout${exit > 0 ? ` and take exit ${exit}` : ''}${onto}`
    case 'end of road':
      return `At end of road, turn ${modText || 'ahead'}${onto}`
    default: {
      const action = type ? type.charAt(0).toUpperCase() + type.slice(1).replace(/_/g, ' ') : 'Proceed'
      return `${action}${modText ? ` ${modText}` : ''}${onto}`.trim()
    }
  }
}

/** Direct browser OSRM lookup used when the backend returns no road polyline (e.g. fallback/stale server). */
export async function fetchOsrmRoute(origin, destination, { signal } = {}) {
  if (!origin || !destination) return null
  if (!Number.isFinite(origin.lat) || !Number.isFinite(origin.lng) || !Number.isFinite(destination.lat) || !Number.isFinite(destination.lng)) {
    return null
  }
  const url = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=polyline&steps=true`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 9000)
  const onAbort = () => controller.abort()
  signal?.addEventListener?.('abort', onAbort, { once: true })

  try {
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } })
    const data = await res.json().catch(() => null)
    if (!data) return null
    if (data.code === 'NoRoute' || data.code === 'NoSegment') {
      return {
        routeSource: 'NO_ROUTE',
        routeNotice: data.message || 'No drivable road route found between these points.',
      }
    }
    if (data.code !== 'Ok' || !Array.isArray(data.routes) || !data.routes[0]) {
      return null
    }
    const primary = data.routes[0]
    const routeGeometry = decodePolyline(primary.geometry)
    if (routeGeometry.length < 2 || !(primary.distance > 0)) {
      return {
        routeSource: 'NO_ROUTE',
        routeNotice: 'No drivable road route found between these points.',
      }
    }

    const navigationSteps = []
    const legs = Array.isArray(primary.legs) ? primary.legs : []
    for (const leg of legs) {
      for (const step of leg.steps || []) {
        const m = step.maneuver || {}
        const type = m.type || ''
        if ((step.distance || 0) <= 0.5 && type !== 'depart' && type !== 'arrive') continue
        const roadName = String(step.name || step.ref || '').trim()
        navigationSteps.push({
          instruction: formatOsrmInstruction(type, m.modifier || '', roadName, m.exit || 0),
          roadName,
          maneuverType: type,
          maneuverModifier: m.modifier || '',
          distanceKm: Math.round(((step.distance || 0) / 1000) * 100) / 100,
          durationMinutes: Math.round((step.duration || 0) / 60),
          latitude: Array.isArray(m.location) ? m.location[1] : null,
          longitude: Array.isArray(m.location) ? m.location[0] : null,
        })
      }
    }

    return {
      routeSource: 'OSRM',
      routeNotice: 'Live road-network route calculated via OSRM',
      encodedPolyline: primary.geometry,
      routeGeometry,
      navigationSteps,
      totalDistanceKm: Math.round((primary.distance / 1000) * 10) / 10,
      estimatedDriveTimeMinutes: Math.max(1, Math.round((primary.duration || 0) / 60)),
    }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener?.('abort', onAbort)
  }
}

/** Enrich a trip route with OSRM road geometry and snap custom intermediate waypoints onto the road. */
export function mergeOsrmIntoRoute(route, osrm) {
  if (!route || !osrm?.routeGeometry || osrm.routeGeometry.length < 2) return route
  const cumulative = [0]
  for (let i = 1; i < osrm.routeGeometry.length; i++) {
    cumulative[i] = cumulative[i - 1] + distanceKm(osrm.routeGeometry[i - 1], osrm.routeGeometry[i])
  }
  const totalRoadKm = cumulative[cumulative.length - 1] || osrm.totalDistanceKm
  const isCustomRoute = String(route.corridorId || '').startsWith('custom-')
  const newTotalKm = isCustomRoute ? osrm.totalDistanceKm : route.totalDistanceKm

  const itinerary = Array.isArray(route.itinerary)
    ? route.itinerary.map((wp, idx, arr) => {
        if (!isCustomRoute || idx === 0 || idx === arr.length - 1 || !(route.totalDistanceKm > 0)) {
          return wp
        }
        const frac = wp.distanceKmFromStart / route.totalDistanceKm
        const targetRoadKm = frac * totalRoadKm
        let cursor = 0
        while (cursor < osrm.routeGeometry.length - 1 && cumulative[cursor] < targetRoadKm) cursor++
        const pt = osrm.routeGeometry[cursor]
        return {
          ...wp,
          latitude: pt.lat,
          longitude: pt.lng,
          distanceKmFromStart: Math.round(frac * newTotalKm * 10) / 10,
        }
      })
    : []

  return {
    ...route,
    routeSource: 'OSRM',
    routeNotice: osrm.routeNotice,
    encodedPolyline: osrm.encodedPolyline,
    routeGeometry: osrm.routeGeometry,
    navigationSteps: osrm.navigationSteps,
    totalDistanceKm: newTotalKm,
    estimatedDriveTimeMinutes: isCustomRoute ? osrm.estimatedDriveTimeMinutes : route.estimatedDriveTimeMinutes,
    itinerary,
  }
}

export function formatDuration(minutes) {
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  return h ? `${h}h ${m}m` : `${m}m`
}

/** Places on the route where the car could charge, in driving order. */
export function stopCandidates(route) {
  return (route?.itinerary || [])
    .slice(1, -1)
    .filter((w) => w.powerOutputKw > 0 && w.latitude && w.longitude)
    .sort((a, b) => a.distanceKmFromStart - b.distanceKmFromStart)
}

/**
 * Fewest stops: always drive to the furthest reachable point, then charge just
 * enough to arrive with the target, or up to the fast-charge limit.
 */
export function planStops(route, { startSoc, targetSoc, vehicle }) {
  const total = Number(route.totalDistanceKm)
  const socPerKm = vehicle.consumption / (vehicle.capacity * 10)
  const candidates = stopCandidates(route)
  const stops = []
  let position = 0
  let soc = startSoc

  const arrivalAfter = (km) => soc - (km - position) * socPerKm

  while (arrivalAfter(total) < targetSoc) {
    const reachable = candidates.filter(
      (c) => c.distanceKmFromStart > position && arrivalAfter(c.distanceKmFromStart) >= RESERVE_SOC
    )
    const next = reachable[reachable.length - 1]
    if (!next) break

    const km = next.distanceKmFromStart
    const arrive = arrivalAfter(km)
    const needed = targetSoc + (total - km) * socPerKm
    let depart = needed
    if (needed > 100) {
      const canHop = candidates.some(
        (c) => c.distanceKmFromStart > km && FAST_CHARGE_LIMIT - (c.distanceKmFromStart - km) * socPerKm >= RESERVE_SOC
      )
      depart = canHop ? FAST_CHARGE_LIMIT : 100
    }
    depart = Math.min(100, Math.ceil(Math.max(depart, arrive)))

    stops.push({ waypoint: next, km, arriveSoc: Math.floor(arrive), departSoc: depart })
    position = km
    soc = depart
  }

  const arrivalSoc = arrivalAfter(total)
  return {
    stops,
    totalKm: total,
    arrivalSoc: Math.max(0, Math.floor(arrivalSoc)),
    reachable: arrivalSoc >= RESERVE_SOC,
    meetsTarget: arrivalSoc >= targetSoc - 0.01,
  }
}
