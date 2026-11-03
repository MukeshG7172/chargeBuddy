'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import {
  Truck,
  Zap,
  AlertTriangle,
  Package,
  Leaf,
  Plus,
  RefreshCw,
  X,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  User,
  Clock,
  BatteryCharging,
  ShieldAlert,
} from 'lucide-react'
import {
  mockFleetVehicles,
  mockFleetRoutes,
  mockFleetAlerts,
  mockFleetReports,
  mockFleetCompany,
  USE_MOCKS,
} from '@/src/mocks/fleet'

// Dynamic OpenStreetMap without SSR
const DynamicFleetMap = dynamic(() => import('@/components/map/OpenStreetMap'), {
  ssr: false,
  loading: () => (
    <div
      style={{
        height: '100%',
        minHeight: '480px',
        background: '#e8e4dc',
        display: 'grid',
        placeItems: 'center',
        color: '#6F665D',
        fontSize: '12px',
        fontWeight: 600,
      }}
    >
      Loading live dispatch telematics map…
    </div>
  ),
})

export default function FleetLiveMapPage({ onShowToast }) {
  const router = useRouter()

  const [vehicles, setVehicles] = useState(mockFleetVehicles)
  const [routes, setRoutes] = useState(mockFleetRoutes)
  const [alerts, setAlerts] = useState(mockFleetAlerts)
  const [selectedVehicle, setSelectedVehicle] = useState(null)
  const [mapFilter, setMapFilter] = useState('ALL') // 'ALL' | 'MOVING' | 'CHARGING' | 'AT_RISK'
  const [lastUpdatedSec, setLastUpdatedSec] = useState(0)

  // Reassign modal state
  const [showReassignModal, setShowReassignModal] = useState(false)
  const [selectedReplacementId, setSelectedReplacementId] = useState('')
  const [reassigning, setReassigning] = useState(false)

  // Live timer tick every 10s with pause on tab hide
  useEffect(() => {
    let timer
    const handleVisibilityChange = () => {
      if (document.hidden) {
        clearInterval(timer)
      } else {
        startInterval()
      }
    }

    const startInterval = () => {
      timer = setInterval(() => {
        setLastUpdatedSec((prev) => (prev >= 60 ? 10 : prev + 10))
      }, 10000)
    }

    startInterval()
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  // Filter vehicles on map
  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      if (mapFilter === 'MOVING') return v.status === 'On route' && !v.isAtRisk
      if (mapFilter === 'CHARGING') return v.status === 'Charging'
      if (mapFilter === 'AT_RISK') return v.isAtRisk || v.batteryPercent < 20
      return true
    })
  }, [vehicles, mapFilter])

  // Ready vehicles eligible for reassignment
  const readyVehicles = useMemo(() => {
    return vehicles.filter((v) => v.status === 'Ready' && v.usableRangeKm >= 80)
  }, [vehicles])

  // Reassign vehicle handler
  const handleConfirmReassign = () => {
    if (!selectedReplacementId || !selectedVehicle) return
    setReassigning(true)
    setTimeout(() => {
      setReassigning(false)
      const repl = vehicles.find((v) => v.id === selectedReplacementId)
      // Update local state
      setVehicles((prev) =>
        prev.map((v) => {
          if (v.id === selectedVehicle.id) {
            return { ...v, status: 'Ready', currentRouteId: null, isAtRisk: false }
          }
          if (v.id === selectedReplacementId) {
            return { ...v, status: 'On route', currentRouteId: selectedVehicle.currentRouteId }
          }
          return v
        })
      )

      setShowReassignModal(false)
      setSelectedVehicle(null)

      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: `Route successfully reassigned to ${repl?.reg}. Both drivers notified.`,
        })
      }
    }, 600)
  }

  // Dismiss alert
  const handleDismissAlert = (alertId) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, status: 'Acknowledged' } : a))
    )
    if (onShowToast) {
      onShowToast({
        type: 'info',
        message: 'Alert acknowledged and archived.',
      })
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Page Title & Primary Action */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
            {mockFleetCompany.name}
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
            Live dispatch telematics • Tuesday, 3 Nov 2026 • Real-time SoC tracking
          </p>
        </div>

        <button
          onClick={() => router.push('/fleet/routes/new')}
          style={{
            height: '38px',
            padding: '0 18px',
            background: '#F0A500',
            border: 'none',
            borderRadius: '6px',
            color: '#1E1915',
            fontSize: '13px',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
          }}
        >
          <Plus size={16} /> New route
        </button>
      </div>

      {/* KPI Strip (5 metrics) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
        <div style={{ background: '#ffffff', padding: '16px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '12px', color: '#6F665D', fontWeight: 500 }}>Vehicles Ready</div>
          <div style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
            {vehicles.filter((v) => v.status === 'Ready').length}
          </div>
          <div style={{ fontSize: '11px', color: '#2E7D4F', marginTop: '2px' }}>Standby at hub</div>
        </div>

        <div style={{ background: '#ffffff', padding: '16px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '12px', color: '#6F665D', fontWeight: 500 }}>Charging Now</div>
          <div style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
            {vehicles.filter((v) => v.status === 'Charging').length}
          </div>
          <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '2px' }}>Depot & community</div>
        </div>

        <div style={{ background: '#ffffff', padding: '16px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '12px', color: '#6F665D', fontWeight: 500 }}>Routes At Risk</div>
          <div style={{ fontSize: '24px', fontWeight: 600, color: '#9B2C1F', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
            {routes.filter((r) => r.status === 'At risk').length}
          </div>
          <div style={{ fontSize: '11px', color: '#9B2C1F', fontWeight: 500, marginTop: '2px' }}>
            1 requires charging plan
          </div>
        </div>

        <div style={{ background: '#ffffff', padding: '16px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '12px', color: '#6F665D', fontWeight: 500 }}>Cost / Parcel</div>
          <div style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
            ₹{mockFleetReports.summary.costPerParcel.toFixed(2)}
          </div>
          <div style={{ fontSize: '11px', color: '#2E7D4F', marginTop: '2px' }}>-64% vs diesel</div>
        </div>

        <div style={{ background: '#ffffff', padding: '16px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '12px', color: '#6F665D', fontWeight: 500 }}>CO₂ Saved Today</div>
          <div style={{ fontSize: '24px', fontWeight: 600, color: '#2E7D4F', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
            2,840.5 <span style={{ fontSize: '13px', fontWeight: 500 }}>kg</span>
          </div>
          <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '2px' }}>Based on 10,500 km</div>
        </div>
      </div>

      {/* Main Grid: Left Map (with filter chips), Right Column (Alerts + Routes Today) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.7fr 1fr', gap: '20px', alignItems: 'start' }}>
        {/* Map Card */}
        <div
          style={{
            background: '#ffffff',
            borderRadius: '8px',
            border: '1px solid #E4DED5',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Map Top Controls */}
          <div
            style={{
              padding: '12px 16px',
              borderBottom: '1px solid #E4DED5',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#FBF9F6',
            }}
          >
            {/* Filter Chips */}
            <div style={{ display: 'flex', gap: '6px' }}>
              {[
                { key: 'ALL', label: 'All vehicles' },
                { key: 'MOVING', label: 'Moving' },
                { key: 'CHARGING', label: 'Charging' },
                { key: 'AT_RISK', label: 'At risk' },
              ].map((chip) => {
                const isSelected = mapFilter === chip.key
                return (
                  <button
                    key={chip.key}
                    onClick={() => setMapFilter(chip.key)}
                    style={{
                      height: '28px',
                      padding: '0 10px',
                      borderRadius: '4px',
                      border: '1px solid #E4DED5',
                      background: isSelected ? '#3A271C' : '#ffffff',
                      color: isSelected ? '#ffffff' : '#1E1915',
                      fontSize: '11px',
                      fontWeight: isSelected ? 600 : 500,
                      cursor: 'pointer',
                    }}
                  >
                    {chip.label}
                  </button>
                )
              })}
            </div>

            {/* Refresh timestamp */}
            <div style={{ fontSize: '11px', color: '#6F665D', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <RefreshCw size={11} className="animate-spin" />
              <span>Updated {lastUpdatedSec || 10} seconds ago</span>
            </div>
          </div>

          {/* Map Viewport */}
          <div style={{ height: '540px', position: 'relative' }}>
            <DynamicFleetMap fleet={true} />
          </div>
        </div>

        {/* Right Column: Alerts + Routes Today */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Urgent Alerts Card */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              border: '1px solid #fad9a6',
              padding: '16px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <AlertTriangle size={18} style={{ color: '#9B2C1F' }} />
              <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                Fleet Dispatch Alerts ({alerts.filter((a) => a.status === 'Open').length})
              </h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {alerts.filter((a) => a.status === 'Open').map((alt) => (
                <div
                  key={alt.id}
                  style={{
                    background: '#fdf4e7',
                    border: '1px solid #fad9a6',
                    borderRadius: '6px',
                    padding: '12px',
                    fontSize: '12px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, color: '#9B2C1F' }}>{alt.type.toUpperCase()}</span>
                    <span style={{ color: '#6F665D' }}>{alt.time}</span>
                  </div>
                  <div style={{ fontWeight: 600, color: '#1E1915', marginTop: '4px' }}>
                    {alt.vehicleReg} ({alt.routeId})
                  </div>
                  <p style={{ margin: '4px 0 8px 0', color: '#6F665D', lineHeight: 1.4 }}>
                    {alt.message}
                  </p>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={() => router.push(`/fleet/routes/${alt.routeId}/plan`)}
                      style={{
                        padding: '6px 12px',
                        background: '#3A271C',
                        border: 'none',
                        borderRadius: '4px',
                        color: '#ffffff',
                        fontSize: '11px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Apply charging plan →
                    </button>
                    <button
                      onClick={() => handleDismissAlert(alt.id)}
                      style={{
                        padding: '6px 10px',
                        background: '#ffffff',
                        border: '1px solid #E4DED5',
                        borderRadius: '4px',
                        color: '#6F665D',
                        fontSize: '11px',
                        cursor: 'pointer',
                      }}
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Routes Today Table */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              border: '1px solid #E4DED5',
              overflow: 'hidden',
            }}
          >
            <div style={{ padding: '14px 16px', borderBottom: '1px solid #E4DED5', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                Routes Today ({routes.length})
              </h3>
              <button
                onClick={() => router.push('/fleet/routes')}
                style={{ background: 'none', border: 'none', color: '#3A271C', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
              >
                View all →
              </button>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
              <thead>
                <tr style={{ background: '#FBF9F6', borderBottom: '1px solid #E4DED5', color: '#6F665D', fontSize: '11px' }}>
                  <th style={{ padding: '8px 12px' }}>Van / Driver</th>
                  <th style={{ padding: '8px 12px' }}>Progress</th>
                  <th style={{ padding: '8px 12px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {routes.map((rt) => {
                  const pct = rt.stopsCount > 0 ? Math.round((rt.stopsDelivered / rt.stopsCount) * 100) : 0
                  return (
                    <tr
                      key={rt.id}
                      onClick={() => {
                        const v = vehicles.find((veh) => veh.reg === rt.vehicleReg)
                        if (v) setSelectedVehicle(v)
                      }}
                      style={{ borderBottom: '1px solid #E4DED5', cursor: 'pointer', transition: 'background 0.15s ease' }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#F6F3EE')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
                    >
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ fontWeight: 600, color: '#1E1915' }}>{rt.vehicleReg}</div>
                        <div style={{ color: '#6F665D', fontSize: '11px' }}>{rt.driverName}</div>
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '4px' }}>
                          <span>{rt.stopsDelivered} of {rt.stopsCount} stops</span>
                          <span style={{ fontWeight: 600 }}>{pct}%</span>
                        </div>
                        <div style={{ width: '100%', height: '5px', background: '#F6F3EE', borderRadius: '3px', overflow: 'hidden' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: rt.status === 'At risk' ? '#9B2C1F' : '#3A271C', borderRadius: '3px' }} />
                        </div>
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            padding: '2px 6px',
                            borderRadius: '4px',
                            background:
                              rt.status === 'At risk'
                                ? '#fbeae8'
                                : rt.status === 'In progress'
                                ? '#eaf5ee'
                                : '#fdf4e7',
                            color:
                              rt.status === 'At risk'
                                ? '#9B2C1F'
                                : rt.status === 'In progress'
                                ? '#2E7D4F'
                                : '#9A5B00',
                          }}
                        >
                          {rt.status}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Slide-Over Vehicle Detail Drawer */}
      {selectedVehicle && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.45)',
            zIndex: 1000,
            display: 'flex',
            justifyContent: 'flex-end',
          }}
          onClick={() => setSelectedVehicle(null)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '440px',
              height: '100%',
              background: '#ffffff',
              boxShadow: '-4px 0 20px rgba(0,0,0,0.1)',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
              overflowY: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                  {selectedVehicle.reg}
                </h3>
                <span style={{ fontSize: '12px', color: '#6F665D' }}>
                  {selectedVehicle.makeModel} • Driver: {selectedVehicle.driver}
                </span>
              </div>
              <button
                onClick={() => setSelectedVehicle(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6F665D' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Battery Ring & Remaining Range Card */}
            <div style={{ background: '#F6F3EE', padding: '16px', borderRadius: '8px', border: '1px solid #E4DED5', display: 'flex', alignItems: 'center', gap: '20px' }}>
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  border: `5px solid ${selectedVehicle.batteryPercent < 20 ? '#9B2C1F' : '#2E7D4F'}`,
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: '16px',
                  fontWeight: 700,
                  color: '#1E1915',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {selectedVehicle.batteryPercent}%
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#6F665D' }}>Estimated Remaining Range</div>
                <div style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
                  {selectedVehicle.rangeKm} <span style={{ fontSize: '13px', fontWeight: 500 }}>km</span>
                </div>
                <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '2px' }}>
                  Usable with 10% reserve: <strong>{selectedVehicle.usableRangeKm} km</strong>
                </div>
              </div>
            </div>

            {/* Route Timeline */}
            <div>
              <h4 style={{ fontSize: '13px', fontWeight: 600, color: '#1E1915', margin: '0 0 12px 0' }}>
                Today's Dispatch Route ({selectedVehicle.currentRouteId || 'No active route'})
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#3A271C' }} />
                  <span style={{ color: '#6F665D' }}>08:00 AM</span>
                  <span style={{ fontWeight: 500 }}>Depot Departure (Guindy Hub)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#2E7D4F' }} />
                  <span style={{ color: '#6F665D' }}>11:30 AM</span>
                  <span style={{ fontWeight: 500 }}>{selectedVehicle.stopsProgress}</span>
                </div>
                {selectedVehicle.isAtRisk && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#9B2C1F' }} />
                    <span style={{ color: '#9B2C1F', fontWeight: 600 }}>Needs Charge</span>
                    <span style={{ color: '#9B2C1F' }}>Deficit: 96 km remaining vs 22 km battery</span>
                  </div>
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#E4DED5' }} />
                  <span style={{ color: '#6F665D' }}>17:00 PM</span>
                  <span style={{ color: '#6F665D' }}>Scheduled Return to Hub</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: 'auto' }}>
              <button
                onClick={() => router.push(`/fleet/vehicles/${selectedVehicle.id}`)}
                style={{
                  height: '38px',
                  background: '#ffffff',
                  border: '1px solid #E4DED5',
                  borderRadius: '6px',
                  color: '#1E1915',
                  fontSize: '13px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                }}
              >
                Open vehicle profile <ExternalLink size={14} />
              </button>

              <button
                onClick={() => router.push(`/fleet/routes/${selectedVehicle.currentRouteId || 'RT-503'}/plan`)}
                style={{
                  height: '38px',
                  background: '#3A271C',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                }}
              >
                Re-route & Compute Charging Plan
              </button>

              <button
                onClick={() => setShowReassignModal(true)}
                style={{
                  height: '38px',
                  background: '#F0A500',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#1E1915',
                  fontSize: '13px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                }}
              >
                Reassign vehicle
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reassign Vehicle Dialog */}
      {showReassignModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.45)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 1100,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              padding: '24px',
              maxWidth: '460px',
              width: '100%',
              border: '1px solid #E4DED5',
            }}
          >
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', margin: '0 0 8px 0' }}>
              Reassign Route to Another Vehicle
            </h3>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '0 0 16px 0', lineHeight: 1.5 }}>
              Select a standby vehicle with sufficient usable battery range for the remaining stops:
            </p>

            {readyVehicles.length === 0 ? (
              <div style={{ padding: '14px', background: '#fdf4e7', border: '1px solid #fad9a6', borderRadius: '6px', fontSize: '12px', color: '#9A5B00', marginBottom: '16px' }}>
                No standby vehicle has enough range. Add a charging stop instead.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
                {readyVehicles.map((rv) => (
                  <label
                    key={rv.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 14px',
                      borderRadius: '6px',
                      border: selectedReplacementId === rv.id ? '2px solid #3A271C' : '1px solid #E4DED5',
                      background: selectedReplacementId === rv.id ? '#F6F3EE' : '#ffffff',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <input
                        type="radio"
                        name="reassignVan"
                        value={rv.id}
                        checked={selectedReplacementId === rv.id}
                        onChange={() => setSelectedReplacementId(rv.id)}
                      />
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 600, color: '#1E1915' }}>{rv.reg}</div>
                        <div style={{ fontSize: '11px', color: '#6F665D' }}>{rv.makeModel} • Driver: {rv.driver}</div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '12px', fontWeight: 600, color: '#2E7D4F' }}>{rv.usableRangeKm} km</span>
                      <div style={{ fontSize: '10px', color: '#6F665D' }}>usable range</div>
                    </div>
                  </label>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowReassignModal(false)}
                disabled={reassigning}
                style={{
                  height: '36px',
                  padding: '0 14px',
                  background: '#ffffff',
                  border: '1px solid #E4DED5',
                  borderRadius: '6px',
                  color: '#1E1915',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={reassigning || !selectedReplacementId}
                onClick={handleConfirmReassign}
                style={{
                  height: '36px',
                  padding: '0 16px',
                  background: '#F0A500',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#1E1915',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: reassigning || !selectedReplacementId ? 'not-allowed' : 'pointer',
                  opacity: reassigning || !selectedReplacementId ? 0.6 : 1,
                }}
              >
                {reassigning ? 'Reassigning…' : 'Confirm Reassign'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

