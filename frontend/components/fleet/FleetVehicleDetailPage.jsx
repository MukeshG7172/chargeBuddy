'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import {
  Truck,
  ArrowLeft,
  Battery,
  Zap,
  Clock,
  Route,
  CheckCircle2,
  AlertTriangle,
  Wrench,
  Trash2,
  Save,
  RotateCcw,
} from 'lucide-react'
import { mockFleetVehicles, mockFleetRoutes, USE_MOCKS } from '@/src/mocks/fleet'

const DynamicMiniMap = dynamic(() => import('@/components/map/OpenStreetMap'), {
  ssr: false,
  loading: () => <div style={{ height: '180px', background: '#e8e4dc', borderRadius: '6px' }} />,
})

export default function FleetVehicleDetailPage({ vehicleId, onShowToast }) {
  const router = useRouter()

  const [vehicle, setVehicle] = useState(() => {
    return mockFleetVehicles.find((v) => v.id === vehicleId) || mockFleetVehicles[0]
  })

  const [activeTab, setActiveTab] = useState('OVERVIEW') // 'OVERVIEW' | 'CHARGING' | 'SETTINGS'

  // Settings tab form state
  const [editBattery, setEditBattery] = useState(vehicle.batteryCapacityKwh)
  const [editEfficiency, setEditEfficiency] = useState(vehicle.efficiencyKmPerKwh)
  const [editMaxChargeRate, setEditMaxChargeRate] = useState(vehicle.maxChargeRateKw)
  const [editReserve, setEditReserve] = useState(vehicle.reservePercent)
  const [savingSettings, setSavingSettings] = useState(false)

  // Dialogs
  const [showAssignDialog, setShowAssignDialog] = useState(false)
  const [selectedRouteToAssign, setSelectedRouteToAssign] = useState('RT-505')
  const [assigningRoute, setAssigningRoute] = useState(false)

  const [showRetireDialog, setShowRetireDialog] = useState(false)
  const [retireConfirmInput, setRetireConfirmInput] = useState('')
  const [retiring, setRetiring] = useState(false)

  const isSettingsModified =
    editBattery !== vehicle.batteryCapacityKwh ||
    editEfficiency !== vehicle.efficiencyKmPerKwh ||
    editMaxChargeRate !== vehicle.maxChargeRateKw ||
    editReserve !== vehicle.reservePercent

  // Save Settings handler
  const handleSaveSettings = (e) => {
    e.preventDefault()
    setSavingSettings(true)
    setTimeout(() => {
      setSavingSettings(false)
      const updated = {
        ...vehicle,
        batteryCapacityKwh: Number(editBattery),
        efficiencyKmPerKwh: Number(editEfficiency),
        maxChargeRateKw: Number(editMaxChargeRate),
        reservePercent: Number(editReserve),
        rangeKm: Math.round(Number(editBattery) * Number(editEfficiency)),
        usableRangeKm: Math.round(Number(editBattery) * (1 - Number(editReserve) / 100) * Number(editEfficiency)),
      }
      setVehicle(updated)
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: `Vehicle specs updated. Automated charging plans will recalculate based on ${updated.usableRangeKm} km usable range.`,
        })
      }
    }, 500)
  }

  // Assign route handler
  const handleAssignRoute = () => {
    setAssigningRoute(true)
    setTimeout(() => {
      setAssigningRoute(false)
      setShowAssignDialog(false)
      setVehicle({ ...vehicle, status: 'On route', currentRouteId: selectedRouteToAssign })
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: `${vehicle.reg} assigned to route #${selectedRouteToAssign}. Driver ${vehicle.driver} notified.`,
        })
      }
    }, 500)
  }

  // Retire vehicle handler
  const handleRetireVehicle = () => {
    setRetiring(true)
    setTimeout(() => {
      setRetiring(false)
      setShowRetireDialog(false)
      if (onShowToast) {
        onShowToast({
          type: 'info',
          message: `${vehicle.reg} successfully retired from active fleet dispatch.`,
        })
      }
      router.push('/fleet/vehicles')
    }, 600)
  }

  return (
    <div style={{ maxWidth: '1120px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Back button */}
      <div>
        <button
          onClick={() => router.push('/fleet/vehicles')}
          style={{
            background: 'none',
            border: 'none',
            color: '#6F665D',
            fontSize: '13px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            cursor: 'pointer',
            padding: 0,
            fontWeight: 500,
          }}
        >
          <ArrowLeft size={16} /> Back to fleet vehicles
        </button>
      </div>

      {/* Header */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #E4DED5',
          padding: '20px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0, fontVariantNumeric: 'tabular-nums' }}>
              {vehicle.reg}
            </h1>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                padding: '3px 8px',
                borderRadius: '4px',
                background:
                  vehicle.status === 'Ready'
                    ? '#eaf5ee'
                    : vehicle.status === 'On route'
                    ? '#fdf4e7'
                    : vehicle.status === 'Charging'
                    ? '#fdf4e7'
                    : '#f3efea',
                color:
                  vehicle.status === 'Ready'
                    ? '#2E7D4F'
                    : vehicle.status === 'On route'
                    ? '#9A5B00'
                    : vehicle.status === 'Charging'
                    ? '#9A5B00'
                    : '#6F665D',
              }}
            >
              {vehicle.status}
            </span>
          </div>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
            {vehicle.type} • {vehicle.makeModel} • Driver: <strong>{vehicle.driver}</strong> ({vehicle.driverPhone})
          </p>
        </div>

        {/* Quick action buttons */}
        <div style={{ display: 'flex', gap: '8px' }}>
          {vehicle.status === 'Ready' && (
            <button
              onClick={() => setShowAssignDialog(true)}
              style={{
                height: '36px',
                padding: '0 14px',
                background: '#F0A500',
                border: 'none',
                borderRadius: '6px',
                color: '#1E1915',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Assign to route
            </button>
          )}

          <button
            onClick={() => setShowRetireDialog(true)}
            style={{
              height: '36px',
              padding: '0 14px',
              background: '#ffffff',
              border: '1px solid #E4DED5',
              borderRadius: '6px',
              color: '#9B2C1F',
              fontSize: '13px',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Retire vehicle
          </button>
        </div>
      </div>

      {/* Main Grid: Left Telemetry, Right Tabs */}
      <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: '20px', alignItems: 'start' }}>
        {/* Left Column: Battery ring, Range, Mini-map */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Battery & Range Card */}
          <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div
                style={{
                  width: '70px',
                  height: '70px',
                  borderRadius: '50%',
                  border: `6px solid ${vehicle.batteryPercent < 20 ? '#9B2C1F' : '#2E7D4F'}`,
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: '18px',
                  fontWeight: 700,
                  color: '#1E1915',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {vehicle.batteryPercent}%
              </div>
              <div>
                <div style={{ fontSize: '11px', color: '#6F665D', textTransform: 'uppercase' }}>Range Remaining</div>
                <div style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
                  {vehicle.rangeKm} <span style={{ fontSize: '13px', fontWeight: 500 }}>km</span>
                </div>
                <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '2px' }}>
                  Usable range: <strong>{vehicle.usableRangeKm} km</strong>
                </div>
              </div>
            </div>

            <div style={{ height: '1px', background: '#E4DED5', margin: '16px 0' }} />

            <div style={{ fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6F665D' }}>Today's Route:</span>
                <span style={{ fontWeight: 600, color: '#1E1915' }}>{vehicle.currentRouteId || 'Standby'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6F665D' }}>Route Progress:</span>
                <span style={{ fontWeight: 500 }}>{vehicle.stopsProgress}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6F665D' }}>Last Session:</span>
                <span style={{ color: '#1E1915' }}>{vehicle.lastCharged}</span>
              </div>
            </div>
          </div>

          {/* Mini Telematics Location Card */}
          <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '16px' }}>
            <h4 style={{ fontSize: '13px', fontWeight: 600, color: '#1E1915', margin: '0 0 10px 0' }}>
              Last Known Position
            </h4>
            <div style={{ height: '180px', borderRadius: '6px', overflow: 'hidden' }}>
              <DynamicMiniMap fleet={true} />
            </div>
            <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '8px' }}>
              GPS fix: Anna Salai Corridor (13.0450° N, 80.2250° E)
            </div>
          </div>
        </div>

        {/* Right Column: Tabs Panel */}
        <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', overflow: 'hidden' }}>
          {/* Tab buttons */}
          <div style={{ display: 'flex', borderBottom: '1px solid #E4DED5' }}>
            {[
              { key: 'OVERVIEW', label: 'Technical Overview' },
              { key: 'CHARGING', label: 'Charging History' },
              { key: 'SETTINGS', label: 'Telemetry Settings' },
            ].map((tab) => {
              const isCurrent = activeTab === tab.key
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  style={{
                    padding: '12px 18px',
                    background: 'transparent',
                    border: 'none',
                    borderBottom: isCurrent ? '2px solid #3A271C' : '2px solid transparent',
                    color: isCurrent ? '#1E1915' : '#6F665D',
                    fontSize: '13px',
                    fontWeight: isCurrent ? 600 : 500,
                    cursor: 'pointer',
                    marginBottom: '-1px',
                  }}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          <div style={{ padding: '24px' }}>
            {/* Tab 1: Overview */}
            {activeTab === 'OVERVIEW' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', fontSize: '13px' }}>
                <div>
                  <span style={{ color: '#6F665D' }}>Battery Pack Capacity</span>
                  <div style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>
                    {vehicle.batteryCapacityKwh} kWh
                  </div>
                </div>
                <div>
                  <span style={{ color: '#6F665D' }}>Operating Efficiency</span>
                  <div style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>
                    {vehicle.efficiencyKmPerKwh} km / kWh
                  </div>
                </div>
                <div>
                  <span style={{ color: '#6F665D' }}>Maximum DC / AC Charge Rate</span>
                  <div style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>
                    {vehicle.maxChargeRateKw} kW
                  </div>
                </div>
                <div>
                  <span style={{ color: '#6F665D' }}>Connector Standard</span>
                  <div style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', marginTop: '2px' }}>
                    {vehicle.connectorType}
                  </div>
                </div>
                <div>
                  <span style={{ color: '#6F665D' }}>Safety Reserve Buffer</span>
                  <div style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>
                    {vehicle.reservePercent}%
                  </div>
                </div>
                <div>
                  <span style={{ color: '#6F665D' }}>Assigned Driver Contact</span>
                  <div style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', marginTop: '2px' }}>
                    {vehicle.driver} ({vehicle.driverPhone})
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Charging History */}
            {activeTab === 'CHARGING' && (
              <div>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ background: '#FBF9F6', borderBottom: '1px solid #E4DED5', color: '#6F665D', fontSize: '12px' }}>
                      <th style={{ padding: '8px 12px' }}>Date</th>
                      <th style={{ padding: '8px 12px' }}>Charger Name</th>
                      <th style={{ padding: '8px 12px' }}>Delivered</th>
                      <th style={{ padding: '8px 12px' }}>Duration</th>
                      <th style={{ padding: '8px 12px', textAlign: 'right' }}>Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vehicle.chargingHistory.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ padding: '24px', textAlign: 'center', color: '#6F665D' }}>
                          No historical charging sessions recorded for this vehicle.
                        </td>
                      </tr>
                    ) : (
                      vehicle.chargingHistory.map((s, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #E4DED5' }}>
                          <td style={{ padding: '12px' }}>{s.date}</td>
                          <td style={{ padding: '12px', fontWeight: 500 }}>{s.charger}</td>
                          <td style={{ padding: '12px', fontVariantNumeric: 'tabular-nums' }}>{s.kwh} kWh</td>
                          <td style={{ padding: '12px' }}>{s.duration}</td>
                          <td style={{ padding: '12px', textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                            ₹{s.cost.toFixed(2)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Tab 3: Settings */}
            {activeTab === 'SETTINGS' && (
              <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                      Battery Pack (kWh)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={editBattery}
                      onChange={(e) => setEditBattery(e.target.value)}
                      style={{
                        width: '100%',
                        height: '38px',
                        padding: '0 12px',
                        background: '#F6F3EE',
                        border: '1px solid #E4DED5',
                        borderRadius: '6px',
                        fontSize: '13px',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                      Operating Efficiency (km/kWh)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={editEfficiency}
                      onChange={(e) => setEditEfficiency(e.target.value)}
                      style={{
                        width: '100%',
                        height: '38px',
                        padding: '0 12px',
                        background: '#F6F3EE',
                        border: '1px solid #E4DED5',
                        borderRadius: '6px',
                        fontSize: '13px',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                      Maximum Charge Rate (kW)
                    </label>
                    <input
                      type="number"
                      value={editMaxChargeRate}
                      onChange={(e) => setEditMaxChargeRate(e.target.value)}
                      style={{
                        width: '100%',
                        height: '38px',
                        padding: '0 12px',
                        background: '#F6F3EE',
                        border: '1px solid #E4DED5',
                        borderRadius: '6px',
                        fontSize: '13px',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                      Emergency Reserve %
                    </label>
                    <input
                      type="number"
                      value={editReserve}
                      onChange={(e) => setEditReserve(e.target.value)}
                      style={{
                        width: '100%',
                        height: '38px',
                        padding: '0 12px',
                        background: '#F6F3EE',
                        border: '1px solid #E4DED5',
                        borderRadius: '6px',
                        fontSize: '13px',
                      }}
                    />
                  </div>
                </div>

                {isSettingsModified && (
                  <div style={{ background: '#fdf4e7', border: '1px solid #fad9a6', padding: '12px', borderRadius: '6px', fontSize: '12px', color: '#9A5B00' }}>
                    Existing charging plans will be recalculated when these parameters change.
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!isSettingsModified || savingSettings}
                  style={{
                    height: '38px',
                    alignSelf: 'flex-start',
                    padding: '0 20px',
                    background: '#F0A500',
                    border: 'none',
                    borderRadius: '6px',
                    color: '#1E1915',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: !isSettingsModified || savingSettings ? 'not-allowed' : 'pointer',
                    opacity: !isSettingsModified || savingSettings ? 0.5 : 1,
                  }}
                >
                  {savingSettings ? 'Recalculating…' : 'Save changes'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Assign Route Dialog */}
      {showAssignDialog && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.45)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              padding: '24px',
              maxWidth: '440px',
              width: '100%',
              border: '1px solid #E4DED5',
            }}
          >
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', margin: '0 0 8px 0' }}>
              Assign {vehicle.reg} to Route
            </h3>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '0 0 16px 0', lineHeight: 1.5 }}>
              Select today's unassigned dispatch route:
            </p>

            <select
              value={selectedRouteToAssign}
              onChange={(e) => setSelectedRouteToAssign(e.target.value)}
              style={{
                width: '100%',
                height: '38px',
                padding: '0 10px',
                background: '#F6F3EE',
                border: '1px solid #E4DED5',
                borderRadius: '6px',
                fontSize: '13px',
                marginBottom: '20px',
              }}
            >
              <option value="RT-505">#RT-505 — CBD Feeder (18 stops, 42 km)</option>
              <option value="RT-506">#RT-506 — Adyar Express (24 stops, 55 km)</option>
            </select>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowAssignDialog(false)}
                disabled={assigningRoute}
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
                onClick={handleAssignRoute}
                disabled={assigningRoute}
                style={{
                  height: '36px',
                  padding: '0 16px',
                  background: '#F0A500',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#1E1915',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: assigningRoute ? 'not-allowed' : 'pointer',
                }}
              >
                {assigningRoute ? 'Assigning…' : 'Confirm Assignment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Retire Vehicle Dialog */}
      {showRetireDialog && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.45)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 1000,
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#9B2C1F' }}>
              <AlertTriangle size={20} />
              <h3 style={{ fontSize: '16px', fontWeight: 600, margin: 0 }}>Retire Vehicle {vehicle.reg}?</h3>
            </div>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '12px 0 16px 0', lineHeight: 1.5 }}>
              This permanently removes the vehicle from the fleet inventory. Type <strong>{vehicle.reg}</strong> below to confirm.
            </p>

            <input
              type="text"
              value={retireConfirmInput}
              onChange={(e) => setRetireConfirmInput(e.target.value.toUpperCase())}
              placeholder={vehicle.reg}
              style={{
                width: '100%',
                height: '38px',
                padding: '0 12px',
                background: '#F6F3EE',
                border: '1px solid #E4DED5',
                borderRadius: '6px',
                fontSize: '13px',
                color: '#1E1915',
                outline: 'none',
                marginBottom: '20px',
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowRetireDialog(false)}
                disabled={retiring}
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
                disabled={retiring || retireConfirmInput !== vehicle.reg}
                onClick={handleRetireVehicle}
                style={{
                  height: '36px',
                  padding: '0 16px',
                  background: '#9B2C1F',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: retiring || retireConfirmInput !== vehicle.reg ? 'not-allowed' : 'pointer',
                  opacity: retiring || retireConfirmInput !== vehicle.reg ? 0.5 : 1,
                }}
              >
                {retiring ? 'Retiring…' : 'Confirm Retire'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

