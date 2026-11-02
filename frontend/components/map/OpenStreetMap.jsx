'use client'

import { useState, useEffect, useRef } from 'react'
import { Maximize2, Minimize2 } from 'lucide-react'
import { mockChargers } from '@/data/mockChargers'

// Mock fleet vans and depot for Fleet Logistics view
const fleetVehicles = [
  {
    id: 'v1',
    reg: 'TN-09 EV-2041',
    driver: 'Ravi K',
    lat: 13.0450,
    lng: 80.2250,
    battery: 72,
    status: 'Moving',
    stops: '28 of 40 stops',
  },
  {
    id: 'v2',
    reg: 'TN-09 EV-2057',
    driver: 'Meena S',
    lat: 13.0180,
    lng: 80.2120,
    battery: 41,
    status: 'Charging',
    stops: '12 of 38 stops',
  },
  {
    id: 'v3',
    reg: 'TN-09 EB-1103',
    driver: 'Arun P',
    lat: 13.0620,
    lng: 80.2450,
    battery: 18,
    status: 'At risk',
    stops: '9 of 45 stops',
  },
]

const depotLocation = {
  lat: 13.0065,
  lng: 80.2085,
  name: 'Central Depot Guindy',
}

export default function OpenStreetMap({
  fleet = false,
  selectedId = 'c1',
  onSelectCharger = null,
  chargers = null,
}) {
  const containerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const wrapperRef = useRef(null)
  const [isFullScreen, setIsFullScreen] = useState(false)
  const [searchingArea, setSearchingArea] = useState(false)

  // Toggle Full Screen mode
  const toggleFullScreen = async () => {
    const nextState = !isFullScreen
    setIsFullScreen(nextState)

    try {
      if (nextState) {
        if (wrapperRef.current && !document.fullscreenElement) {
          await wrapperRef.current.requestFullscreen?.()
        }
      } else {
        if (document.fullscreenElement) {
          await document.exitFullscreen?.()
        }
      }
    } catch {
      // In case browser rejects native fullscreen, CSS fullscreen handles it cleanly
    }
  }

  // Handle native escape & fullscreenchange events
  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement && isFullScreen) {
        setIsFullScreen(false)
      }
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isFullScreen) {
        setIsFullScreen(false)
      }
    }

    document.addEventListener('fullscreenchange', handleFsChange)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isFullScreen])

  // Invalidate Leaflet map size on fullscreen toggle
  useEffect(() => {
    if (mapInstanceRef.current) {
      const t1 = setTimeout(() => {
        mapInstanceRef.current?.invalidateSize()
      }, 50)
      const t2 = setTimeout(() => {
        mapInstanceRef.current?.invalidateSize()
      }, 250)
      return () => {
        clearTimeout(t1)
        clearTimeout(t2)
      }
    }
  }, [isFullScreen])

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

      const center = fleet ? [13.035, 80.22] : [13.0825, 80.215]
      const zoom = fleet ? 12 : 14

      // Initialize Leaflet Map
      const map = L.map(containerRef.current, {
        center,
        zoom,
        zoomControl: false,
        attributionControl: false,
      })

      mapInstanceRef.current = map

      // OpenStreetMap Standard Tiles
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map)

      // Add Zoom Control at top-right for Driver view (as in the screenshot), bottomright for Fleet
      L.control
        .zoom({ position: fleet ? 'bottomright' : 'topright' })
        .addTo(map)

      if (!fleet) {
        // ─── DRIVER VIEW (MATCHING REFERENCE DESIGN) ──────────────

        // 1. 5km Search Range Dashed Circle
        L.circle([13.0825, 80.211], {
          radius: 2200,
          color: '#b0a69a',
          weight: 1.5,
          dashArray: '5, 6',
          fillColor: '#faf7f2',
          fillOpacity: 0.05,
        }).addTo(map)

        // 2. User Location Dot with halo
        const userIcon = L.divIcon({
          className: 'user-location-marker',
          html: `
            <div style="
              position: relative;
              width: 14px;
              height: 14px;
              background-color: #2563EB;
              border: 2.5px solid #FFFFFF;
              border-radius: 50%;
              box-shadow: 0 0 0 4px rgba(37,99,235,0.25);
            "></div>
          `,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        })
        L.marker([13.0825, 80.211], { icon: userIcon }).addTo(map)

        // 3. Charger Price Pins (matching screenshot bubble style)
        const activeChargers = (chargers && chargers.length > 0) ? chargers : mockChargers
        activeChargers.forEach((charger) => {
          const cId = String(charger.id)
          const isSelected = cId === String(selectedId || 'c1')
          const rawStatus = (charger.status || '').toLowerCase()
          const isBusy = rawStatus === 'busy' || rawStatus === 'in use' || rawStatus === 'offline' || rawStatus === 'maintenance'
          const cLat = Number(charger.lat ?? charger.latitude ?? 13.0825)
          const cLng = Number(charger.lng ?? charger.longitude ?? 80.211)
          const priceDisplay = typeof charger.price === 'string'
            ? charger.price
            : `₹${charger.pricePerKwh ?? charger.pricePerHour ?? '15'}`

          let pinHtml = ''
          let iconSize = [64, 28]
          let iconAnchor = [32, 14]

          if (isSelected) {
            pinHtml = `
              <div style="
                position: relative;
                background-color: #1a1715;
                color: #FFFFFF;
                padding: 5px 9px;
                border-radius: 6px;
                font-weight: 800;
                font-size: 13px;
                box-shadow: 0 4px 14px rgba(0,0,0,0.35);
                white-space: nowrap;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
              ">
                <span>${priceDisplay}</span>
                <div style="
                  position: absolute;
                  bottom: -5px;
                  left: 50%;
                  transform: translateX(-50%);
                  width: 0;
                  height: 0;
                  border-left: 5px solid transparent;
                  border-right: 5px solid transparent;
                  border-top: 5px solid #1a1715;
                "></div>
              </div>
            `
            iconAnchor = [32, 33]
          } else if (isBusy) {
            pinHtml = `
              <div style="
                background-color: #fff9f0;
                color: #b45309;
                border: 1.5px solid #f59e0b;
                padding: 4px 8px;
                border-radius: 6px;
                font-weight: 700;
                font-size: 12px;
                box-shadow: 0 2px 6px rgba(0,0,0,0.1);
                white-space: nowrap;
                cursor: pointer;
              ">
                <span>${priceDisplay}</span>
              </div>
            `
          } else {
            pinHtml = `
              <div style="
                background-color: #FFFFFF;
                color: #1c1512;
                border: 1.2px solid #ded8d2;
                padding: 4px 8px;
                border-radius: 6px;
                font-weight: 700;
                font-size: 12px;
                box-shadow: 0 2px 6px rgba(0,0,0,0.08);
                white-space: nowrap;
                cursor: pointer;
              ">
                <span>${priceDisplay}</span>
              </div>
            `
          }

          const pinIcon = L.divIcon({
            className: `custom-price-pin ${isSelected ? 'selected' : ''}`,
            html: pinHtml,
            iconSize,
            iconAnchor,
          })

          const marker = L.marker([cLat, cLng], { icon: pinIcon })
          marker.on('click', () => {
            if (onSelectCharger) {
              onSelectCharger(cId)
            }
          })
          marker.addTo(map)
        })
      } else {
        // ─── FLEET VIEW ───────────────────────────────────────────

        // Central Depot Pin
        const depotIcon = L.divIcon({
          className: 'fleet-depot-pin',
          html: `
            <div style="
              background-color: #351C15;
              color: #FFB500;
              padding: 6px 10px;
              border-radius: 8px;
              font-weight: 800;
              font-size: 10px;
              display: flex;
              align-items: center;
              gap: 4px;
              border: 2px solid #FFB500;
              box-shadow: 0 4px 10px rgba(0,0,0,0.3);
            ">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
              </svg>
              <span>HUB DEPOT</span>
            </div>
          `,
          iconSize: [84, 28],
          iconAnchor: [42, 14],
        })

        L.marker([depotLocation.lat, depotLocation.lng], { icon: depotIcon })
          .bindPopup(`<b>${depotLocation.name}</b><br/>Central dispatch & overnight fast charging.`)
          .addTo(map)

        // Van Markers
        fleetVehicles.forEach((van) => {
          const isRisk = van.status === 'At risk'
          const isCharging = van.status === 'Charging'
          const pinBg = isRisk ? '#D64545' : isCharging ? '#14703c' : '#FFB500'
          const textColor = isRisk || isCharging ? '#FFFFFF' : '#351C15'

          const vanIcon = L.divIcon({
            className: 'fleet-van-pin',
            html: `
              <div style="
                background-color: ${pinBg};
                color: ${textColor};
                padding: 4px 8px;
                border-radius: 6px;
                font-weight: 800;
                font-size: 10px;
                display: flex;
                align-items: center;
                gap: 4px;
                border: 1.5px solid #FFFFFF;
                box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                white-space: nowrap;
              ">
                <span>${van.reg.split(' ')[1]}</span>
                <span style="opacity: 0.85;">${van.battery}%</span>
              </div>
            `,
            iconSize: [80, 24],
            iconAnchor: [40, 12],
          })

          L.marker([van.lat, van.lng], { icon: vanIcon }).addTo(map)

          // Route Polyline from Depot to Van
          L.polyline(
            [
              [depotLocation.lat, depotLocation.lng],
              [(depotLocation.lat + van.lat) / 2 + 0.005, (depotLocation.lng + van.lng) / 2],
              [van.lat, van.lng],
            ],
            {
              color: isRisk ? '#D64545' : '#FFB500',
              weight: 3,
              dashArray: isRisk ? '6, 6' : undefined,
              opacity: 0.8,
            }
          ).addTo(map)
        })
      }
    })

    return () => {
      isMounted = false
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [fleet, selectedId, chargers])

  const handleSearchThisArea = () => {
    setSearchingArea(true)
    setTimeout(() => {
      setSearchingArea(false)
    }, 600)
  }

  return (
    <div
      ref={wrapperRef}
      className={`map-wrapper ${fleet ? 'fleet-map-wrapper' : 'driver-map-wrapper'} ${
        isFullScreen ? 'map-fullscreen-active' : ''
      }`}
    >
      {/* Real OpenStreetMap Leaflet Container */}
      <div
        ref={containerRef}
        className="map-leaflet-container"
      />

      {/* Driver View Top Floating "Search this area" Button */}
      {!fleet && (
        <div className="map-search-area-container">
          <button
            type="button"
            className="map-search-area-btn"
            onClick={handleSearchThisArea}
          >
            {searchingArea ? 'Refreshing Area…' : 'Search this area'}
          </button>
        </div>
      )}

      {/* Driver View Bottom Left Legend Badge */}
      {!fleet && (
        <div className="map-bottom-legend-card">
          <span className="cb-legend-item">
            <span className="cb-legend-dot dot-available" />
            <span>Available</span>
          </span>
          <span className="cb-legend-item">
            <span className="cb-legend-dot dot-inuse" />
            <span>In use</span>
          </span>
          <span className="cb-legend-item">
            <span className="cb-legend-dot dot-you" />
            <span>You</span>
          </span>
        </div>
      )}

      {/* Full Screen Toggle Button */}
      <button
        className={`map-fullscreen-btn ${isFullScreen ? 'is-fullscreen' : ''} ${
          fleet ? 'fleet-fullscreen-btn' : ''
        }`}
        onClick={toggleFullScreen}
        title={isFullScreen ? 'Exit Full Screen (Esc)' : 'Open Map in Full Screen'}
        aria-label={isFullScreen ? 'Exit Full Screen' : 'Open Map in Full Screen'}
        type="button"
      >
        {isFullScreen ? (
          <>
            <Minimize2 size={14} />
            <span>Exit Full Screen</span>
          </>
        ) : (
          <>
            <Maximize2 size={14} />
            <span>Full Screen</span>
          </>
        )}
      </button>

      {/* Fleet View Top Floating KPIs */}
      {fleet && (
        <div className="kpis" style={{ zIndex: 1000, pointerEvents: 'auto' }}>
          <div>
            <small>Parcels delivered</small>
            <b>612</b>
          </div>
          <div>
            <small>Remaining battery</small>
            <b>48% avg</b>
          </div>
          <div>
            <small>Active vans</small>
            <b>14</b>
          </div>
        </div>
      )}
    </div>
  )
}
