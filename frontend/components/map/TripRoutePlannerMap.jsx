'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import {
  MapPin,
  Navigation,
  Compass,
  Zap,
  ArrowUpDown,
  Locate,
  Loader2,
  CheckCircle2,
  RotateCcw,
  Info,
  Sparkles,
} from 'lucide-react'

// Popular South Indian EV hubs with exact geographical coordinates for instant zero-latency matching
const POPULAR_HUBS = [
  { name: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { name: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { name: 'Madurai', lat: 9.9252, lng: 78.1198 },
  { name: 'Coimbatore', lat: 11.0168, lng: 76.9558 },
  { name: 'Trichy', lat: 10.7905, lng: 78.7047 },
  { name: 'Salem', lat: 11.6643, lng: 78.1460 },
  { name: 'Pondicherry', lat: 11.9416, lng: 79.8083 },
  { name: 'Vellore', lat: 12.9165, lng: 79.1325 },
  { name: 'Hosur', lat: 12.7409, lng: 77.8253 },
  { name: 'Krishnagiri', lat: 12.5186, lng: 78.2137 },
  { name: 'Villupuram', lat: 11.9401, lng: 79.4861 },
  { name: 'Tindivanam', lat: 12.2330, lng: 79.6508 },
  { name: 'Erode', lat: 11.3410, lng: 77.7172 },
  { name: 'Kochi', lat: 9.9312, lng: 76.2673 },
  { name: 'Hyderabad', lat: 17.3850, lng: 78.4867 },
  { name: 'Kanyakumari', lat: 8.0883, lng: 77.5385 },
]

function findClosestHub(lat, lng, maxDistanceKm = 30) {
  for (const hub of POPULAR_HUBS) {
    const dLat = (hub.lat - lat) * 111
    const dLng = (hub.lng - lng) * 111 * Math.cos((lat * Math.PI) / 180)
    const dist = Math.sqrt(dLat * dLat + dLng * dLng)
    if (dist <= maxDistanceKm) {
      return hub.name
    }
  }
  return null
}

export default function TripRoutePlannerMap({
  originCoords,
  destinationCoords,
  waypoints = [],
  onOriginSelect,
  onDestinationSelect,
  onSwapRoute,
  onReserveWaypoint,
  height = '430px',
}) {
  const containerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const originMarkerRef = useRef(null)
  const destMarkerRef = useRef(null)
  const waypointMarkersRef = useRef([])
  const polylineRef = useRef(null)
  const isDraggingRef = useRef(false)

  // Current interactive pin mode: 'origin' | 'destination'
  const [activePinMode, setActivePinMode] = useState('origin')
  const [isGeocoding, setIsGeocoding] = useState(false)
  const [mapLoaded, setMapLoaded] = useState(false)
  const [gpsDetecting, setGpsDetecting] = useState(false)

  // Stable references for map event callbacks to prevent map re-initialization
  const activePinModeRef = useRef(activePinMode)
  useEffect(() => {
    activePinModeRef.current = activePinMode
  }, [activePinMode])

  const onOriginSelectRef = useRef(onOriginSelect)
  useEffect(() => {
    onOriginSelectRef.current = onOriginSelect
  }, [onOriginSelect])

  const onDestinationSelectRef = useRef(onDestinationSelect)
  useEffect(() => {
    onDestinationSelectRef.current = onDestinationSelect
  }, [onDestinationSelect])

  // Reverse geocoding helper with fast local cache fallback
  const resolveLocationName = useCallback(async (lat, lng) => {
    const closest = findClosestHub(lat, lng, 20)
    if (closest) return closest

    try {
      setIsGeocoding(true)
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 2000)

      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14`,
        { headers: { 'Accept-Language': 'en' }, signal: controller.signal }
      )
      clearTimeout(timer)

      if (res.ok) {
        const data = await res.json()
        const addr = data.address || {}
        return (
          addr.city ||
          addr.town ||
          addr.village ||
          addr.suburb ||
          addr.county ||
          data.display_name?.split(',')[0] ||
          `Point (${lat.toFixed(2)}, ${lng.toFixed(2)})`
        )
      }
    } catch {
      // Offline fallback
    } finally {
      setIsGeocoding(false)
    }

    return `Point (${lat.toFixed(2)}, ${lng.toFixed(2)})`
  }, [])

  // Handle map click event directly with immediate synchronous mode switch
  const handleMapClickInternal = useCallback(
    async (lat, lng) => {
      // 1. Immediately determine local hub or fallback name synchronously (0ms latency)
      const quickName = findClosestHub(lat, lng, 25) || `Point (${lat.toFixed(2)}, ${lng.toFixed(2)})`
      const isOrigin = activePinModeRef.current === 'origin'

      if (isOrigin) {
        // Immediately switch mode to destination so next click places destination
        activePinModeRef.current = 'destination'
        setActivePinMode('destination')

        if (onOriginSelectRef.current) {
          onOriginSelectRef.current({ lat, lng, name: quickName })
        }
      } else {
        if (onDestinationSelectRef.current) {
          onDestinationSelectRef.current({ lat, lng, name: quickName })
        }
      }

      // 2. In background, resolve detailed Nominatim name and update if different
      try {
        const detailedName = await resolveLocationName(lat, lng)
        if (detailedName && detailedName !== quickName) {
          if (isOrigin) {
            if (onOriginSelectRef.current) {
              onOriginSelectRef.current({ lat, lng, name: detailedName })
            }
          } else {
            if (onDestinationSelectRef.current) {
              onDestinationSelectRef.current({ lat, lng, name: detailedName })
            }
          }
        }
      } catch {
        // Keep quickName
      }
    },
    [resolveLocationName]
  )

  const handleMapClickInternalRef = useRef(handleMapClickInternal)
  useEffect(() => {
    handleMapClickInternalRef.current = handleMapClickInternal
  }, [handleMapClickInternal])

  // ── 1. INITIALIZE LEAFLET MAP ONCE ON MOUNT (STABLE LIFECYCLE) ──────
  useEffect(() => {
    if (!containerRef.current) return
    let isMounted = true

    // Load Leaflet CSS
    if (!document.querySelector('link[href*="leaflet.css"]')) {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
      link.crossOrigin = ''
      document.head.appendChild(link)
    }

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
        return // Already initialized
      }

      const initialCenter = originCoords
        ? [originCoords.lat, originCoords.lng]
        : [12.9716, 79.1594] // Center of Tamil Nadu / Karnataka EV highway corridor

      const map = L.map(containerRef.current, {
        center: initialCenter,
        zoom: 7,
        zoomControl: true,
        attributionControl: false,
      })

      mapInstanceRef.current = map

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map)

      // Map click handler (uses stable ref to prevent map destruction)
      map.on('click', (e) => {
        const lat = parseFloat(e.latlng.lat.toFixed(5))
        const lng = parseFloat(e.latlng.lng.toFixed(5))
        if (handleMapClickInternalRef.current) {
          handleMapClickInternalRef.current(lat, lng)
        }
      })

      setMapLoaded(true)

      // Invalidate map size after initial DOM paint
      setTimeout(() => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.invalidateSize()
        }
      }, 350)
    })

    return () => {
      isMounted = false
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, []) // Empty dependency array: Map initializes ONCE and stays active

  // ── 2. UPDATE MARKERS & ROUTE POLYLINE REACTIVELY ───────────────────
  useEffect(() => {
    const L = window.L
    const map = mapInstanceRef.current
    if (!L || !map || !mapLoaded) return

    // Clear previous waypoint markers & polyline
    waypointMarkersRef.current.forEach((m) => m.remove())
    waypointMarkersRef.current = []

    if (polylineRef.current) {
      polylineRef.current.remove()
      polylineRef.current = null
    }

    const routePoints = []

    // ── A. Render / Update Origin Pin (🟢 Emerald) ──────────────────
    if (originCoords && originCoords.lat && originCoords.lng) {
      const originIcon = L.divIcon({
        className: 'cb-origin-pin',
        html: `
          <div style="
            background: #2E7D4F;
            color: #FFFFFF;
            border: 2px solid #FFFFFF;
            border-radius: 20px;
            padding: 5px 12px;
            font-size: 11px;
            font-weight: 800;
            display: flex;
            align-items: center;
            gap: 5px;
            box-shadow: 0 4px 14px rgba(46,125,79,0.45);
            white-space: nowrap;
            transform: translate(-50%, -100%);
            cursor: grab;
          ">
            <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#A7F3D0;"></span>
            <span>📍 Source: ${originCoords.name || 'Start'}</span>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      })

      if (originMarkerRef.current) {
        originMarkerRef.current.setLatLng([originCoords.lat, originCoords.lng])
        originMarkerRef.current.setIcon(originIcon)
      } else {
        const marker = L.marker([originCoords.lat, originCoords.lng], {
          icon: originIcon,
          draggable: true,
        }).addTo(map)

        marker.on('dragstart', () => {
          isDraggingRef.current = true
        })

        marker.on('dragend', async (e) => {
          isDraggingRef.current = false
          const { lat, lng } = e.target.getLatLng()
          const name = await resolveLocationName(lat, lng)
          if (onOriginSelectRef.current) {
            onOriginSelectRef.current({ lat, lng, name })
          }
        })

        originMarkerRef.current = marker
      }

      routePoints.push([originCoords.lat, originCoords.lng])
    }

    // ── B. Render Intermediate Highway Waypoints (⚡ Plazas) ──────────
    if (waypoints && waypoints.length > 0) {
      waypoints.forEach((wp, idx) => {
        // Skip first & last as they are origin & dest
        if (idx === 0 || idx === waypoints.length - 1) return
        if (!wp.latitude || !wp.longitude) return

        const isChargingStop = Boolean(wp.isChargingStop)
        const wpIcon = L.divIcon({
          className: 'cb-waypoint-pin',
          html: `
            <div style="
              background: ${isChargingStop ? '#2E7D4F' : '#FFFFFF'};
              color: ${isChargingStop ? '#FFFFFF' : '#1E1915'};
              border: 2px solid ${isChargingStop ? '#FFFFFF' : '#2E7D4F'};
              border-radius: 50%;
              width: ${isChargingStop ? '28px' : '22px'};
              height: ${isChargingStop ? '28px' : '22px'};
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: ${isChargingStop ? '12px' : '10px'};
              font-weight: 800;
              box-shadow: 0 4px 12px rgba(0,0,0,0.25);
              transform: translate(-50%, -50%);
              cursor: pointer;
              transition: transform 0.15s ease;
            ">
              ${isChargingStop ? '⚡' : idx}
            </div>
          `,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        })

        const wpMarker = L.marker([wp.latitude, wp.longitude], { icon: wpIcon }).addTo(map)

        // Interactive Popup on waypoint click
        const popupContent = `
          <div style="font-family: inherit; font-size: 12px; min-width: 190px; padding: 4px 2px;">
            <div style="font-weight: 800; color: #1E1915; font-size: 13px; margin-bottom: 2px;">${wp.name}</div>
            <div style="color: #6F665D; margin-bottom: 6px;">
              ${wp.distanceKmFromStart} km · Arrival SoC: <strong style="color: ${wp.arrivalSocPercent < 20 ? '#DC2626' : '#2E7D4F'}">${wp.arrivalSocPercent}%</strong>
            </div>
            ${
              isChargingStop
                ? `<div style="background: #EAF7EE; color: #2E7D4F; padding: 6px 8px; border-radius: 6px; font-weight: 700; font-size: 11px; margin-bottom: 8px; border: 1px solid #B8E4C6;">
                    ⚡ Fast Charge Stop (+${wp.recommendedChargeMinutes} mins)
                    <div style="font-weight: 500; font-size: 10px; color: #355E3B; margin-top: 2px;">
                      ${wp.powerOutputKw || 50} kW · ₹${wp.pricePerKwh || 18.5}/kWh
                    </div>
                   </div>`
                : ''
            }
            <div style="font-size: 10px; color: #8C827A;">${wp.amenities || 'Highway Rest Facility'}</div>
          </div>
        `
        wpMarker.bindPopup(popupContent)
        waypointMarkersRef.current.push(wpMarker)
        routePoints.push([wp.latitude, wp.longitude])
      })
    }

    // ── C. Render / Update Destination Pin (🏁 Amber) ────────────────
    if (destinationCoords && destinationCoords.lat && destinationCoords.lng) {
      const destIcon = L.divIcon({
        className: 'cb-dest-pin',
        html: `
          <div style="
            background: #B45309;
            color: #FFFFFF;
            border: 2px solid #FFFFFF;
            border-radius: 20px;
            padding: 5px 12px;
            font-size: 11px;
            font-weight: 800;
            display: flex;
            align-items: center;
            gap: 5px;
            box-shadow: 0 4px 14px rgba(180,83,9,0.45);
            white-space: nowrap;
            transform: translate(-50%, -100%);
            cursor: grab;
          ">
            <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#FDE68A;"></span>
            <span>🏁 Destination: ${destinationCoords.name || 'End'}</span>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      })

      if (destMarkerRef.current) {
        destMarkerRef.current.setLatLng([destinationCoords.lat, destinationCoords.lng])
        destMarkerRef.current.setIcon(destIcon)
      } else {
        const marker = L.marker([destinationCoords.lat, destinationCoords.lng], {
          icon: destIcon,
          draggable: true,
        }).addTo(map)

        marker.on('dragstart', () => {
          isDraggingRef.current = true
        })

        marker.on('dragend', async (e) => {
          isDraggingRef.current = false
          const { lat, lng } = e.target.getLatLng()
          const name = await resolveLocationName(lat, lng)
          if (onDestinationSelectRef.current) {
            onDestinationSelectRef.current({ lat, lng, name })
          }
        })

        destMarkerRef.current = marker
      }

      routePoints.push([destinationCoords.lat, destinationCoords.lng])
    }

    // ── D. Draw Polyline Route connecting points ─────────────────────
    if (routePoints.length >= 2) {
      const polyline = L.polyline(routePoints, {
        color: '#2E7D4F',
        weight: 5,
        opacity: 0.9,
        dashArray: '8, 6',
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(map)

      polylineRef.current = polyline

      // Auto fit bounds to enclose all route points when not actively dragging
      if (!isDraggingRef.current) {
        try {
          map.fitBounds(polyline.getBounds(), { padding: [50, 50], maxZoom: 13 })
        } catch {
          // Fallback
        }
      }
    }
  }, [originCoords, destinationCoords, waypoints, mapLoaded, resolveLocationName])

  // ── GPS Geolocation: 1-Click Detect Current Location ────────────────
  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.')
      return
    }

    setGpsDetecting(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setGpsDetecting(false)
        const lat = parseFloat(pos.coords.latitude.toFixed(5))
        const lng = parseFloat(pos.coords.longitude.toFixed(5))
        const name = await resolveLocationName(lat, lng)

        if (onOriginSelectRef.current) {
          onOriginSelectRef.current({ lat, lng, name: `${name} (My Location)` })
        }
        activePinModeRef.current = 'destination'
        setActivePinMode('destination')

        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([lat, lng], 13)
        }
      },
      () => {
        setGpsDetecting(false)
        alert('Could not detect GPS location. Please click directly on the map.')
      },
      { timeout: 7000 }
    )
  }

  // Quick City Click Handler (assigns to active pin mode)
  const handleQuickHubSelect = (hub) => {
    if (activePinMode === 'origin') {
      activePinModeRef.current = 'destination'
      setActivePinMode('destination')
      if (onOriginSelectRef.current) {
        onOriginSelectRef.current({ lat: hub.lat, lng: hub.lng, name: hub.name })
      }
    } else {
      if (onDestinationSelectRef.current) {
        onDestinationSelectRef.current({ lat: hub.lat, lng: hub.lng, name: hub.name })
      }
    }

    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([hub.lat, hub.lng], 10, { duration: 0.8 })
    }
  }

  // Reset pins to pick fresh
  const handleResetPins = () => {
    activePinModeRef.current = 'origin'
    setActivePinMode('origin')
    if (onOriginSelectRef.current) {
      onOriginSelectRef.current({ lat: 13.0827, lng: 80.2707, name: 'Chennai' })
    }
    if (onDestinationSelectRef.current) {
      onDestinationSelectRef.current({ lat: 12.9716, lng: 77.5946, name: 'Bengaluru' })
    }
  }

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: '16px',
        overflow: 'hidden',
        border: '1px solid #E4DED5',
        boxShadow: '0 6px 20px rgba(0,0,0,0.05)',
        background: '#FAF8F5',
      }}
    >
      {/* ── 1. INTERACTIVE CONTROLS BAR (ABOVE MAP) ───────────────────── */}
      <div
        style={{
          padding: '12px 18px',
          background: '#FFFFFF',
          borderBottom: '1px solid #E4DED5',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Compass size={18} style={{ color: '#2E7D4F' }} />
          <span style={{ fontSize: '14px', fontWeight: 800, color: '#1E1915' }}>
            Interactive Map Navigator
          </span>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              color: '#2E7D4F',
              background: '#EAF7EE',
              padding: '3px 8px',
              borderRadius: '6px',
              border: '1px solid #B8E4C6',
            }}
          >
            Click Anywhere to Place Pins
          </span>
        </div>

        {/* Pin Mode Selection Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          {/* Mode 1: Set Origin */}
          <button
            type="button"
            onClick={() => {
              activePinModeRef.current = 'origin'
              setActivePinMode('origin')
            }}
            style={{
              padding: '6px 14px',
              borderRadius: '8px',
              border: activePinMode === 'origin' ? '2px solid #2E7D4F' : '1px solid #E4DED5',
              background: activePinMode === 'origin' ? '#EAF7EE' : '#FFFFFF',
              color: activePinMode === 'origin' ? '#2E7D4F' : '#6F665D',
              fontSize: '12px',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: activePinMode === 'origin' ? '0 2px 8px rgba(46,125,79,0.2)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: activePinMode === 'origin' ? '#2E7D4F' : '#8C827A',
              }}
            />
            <span>📍 Set Source (Click Map)</span>
          </button>

          {/* Mode 2: Set Destination */}
          <button
            type="button"
            onClick={() => {
              activePinModeRef.current = 'destination'
              setActivePinMode('destination')
            }}
            style={{
              padding: '6px 14px',
              borderRadius: '8px',
              border: activePinMode === 'destination' ? '2px solid #B45309' : '1px solid #E4DED5',
              background: activePinMode === 'destination' ? '#FEF3C7' : '#FFFFFF',
              color: activePinMode === 'destination' ? '#B45309' : '#6F665D',
              fontSize: '12px',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: activePinMode === 'destination' ? '0 2px 8px rgba(180,83,9,0.2)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: activePinMode === 'destination' ? '#B45309' : '#8C827A',
              }}
            />
            <span>🏁 Set Destination (Click Map)</span>
          </button>

          {/* Swap Route */}
          {onSwapRoute && (
            <button
              type="button"
              onClick={onSwapRoute}
              title="Swap Origin and Destination"
              style={{
                padding: '6px 10px',
                borderRadius: '8px',
                border: '1px solid #E4DED5',
                background: '#FFFFFF',
                color: '#1E1915',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <ArrowUpDown size={13} />
              <span>Swap</span>
            </button>
          )}

          {/* GPS Current Location */}
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={gpsDetecting}
            title="Use current GPS location as Origin"
            style={{
              padding: '6px 10px',
              borderRadius: '8px',
              border: '1px solid #E4DED5',
              background: '#FFFFFF',
              color: '#1E1915',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            {gpsDetecting ? <Loader2 size={13} className="animate-spin text-green" /> : <Locate size={13} />}
            <span>GPS Location</span>
          </button>

          {/* Reset Pins */}
          <button
            type="button"
            onClick={handleResetPins}
            title="Reset route pins to default"
            style={{
              padding: '6px 10px',
              borderRadius: '8px',
              border: '1px solid #E4DED5',
              background: '#FFFFFF',
              color: '#6F665D',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* ── QUICK CITY SHORTCUTS BAR ─────────────────────────────────── */}
      <div
        style={{
          padding: '8px 18px',
          background: '#FAF8F5',
          borderBottom: '1px solid #E4DED5',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          overflowX: 'auto',
          whiteSpace: 'nowrap',
          fontSize: '11px',
        }}
      >
        <span style={{ color: '#6F665D', fontWeight: 700, flexShrink: 0 }}>
          Quick Hubs (drop pin on {activePinMode === 'origin' ? 'Source' : 'Destination'}):
        </span>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'nowrap' }}>
          {POPULAR_HUBS.map((hub) => (
            <button
              key={hub.name}
              type="button"
              onClick={() => handleQuickHubSelect(hub)}
              style={{
                background: '#FFFFFF',
                border: '1px solid #E4DED5',
                borderRadius: '6px',
                padding: '3px 8px',
                fontSize: '11px',
                fontWeight: 600,
                color: '#1E1915',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = activePinMode === 'origin' ? '#2E7D4F' : '#B45309'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#E4DED5'
              }}
            >
              {hub.name}
            </button>
          ))}
        </div>
      </div>

      {/* ── 2. MAP CANVAS CONTAINER WITH FLOATING HUD ────────────────── */}
      <div style={{ position: 'relative' }}>
        {/* Floating Instruction Banner (HUD) */}
        <div
          style={{
            position: 'absolute',
            top: '12px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 1000,
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(8px)',
            border: activePinMode === 'origin' ? '1.5px solid #2E7D4F' : '1.5px solid #B45309',
            boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
            borderRadius: '30px',
            padding: '7px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '12px',
            fontWeight: 700,
            color: '#1E1915',
            pointerEvents: 'none',
          }}
        >
          {activePinMode === 'origin' ? (
            <>
              <span
                style={{
                  width: '9px',
                  height: '9px',
                  borderRadius: '50%',
                  background: '#2E7D4F',
                  boxShadow: '0 0 0 3px rgba(46,125,79,0.25)',
                }}
              />
              <span>
                Step 1: Click anywhere on map to set <strong>Source / Origin</strong> point
              </span>
            </>
          ) : (
            <>
              <span
                style={{
                  width: '9px',
                  height: '9px',
                  borderRadius: '50%',
                  background: '#B45309',
                  boxShadow: '0 0 0 3px rgba(180,83,9,0.25)',
                }}
              />
              <span>
                Step 2: Click on map to set <strong>Destination</strong> point
              </span>
            </>
          )}
        </div>

        {/* Map DOM Element */}
        <div
          ref={containerRef}
          style={{
            width: '100%',
            height,
            background: '#EAE6E1',
            position: 'relative',
            zIndex: 1,
          }}
        />
      </div>

      {/* ── 3. STATUS & LEGEND BAR (BELOW MAP) ───────────────────────── */}
      <div
        style={{
          padding: '10px 18px',
          background: '#FFFFFF',
          borderTop: '1px solid #E4DED5',
          fontSize: '12px',
          color: '#6F665D',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isGeocoding ? (
            <>
              <Loader2 size={14} className="animate-spin text-green" />
              <span style={{ fontWeight: 600 }}>Identifying clicked location address…</span>
            </>
          ) : (
            <>
              <Info size={14} style={{ color: '#2E7D4F' }} />
              <span>
                Active: <strong>{originCoords?.name || 'Origin'}</strong> ➔ <strong>{destinationCoords?.name || 'Destination'}</strong>. Pins are draggable!
              </span>
            </>
          )}
        </div>

        {/* Legend */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: '11px', fontWeight: 700 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#2E7D4F' }} />
            <span>Source (Origin)</span>
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#B45309' }} />
            <span>Destination</span>
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span
              style={{
                width: '16px',
                height: '16px',
                borderRadius: '50%',
                background: '#2E7D4F',
                color: '#FFF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '9px',
                lineHeight: 1,
              }}
            >
              ⚡
            </span>
            <span>Fast Charging Stop</span>
          </span>
        </div>
      </div>
    </div>
  )
}
