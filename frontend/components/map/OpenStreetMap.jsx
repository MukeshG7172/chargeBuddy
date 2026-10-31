'use client'

import { useState, useEffect, useRef } from 'react'
import L from 'leaflet'
import { Search, Zap, Truck, Navigation, AlertTriangle, Layers, Maximize2, Minimize2 } from 'lucide-react'

// Mock charger pins for Driver view (Chennai locations)
const driverChargers = [
  {
    id: 'c1',
    name: 'Anna Nagar Home Charger',
    lat: 13.0850,
    lng: 80.2101,
    price: '₹14',
    power: '7.4 kW',
    type: 'Type 2 AC',
    status: 'Available',
    time: '55 min to 80%',
    rating: '4.8',
  },
  {
    id: 'c2',
    name: 'Kilpauk Apartment Pool',
    lat: 13.0780,
    lng: 80.2350,
    price: '₹12',
    power: '11 kW',
    type: 'Type 2 AC',
    status: 'Available',
    time: 'Free 6 PM to 9 PM',
    rating: '4.6',
  },
  {
    id: 'c3',
    name: 'VR Mall Fast Charger',
    lat: 13.0890,
    lng: 80.1980,
    price: '₹18',
    power: '60 kW',
    type: 'CCS2 DC',
    status: 'Busy',
    time: 'Available in 22 min',
    rating: '4.5',
  },
  {
    id: 'c4',
    name: 'T. Nagar Community Hub',
    lat: 13.0418,
    lng: 80.2341,
    price: '₹16',
    power: '22 kW',
    type: 'Type 2 / CCS2',
    status: 'Available',
    time: 'Available now',
    rating: '4.7',
  },
]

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

export default function OpenStreetMap({ fleet = false }) {
  const containerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const wrapperRef = useRef(null)
  const [isFullScreen, setIsFullScreen] = useState(false)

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
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove()
      mapInstanceRef.current = null
    }

    const center = fleet ? [13.035, 80.22] : [13.085, 80.2101]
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

    // Add Zoom Control at bottom right
    L.control.zoom({ position: 'bottomright' }).addTo(map)

    if (!fleet) {
      // ─── DRIVER VIEW ──────────────────────────────────────────

      // 1. User Location Dot
      const userIcon = L.divIcon({
        className: 'user-location-marker',
        html: `
          <div style="
            position: relative;
            width: 18px;
            height: 18px;
            background-color: #2563EB;
            border: 3px solid #FFFFFF;
            border-radius: 50%;
            box-shadow: 0 0 10px rgba(37,99,235,0.5);
          ">
            <div style="
              position: absolute;
              top: -6px;
              left: -6px;
              width: 24px;
              height: 24px;
              background-color: rgba(37,99,235,0.25);
              border-radius: 50%;
              animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;
            "></div>
          </div>
        `,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      })
      L.marker([13.083, 80.21], { icon: userIcon }).addTo(map)

      // 2. Faint 3x3 Grid Overlay (Grid-based discovery from UI prompt)
      const cellSize = 0.009
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const lat = 13.085 + dx * cellSize
          const lng = 80.2101 + dy * cellSize
          const bounds = [
            [lat - cellSize / 2, lng - cellSize / 2],
            [lat + cellSize / 2, lng + cellSize / 2],
          ]
          const isCenter = dx === 0 && dy === 0
          L.rectangle(bounds, {
            color: isCenter ? '#FFB500' : '#5A3A2E',
            weight: isCenter ? 2 : 1,
            fillColor: isCenter ? '#FFB500' : '#351C15',
            fillOpacity: isCenter ? 0.08 : 0.02,
            dashArray: isCenter ? undefined : '3, 4',
          }).addTo(map)
        }
      }

      // 3. Charger Price Pins with popups
      driverChargers.forEach((charger) => {
        const isBusy = charger.status === 'Busy'
        const pinBg = isBusy ? '#C98200' : '#14703c'

        const pinIcon = L.divIcon({
          className: 'custom-price-pin',
          html: `
            <div style="
              background-color: ${pinBg};
              color: #ffffff;
              padding: 4px 8px;
              border-radius: 999px;
              font-weight: 800;
              font-size: 11px;
              display: flex;
              align-items: center;
              gap: 3px;
              box-shadow: 0 2px 6px rgba(53,28,21,0.3);
              border: 1.5px solid #ffffff;
              cursor: pointer;
              white-space: nowrap;
            ">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
              </svg>
              <span>${charger.price}</span>
            </div>
          `,
          iconSize: [52, 24],
          iconAnchor: [26, 12],
        })

        const popupContent = `
          <div style="font-family: inherit; font-size: 12px; min-width: 160px; line-height: 1.4;">
            <div style="font-weight: 800; color: #351C15; font-size: 13px;">${charger.name}</div>
            <div style="color: #6B625C; font-size: 11px; margin-top: 2px;">${charger.type} • ${charger.power}</div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px; padding-top: 6px; border-top: 1px solid #E8E1D9;">
              <span style="font-weight: 800; color: #14703c; font-size: 13px;">${charger.price}<small style="font-weight: 400; color: #6B625C;">/kWh</small></span>
              <span style="font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 6px; background: ${isBusy ? '#FFF3CC' : '#DFF5E8'}; color: ${isBusy ? '#C98200' : '#14703c'};">${charger.status}</span>
            </div>
            <div style="color: #6B625C; font-size: 10px; margin-top: 4px;">★ ${charger.rating} • ${charger.time}</div>
          </div>
        `

        L.marker([charger.lat, charger.lng], { icon: pinIcon })
          .bindPopup(popupContent, { offset: [0, -10] })
          .addTo(map)
      })
    } else {
      // ─── FLEET VIEW ───────────────────────────────────────────

      // 1. Central Depot Pin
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

      // 2. Van Markers with Battery %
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
              padding: 5px 8px;
              border-radius: 20px;
              font-weight: 800;
              font-size: 10px;
              display: flex;
              align-items: center;
              gap: 4px;
              border: 2px solid #FFFFFF;
              box-shadow: 0 3px 8px rgba(0,0,0,0.25);
              cursor: pointer;
            ">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <rect x="1" y="3" width="15" height="13"></rect>
                <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon>
                <circle cx="5.5" cy="18.5" r="2.5"></circle>
                <circle cx="18.5" cy="18.5" r="2.5"></circle>
              </svg>
              <span>${van.battery}%</span>
            </div>
          `,
          iconSize: [58, 26],
          iconAnchor: [29, 13],
        })

        const popupContent = `
          <div style="font-family: inherit; font-size: 12px; min-width: 160px; line-height: 1.4;">
            <div style="font-weight: 800; color: #351C15;">${van.reg}</div>
            <div style="color: #6B625C; font-size: 11px;">Driver: ${van.driver}</div>
            <div style="margin-top: 6px; font-size: 11px; font-weight: 700; color: ${isRisk ? '#D64545' : '#14703c'};">
              ${van.status} • Battery: ${van.battery}%
            </div>
            <div style="color: #6B625C; font-size: 10px; margin-top: 2px;">${van.stops}</div>
          </div>
        `

        L.marker([van.lat, van.lng], { icon: vanIcon })
          .bindPopup(popupContent, { offset: [0, -10] })
          .addTo(map)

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

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [fleet])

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

      {/* Driver View Top Floating Search Bar */}
      {!fleet && (
        <div className="map-search" style={{ zIndex: 1000, pointerEvents: 'auto' }}>
          <Search size={15} />
          <span>Where do you want to charge?</span>
          <span className="lang-chip">
            EN <small>த</small>
          </span>
        </div>
      )}

      {/* Fleet View Top Floating KPIs */}
      {fleet && (
        <div className="kpis" style={{ zIndex: 1000, pointerEvents: 'auto' }}>
          <div>
            <small>Parcels delivered</small>
            <b>612</b>
          </div>
          <div>
            <small>On-time</small>
            <b>94%</b>
          </div>
          <div>
            <small>Cost per parcel</small>
            <b>₹3.2</b>
          </div>
          <div className="green-kpi">
            <small>CO₂ saved vs diesel</small>
            <b>186 kg</b>
          </div>
        </div>
      )}
    </div>
  )
}
