'use client'

import { useEffect, useRef, useState, useMemo } from 'react'
import { Navigation, MapPin, Loader2, Search, Check } from 'lucide-react'

// Instant local presets for popular localities (zero-latency matching)
const POPULAR_AREAS = [
  { name: 'Kundrathur', lat: 12.9958, lng: 80.0973, address: 'Kundrathur Main Rd, Chennai, Tamil Nadu 600069' },
  { name: 'Porur', lat: 13.0382, lng: 80.1565, address: 'Porur, Chennai, Tamil Nadu 600116' },
  { name: 'Guindy', lat: 13.0067, lng: 80.2025, address: 'Guindy, Chennai, Tamil Nadu 600032' },
  { name: 'Anna Nagar', lat: 13.0850, lng: 80.2101, address: 'Anna Nagar, Chennai, Tamil Nadu 600040' },
  { name: 'T. Nagar', lat: 13.0418, lng: 80.2341, address: 'T. Nagar, Chennai, Tamil Nadu 600017' },
  { name: 'Velachery', lat: 12.9815, lng: 80.2180, address: 'Velachery, Chennai, Tamil Nadu 600042' },
  { name: 'Tambaram', lat: 12.9249, lng: 80.1000, address: 'Tambaram, Chennai, Tamil Nadu 600045' },
  { name: 'Adyar', lat: 13.0012, lng: 80.2565, address: 'Adyar, Chennai, Tamil Nadu 600020' },
  { name: 'OMR Sholinganallur', lat: 12.9010, lng: 80.2279, address: 'Sholinganallur, OMR, Chennai, Tamil Nadu 600119' },
  { name: 'Poonamallee', lat: 13.0489, lng: 80.1098, address: 'Poonamallee, Chennai, Tamil Nadu 600056' },
  { name: 'Koyambedu', lat: 13.0694, lng: 80.1948, address: 'Koyambedu, Chennai, Tamil Nadu 600107' },
  { name: 'Chromepet', lat: 12.9516, lng: 80.1462, address: 'Chromepet, Chennai, Tamil Nadu 600044' },
]

export default function LocationPickerMap({
  initialLat = 12.9958,
  initialLng = 80.0973,
  onLocationChange,
}) {
  const containerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const markerRef = useRef(null)

  const [coords, setCoords] = useState({ lat: initialLat, lng: initialLng })
  const [detectingGps, setDetectingGps] = useState(false)
  const [geocoding, setGeocoding] = useState(false)
  const [detectedAddress, setDetectedAddress] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [searchFeedback, setSearchFeedback] = useState('')

  // Reverse geocoding helper via OpenStreetMap Nominatim with fast timeout
  const reverseGeocode = async (lat, lng) => {
    if (onLocationChange) {
      onLocationChange({ lat, lng })
    }

    try {
      setGeocoding(true)
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 4000)

      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
        {
          headers: { 'Accept-Language': 'en' },
          signal: controller.signal,
        }
      )
      clearTimeout(timeoutId)

      if (res.ok) {
        const data = await res.json()
        const display = data.display_name || ''
        setDetectedAddress(display)
        if (onLocationChange) {
          onLocationChange({ lat, lng, address: display })
        }
        return display
      }
    } catch (err) {
      // Graceful timeout or network offline
      console.warn('Reverse geocoding notice:', err.name === 'AbortError' ? 'timed out' : err.message)
    } finally {
      setGeocoding(false)
    }
  }

  // Update pin when coords change
  const updateMapPosition = (lat, lng, zoom = 15, addressOverride = null) => {
    setCoords({ lat, lng })
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([lat, lng], zoom, { duration: 0.8 })
    }
    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng])
    }
    if (addressOverride) {
      setDetectedAddress(addressOverride)
      if (onLocationChange) {
        onLocationChange({ lat, lng, address: addressOverride })
      }
    } else {
      reverseGeocode(lat, lng)
    }
  }

  // Initialize Leaflet map
  useEffect(() => {
    if (!containerRef.current) return
    let isMounted = true

    const getLeaflet = () => {
      if (typeof window === 'undefined') return Promise.resolve(null)
      if (window.L) return Promise.resolve(window.L)
      return new Promise((resolve) => {
        let script = document.querySelector('script[src*="leaflet.js"]')
        if (script) {
          script.addEventListener('load', () => resolve(window.L))
          if (window.L) resolve(window.L)
          return
        }
        script = document.createElement('script')
        script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
        script.crossOrigin = ''
        script.onload = () => resolve(window.L)
        document.head.appendChild(script)
      })
    }

    getLeaflet().then((L) => {
      if (!L || !isMounted || !containerRef.current) return

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }

      const map = L.map(containerRef.current, {
        center: [coords.lat, coords.lng],
        zoom: 14,
        zoomControl: true,
        attributionControl: false,
      })
      mapInstanceRef.current = map

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map)

      // Custom draggable pin
      const pinIcon = L.divIcon({
        className: 'cb-picker-marker',
        html: `
          <div style="
            position: relative;
            background-color: #351c15;
            color: #ffb500;
            border: 2px solid #ffb500;
            padding: 4px 8px;
            border-radius: 8px;
            font-weight: 800;
            font-size: 11px;
            display: flex;
            align-items: center;
            gap: 4px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.35);
            white-space: nowrap;
            transform: translate(-50%, -100%);
            cursor: grab;
          ">
            <span>⚡ Charger Pin</span>
            <div style="
              position: absolute;
              bottom: -6px;
              left: 50%;
              transform: translateX(-50%);
              width: 0;
              height: 0;
              border-left: 6px solid transparent;
              border-right: 6px solid transparent;
              border-top: 6px solid #351c15;
            "></div>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      })

      const marker = L.marker([coords.lat, coords.lng], {
        icon: pinIcon,
        draggable: true,
      }).addTo(map)

      markerRef.current = marker

      // Drag event
      marker.on('dragend', (e) => {
        const { lat, lng } = e.target.getLatLng()
        const roundedLat = parseFloat(lat.toFixed(6))
        const roundedLng = parseFloat(lng.toFixed(6))
        setCoords({ lat: roundedLat, lng: roundedLng })
        reverseGeocode(roundedLat, roundedLng)
      })

      // Click on map to place pin
      map.on('click', (e) => {
        const { lat, lng } = e.latlng
        const roundedLat = parseFloat(lat.toFixed(6))
        const roundedLng = parseFloat(lng.toFixed(6))
        marker.setLatLng([roundedLat, roundedLng])
        setCoords({ lat: roundedLat, lng: roundedLng })
        reverseGeocode(roundedLat, roundedLng)
      })

      // Force recalculate bounds on modal open
      setTimeout(() => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.invalidateSize()
        }
      }, 300)
    })

    return () => {
      isMounted = false
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [])

  // 1-Click Live GPS Detection
  const handleUseLiveLocation = (e) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }

    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.')
      return
    }

    setDetectingGps(true)
    setSearchFeedback('')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setDetectingGps(false)
        const lat = parseFloat(position.coords.latitude.toFixed(6))
        const lng = parseFloat(position.coords.longitude.toFixed(6))
        setSearchFeedback('✓ GPS location detected')
        updateMapPosition(lat, lng, 16)
      },
      (error) => {
        setDetectingGps(false)
        console.warn('Geolocation error:', error)
        setSearchFeedback('Could not get GPS. Click on the map or select an area below.')
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    )
  }

  // Search by Area / Neighborhood Name (Without wrapping in a <form>!)
  const handleSearchArea = async () => {
    const rawQuery = searchQuery.trim()
    if (!rawQuery) return

    setSearching(true)
    setSearchFeedback('')

    // 1. Instant check against popular local presets
    const lower = rawQuery.toLowerCase()
    const matchedPreset = POPULAR_AREAS.find((item) =>
      item.name.toLowerCase().includes(lower) || lower.includes(item.name.toLowerCase())
    )

    if (matchedPreset) {
      setSearching(false)
      setSearchFeedback(`✓ Found ${matchedPreset.name}`)
      updateMapPosition(matchedPreset.lat, matchedPreset.lng, 15, matchedPreset.address)
      return
    }

    // 2. Fallback to OpenStreetMap Nominatim with 4.5s timeout
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 4500)

      // Query formatted cleanly
      const queryStr = rawQuery.toLowerCase().includes('tamil nadu') || rawQuery.toLowerCase().includes('chennai')
        ? rawQuery
        : `${rawQuery}, Tamil Nadu, India`

      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(queryStr)}&limit=3`,
        {
          headers: { 'Accept-Language': 'en' },
          signal: controller.signal,
        }
      )
      clearTimeout(timeoutId)

      if (res.ok) {
        const results = await res.json()
        if (results && results.length > 0) {
          const first = results[0]
          const lat = parseFloat(parseFloat(first.lat).toFixed(6))
          const lng = parseFloat(parseFloat(first.lon).toFixed(6))
          const addr = first.display_name || rawQuery
          setSearchFeedback(`✓ Located: ${first.name || rawQuery}`)
          updateMapPosition(lat, lng, 15, addr)
        } else {
          setSearchFeedback(`No match for "${rawQuery}". Try selecting an area chip or click the map.`)
        }
      } else {
        setSearchFeedback('Search service busy. Please click directly on the map.')
      }
    } catch (err) {
      setSearchFeedback(err.name === 'AbortError' ? 'Search timed out. Please click on the map.' : 'Search error.')
    } finally {
      setSearching(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {/* Top Controls Bar: Live GPS & Search (NO <form> to prevent nested form submissions) */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
        <button
          type="button"
          onClick={handleUseLiveLocation}
          disabled={detectingGps}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            background: '#ffb500',
            color: '#351c15',
            border: 'none',
            padding: '7px 12px',
            borderRadius: '8px',
            fontWeight: '800',
            fontSize: '12px',
            cursor: detectingGps ? 'not-allowed' : 'pointer',
            boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
            whiteSpace: 'nowrap',
          }}
        >
          {detectingGps ? (
            <>
              <Loader2 size={13} className="cb-spin" />
              <span>Detecting GPS…</span>
            </>
          ) : (
            <>
              <Navigation size={13} />
              <span>Use Current GPS</span>
            </>
          )}
        </button>

        {/* Quick Area Search Input & Find Button (pure div, NOT a <form>) */}
        <div style={{ display: 'flex', flex: 1, minWidth: '220px', gap: '4px' }}>
          <input
            type="text"
            placeholder="Search area (e.g. Kundrathur, Porur)…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                e.stopPropagation()
                handleSearchArea()
              }
            }}
            style={{
              flex: 1,
              padding: '7px 10px',
              borderRadius: '6px',
              border: '1.2px solid #ded9d3',
              fontSize: '12px',
              outline: 'none',
              background: '#fff',
            }}
          />
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              handleSearchArea()
            }}
            disabled={searching}
            style={{
              background: '#351c15',
              color: '#fff',
              border: 'none',
              padding: '7px 12px',
              borderRadius: '6px',
              fontWeight: '700',
              fontSize: '11px',
              cursor: searching ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              whiteSpace: 'nowrap',
            }}
          >
            {searching ? <Loader2 size={12} className="cb-spin" /> : <Search size={12} />}
            <span>Find</span>
          </button>
        </div>
      </div>

      {/* Quick Clickable Area Chips for 1-Click Instant Center */}
      <div style={{ display: 'flex', gap: '5px', overflowX: 'auto', paddingBottom: '3px' }}>
        <span style={{ fontSize: '10.5px', color: '#8c827a', alignSelf: 'center', whiteSpace: 'nowrap' }}>
          Popular:
        </span>
        {POPULAR_AREAS.slice(0, 6).map((area) => (
          <button
            key={area.name}
            type="button"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              setSearchQuery(area.name)
              setSearchFeedback(`✓ Selected ${area.name}`)
              updateMapPosition(area.lat, area.lng, 15, area.address)
            }}
            style={{
              background: coords.lat === area.lat ? '#351c15' : '#f0ebe4',
              color: coords.lat === area.lat ? '#ffb500' : '#453c36',
              border: '1px solid #dfd7cf',
              padding: '2px 8px',
              borderRadius: '12px',
              fontSize: '10.5px',
              fontWeight: '600',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 0.15s ease',
            }}
          >
            {area.name}
          </button>
        ))}
      </div>

      {/* Search status feedback message */}
      {searchFeedback && (
        <div style={{ fontSize: '11px', color: searchFeedback.startsWith('✓') ? '#047857' : '#b45309', fontWeight: '500' }}>
          {searchFeedback}
        </div>
      )}

      {/* Leaflet Map Canvas */}
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: '240px',
          borderRadius: '10px',
          border: '1.5px solid #ded9d3',
          overflow: 'hidden',
          background: '#e8e4dc',
          position: 'relative',
        }}
      />

      {/* Selected Coordinates Status Pill */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#faf7f2',
          border: '1px solid #e8e1d9',
          padding: '6px 10px',
          borderRadius: '8px',
          fontSize: '11.5px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#574d46' }}>
          <MapPin size={13} color="#0d9488" />
          <span>
            <strong>Lat:</strong> {coords.lat.toFixed(5)} · <strong>Lng:</strong> {coords.lng.toFixed(5)}
          </span>
        </div>
        {geocoding && (
          <span style={{ color: '#0d9488', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Loader2 size={11} className="cb-spin" />
            <span>Resolving address…</span>
          </span>
        )}
      </div>

      <small style={{ color: '#8c827a', fontSize: '11px' }}>
        💡 <em>Click anywhere on the map or drag the pin to set your exact charger installation spot.</em>
      </small>
    </div>
  )
}

'use client'

import { useEffect, useRef } from 'react'

export default function LocationPickerMap({ lat, lng, onChangeLocation }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markerRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current) return
    let isMounted = true

    const getLeaflet = () => {
      if (typeof window === 'undefined') return Promise.resolve(null)
      if (window.L) return Promise.resolve(window.L)
      return new Promise((resolve) => {
        let script = document.querySelector('script[src*="leaflet.js"]')
        if (script) {
          script.addEventListener('load', () => resolve(window.L))
          if (window.L) resolve(window.L)
          return
        }
        script = document.createElement('script')
        script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
        script.crossOrigin = ''
        script.onload = () => resolve(window.L)
        document.head.appendChild(script)
      })
    }

    getLeaflet().then((L) => {
      if (!L || !isMounted || !containerRef.current) return

      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }

      const map = L.map(containerRef.current, {
        center: [lat, lng],
        zoom: 15,
        zoomControl: true,
        attributionControl: false,
      })
      mapRef.current = map

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap',
      }).addTo(map)

      // Custom Pin Icon for exact matching
      const pinIcon = L.divIcon({
        className: 'picker-pin-marker',
        html: `
          <div style="
            position: relative;
            background: #ffb500;
            color: #351c15;
            padding: 5px 9px;
            border-radius: 6px;
            font-weight: 800;
            font-size: 11px;
            box-shadow: 0 4px 14px rgba(0,0,0,0.35);
            border: 2px solid #ffffff;
            cursor: grab;
            display: flex;
            align-items: center;
            gap: 4px;
            white-space: nowrap;
          ">
            <span>⚡ Exact Pin</span>
            <div style="
              position: absolute;
              bottom: -6px;
              left: 50%;
              transform: translateX(-50%);
              width: 0;
              height: 0;
              border-left: 6px solid transparent;
              border-right: 6px solid transparent;
              border-top: 6px solid #ffb500;
            "></div>
          </div>
        `,
        iconSize: [94, 28],
        iconAnchor: [47, 34],
      })

      const marker = L.marker([lat, lng], {
        icon: pinIcon,
        draggable: true,
      }).addTo(map)
      markerRef.current = marker

      // Drag marker to exact match spot
      marker.on('dragend', () => {
        const pos = marker.getLatLng()
        if (onChangeLocation) {
          onChangeLocation(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)))
        }
      })

      // Click anywhere on map to instantly place pin
      map.on('click', (e) => {
        const { lat: clickLat, lng: clickLng } = e.latlng
        marker.setLatLng([clickLat, clickLng])
        if (onChangeLocation) {
          onChangeLocation(Number(clickLat.toFixed(6)), Number(clickLng.toFixed(6)))
        }
      })

      // Ensure proper sizing in modal
      setTimeout(() => {
        map.invalidateSize()
      }, 150)
    })

    return () => {
      isMounted = false
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [])

  // Sync when lat/lng is updated from neighborhood selector or GPS
  useEffect(() => {
    if (mapRef.current && markerRef.current) {
      const cur = markerRef.current.getLatLng()
      if (Math.abs(cur.lat - lat) > 0.0001 || Math.abs(cur.lng - lng) > 0.0001) {
        markerRef.current.setLatLng([lat, lng])
        mapRef.current.setView([lat, lng], mapRef.current.getZoom(), { animate: true })
      }
    }
  }, [lat, lng])

  return (
    <div style={{ position: 'relative', width: '100%', height: '220px', borderRadius: '10px', overflow: 'hidden', border: '1.5px solid #ded8d2' }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
    </div>
  )
}

