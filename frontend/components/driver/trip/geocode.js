import { CITIES } from './tripPlan'

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org'
const PHOTON_BASE = 'https://photon.komoot.io/api'

function dedupePlaces(items) {
  const seen = new Set()
  const out = []
  for (const item of items) {
    if (!item || !Number.isFinite(item.lat) || !Number.isFinite(item.lng)) continue
    const key = `${item.name.toLowerCase()}|${item.lat.toFixed(2)}|${item.lng.toFixed(2)}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
  }
  return out
}

function buildDisplay(name, parts) {
  const clean = parts.filter((p) => p && p.toLowerCase() !== name.toLowerCase())
  const secondary = [...new Set(clean)].join(', ')
  const label = clean.length ? `${name}, ${clean[0]}` : name
  return { secondary, label }
}

function fromNominatim(hit) {
  const addr = hit.address || {}
  const primary =
    hit.name ||
    addr.city ||
    addr.town ||
    addr.village ||
    addr.suburb ||
    addr.county ||
    String(hit.display_name || '').split(',')[0].trim()
  if (!primary) return null
  const cityLike = addr.city || addr.town || addr.village || addr.state_district || addr.county
  const { secondary, label } = buildDisplay(primary, [cityLike, addr.state, addr.country])
  return {
    id: `nom-${hit.place_id}`,
    name: primary,
    secondary,
    label,
    lat: Number(hit.lat),
    lng: Number(hit.lon),
  }
}

function fromPhoton(feature) {
  const p = feature?.properties || {}
  const coords = feature?.geometry?.coordinates || []
  const primary = p.name || p.city || p.town || p.village
  if (!primary || coords.length < 2) return null
  const { secondary, label } = buildDisplay(primary, [p.city || p.county, p.state, p.country])
  return {
    id: `pho-${p.osm_id || primary}-${coords[1].toFixed(3)}`,
    name: primary,
    secondary,
    label,
    lat: Number(coords[1]),
    lng: Number(coords[0]),
  }
}

function localFallback(query) {
  const q = query.trim().toLowerCase()
  return CITIES.filter((c) => c.name.toLowerCase().includes(q))
    .slice(0, 6)
    .map((c) => ({
      id: `city-${c.name}`,
      name: c.name,
      secondary: 'India',
      label: c.name,
      lat: c.lat,
      lng: c.lng,
    }))
}

/**
 * Search Indian places/addresses/cities via OpenStreetMap Nominatim with
 * Photon & local city fallback.
 */
export async function searchPlaces(query, { signal } = {}) {
  const q = String(query || '').trim()
  if (q.length < 2) return []

  try {
    const url = `${NOMINATIM_BASE}/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=6&accept-language=en&q=${encodeURIComponent(q)}`
    const res = await fetch(url, { signal, headers: { Accept: 'application/json' } })
    if (res.ok) {
      const data = await res.json()
      const parsed = dedupePlaces((Array.isArray(data) ? data : []).map(fromNominatim))
      if (parsed.length > 0) return parsed
    }
  } catch (err) {
    if (err?.name === 'AbortError') throw err
  }

  try {
    const url = `${PHOTON_BASE}/?q=${encodeURIComponent(q)}&limit=8&lat=13.0827&lon=80.2707&lang=en`
    const res = await fetch(url, { signal, headers: { Accept: 'application/json' } })
    if (res.ok) {
      const data = await res.json()
      const features = Array.isArray(data?.features) ? data.features : []
      const indiaFirst = [
        ...features.filter((f) => String(f?.properties?.countrycode || '').toUpperCase() === 'IN'),
        ...features.filter((f) => String(f?.properties?.countrycode || '').toUpperCase() !== 'IN'),
      ]
      const parsed = dedupePlaces(indiaFirst.map(fromPhoton)).slice(0, 6)
      if (parsed.length > 0) return parsed
    }
  } catch (err) {
    if (err?.name === 'AbortError') throw err
  }

  return localFallback(q)
}

/** Reverse geocode device coordinates into a concise readable location label. */
export async function reverseGeocode(lat, lng, { signal } = {}) {
  try {
    const url = `${NOMINATIM_BASE}/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&addressdetails=1&accept-language=en`
    const res = await fetch(url, { signal, headers: { Accept: 'application/json' } })
    if (res.ok) {
      const data = await res.json()
      const addr = data?.address || {}
      const primary =
        addr.suburb ||
        addr.neighbourhood ||
        addr.city_district ||
        addr.city ||
        addr.town ||
        addr.village ||
        addr.county ||
        data?.name
      const area = addr.city || addr.town || addr.state
      if (primary) {
        const label = area && area.toLowerCase() !== primary.toLowerCase() ? `${primary}, ${area}` : primary
        return { name: primary, label, lat, lng }
      }
    }
  } catch (err) {
    if (err?.name === 'AbortError') throw err
  }
  return { name: 'Current location', label: 'Current location', lat, lng }
}

/**
 * Resolve current device GPS coordinates with automatic fallback from
 * high-accuracy GPS to network/Wi-Fi positioning on timeout/unavailable.
 */
export function getDeviceLocation() {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.reject(new Error('This browser cannot share your current location.'))
  }

  const readOnce = (options) =>
    new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            heading: Number.isFinite(pos.coords.heading) ? pos.coords.heading : null,
            speed: Number.isFinite(pos.coords.speed) ? pos.coords.speed : null,
            accuracy: pos.coords.accuracy ?? null,
            timestamp: pos.timestamp || Date.now(),
          }),
        reject,
        options
      )
    })

  return readOnce({ enableHighAccuracy: true, timeout: 7000, maximumAge: 15000 }).catch((err) => {
    if (err?.code === 1) {
      throw new Error('Location permission was denied. Allow location access or type a city.')
    }
    return readOnce({ enableHighAccuracy: false, timeout: 9000, maximumAge: 60000 }).catch(() => {
      throw new Error('Could not detect your current location. Check GPS or type a city.')
    })
  })
}
