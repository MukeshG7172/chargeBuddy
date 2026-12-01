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

export const CITIES = [
  ['Chennai', 13.0827, 80.2707],
  ['Bengaluru', 12.9716, 77.5946],
  ['Hosur', 12.7409, 77.8253],
  ['Vellore', 12.9165, 79.1325],
  ['Krishnagiri', 12.5186, 78.2137],
  ['Pondicherry', 11.9416, 79.8083],
  ['Villupuram', 11.9401, 79.4861],
  ['Tindivanam', 12.233, 79.6508],
  ['Salem', 11.6643, 78.146],
  ['Erode', 11.341, 77.7172],
  ['Coimbatore', 11.0168, 76.9558],
  ['Trichy', 10.7905, 78.7047],
  ['Madurai', 9.9252, 78.1198],
  ['Tirunelveli', 8.7139, 77.7567],
  ['Kanyakumari', 8.0883, 77.5385],
  ['Kochi', 9.9312, 76.2673],
  ['Mysuru', 12.2958, 76.6394],
  ['Hyderabad', 17.385, 78.4867],
].map(([name, lat, lng]) => ({ name, lat, lng }))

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
