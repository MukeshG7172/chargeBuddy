'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
  Truck,
  Plus,
  Search,
  Download,
  Filter,
  Wrench,
  CheckCircle2,
  ChevronRight,
  AlertTriangle,
  MoreVertical,
  Battery,
} from 'lucide-react'
import { mockFleetVehicles, USE_MOCKS } from '@/src/mocks/fleet'

export default function FleetVehiclesPage({ onShowToast }) {
  const router = useRouter()

  const [vehicles, setVehicles] = useState(mockFleetVehicles)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')

  // Maintenance dialog state
  const [maintenanceTarget, setMaintenanceTarget] = useState(null)
  const [settingMaintenance, setSettingMaintenance] = useState(false)

  // Filter logic
  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      if (statusFilter !== 'ALL' && v.status !== statusFilter) return false
      if (typeFilter !== 'ALL' && v.type !== typeFilter) return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchReg = v.reg.toLowerCase().includes(q)
        const matchDriver = v.driver.toLowerCase().includes(q)
        const matchModel = v.makeModel.toLowerCase().includes(q)
        if (!matchReg && !matchDriver && !matchModel) return false
      }
      return true
    })
  }, [vehicles, statusFilter, typeFilter, searchQuery])

  // Export CSV
  const handleExportCsv = () => {
    if (filteredVehicles.length === 0) return
    const headers = ['Registration', 'Type', 'Make Model', 'Driver', 'Phone', 'Battery %', 'Range (km)', 'Usable Range (km)', 'Status', 'Last Charged']
    const rows = filteredVehicles.map((v) => [
      v.reg,
      v.type,
      `"${v.makeModel}"`,
      `"${v.driver}"`,
      `"${v.driverPhone}"`,
      v.batteryPercent,
      v.rangeKm,
      v.usableRangeKm,
      v.status,
      `"${v.lastCharged}"`,
    ])

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `ChargeBuddy_Fleet_Vehicles_${Date.now()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Exported ${filteredVehicles.length} vehicles to CSV.`,
      })
    }
  }

  // Confirm Set to Maintenance
  const handleConfirmMaintenance = () => {
    if (!maintenanceTarget) return
    setSettingMaintenance(true)
    setTimeout(() => {
      setSettingMaintenance(false)
      setVehicles((prev) =>
        prev.map((v) =>
          v.id === maintenanceTarget.id ? { ...v, status: 'Maintenance', currentRouteId: null } : v
        )
      )
      const targetReg = maintenanceTarget.reg
      setMaintenanceTarget(null)
      if (onShowToast) {
        onShowToast({
          type: 'info',
          message: `${targetReg} moved to Maintenance status. Excluded from route planning.`,
        })
      }
    }, 500)
  }

  const getStatusBadge = (status, isAtRisk) => {
    if (isAtRisk) {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#fbeae8', color: '#9B2C1F', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#9B2C1F' }} />
          At risk
        </span>
      )
    }
    switch (status) {
      case 'Ready':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#eaf5ee', color: '#2E7D4F', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
            Ready
          </span>
        )
      case 'On route':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#fdf4e7', color: '#9A5B00', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
            On route
          </span>
        )
      case 'Charging':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#fdf4e7', color: '#9A5B00', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#9A5B00', animation: 'pulse 1.5s infinite' }} />
            Charging
          </span>
        )
      case 'Maintenance':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#f3efea', color: '#6F665D', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
            Maintenance
          </span>
        )
      default:
        return <span>{status}</span>
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
            Fleet Vehicles
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
            {vehicles.length} electric delivery assets • Battery health & driver allocations
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={handleExportCsv}
            disabled={filteredVehicles.length === 0}
            style={{
              height: '38px',
              padding: '0 14px',
              background: '#ffffff',
              border: '1px solid #E4DED5',
              borderRadius: '6px',
              color: filteredVehicles.length === 0 ? '#b0a9a1' : '#1E1915',
              fontSize: '13px',
              fontWeight: 500,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: filteredVehicles.length === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            <Download size={15} /> Export CSV
          </button>

          <button
            onClick={() => router.push('/fleet/vehicles/new')}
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
              gap: '6px',
              cursor: 'pointer',
            }}
          >
            <Plus size={16} /> Add vehicle
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          flexWrap: 'wrap',
          alignItems: 'center',
          background: '#ffffff',
          padding: '12px 16px',
          borderRadius: '8px',
          border: '1px solid #E4DED5',
        }}
      >
        {/* Search */}
        <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
          <Search size={15} style={{ position: 'absolute', left: '10px', top: '10px', color: '#6F665D' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search registration, driver name, vehicle model…"
            style={{
              width: '100%',
              height: '34px',
              paddingLeft: '32px',
              paddingRight: '12px',
              background: '#F6F3EE',
              border: '1px solid #E4DED5',
              borderRadius: '6px',
              fontSize: '12px',
              color: '#1E1915',
              outline: 'none',
            }}
          />
        </div>

        {/* Status Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '12px', color: '#6F665D', fontWeight: 500 }}>Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              height: '34px',
              padding: '0 10px',
              background: '#F6F3EE',
              border: '1px solid #E4DED5',
              borderRadius: '6px',
              fontSize: '12px',
              color: '#1E1915',
            }}
          >
            <option value="ALL">All statuses</option>
            <option value="Ready">Ready</option>
            <option value="On route">On route</option>
            <option value="Charging">Charging</option>
            <option value="Maintenance">Maintenance</option>
          </select>
        </div>

        {/* Type Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '12px', color: '#6F665D', fontWeight: 500 }}>Type:</span>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            style={{
              height: '34px',
              padding: '0 10px',
              background: '#F6F3EE',
              border: '1px solid #E4DED5',
              borderRadius: '6px',
              fontSize: '12px',
              color: '#1E1915',
            }}
          >
            <option value="ALL">All types</option>
            <option value="Van">Electric Van</option>
            <option value="Bike">Electric Bike</option>
          </select>
        </div>
      </div>

      {/* Vehicles Table */}
      <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', overflow: 'hidden' }}>
        {filteredVehicles.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center' }}>
            <Truck size={36} style={{ color: '#b0a9a1', margin: '0 auto 10px' }} />
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>No vehicles found</h3>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '6px 0 0 0' }}>
              No vehicles match the selected filter criteria.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#FBF9F6', borderBottom: '1px solid #E4DED5', color: '#6F665D', fontSize: '12px', fontWeight: 600 }}>
                  <th style={{ padding: '12px 16px' }}>Registration</th>
                  <th style={{ padding: '12px 16px' }}>Type & Model</th>
                  <th style={{ padding: '12px 16px' }}>Driver</th>
                  <th style={{ padding: '12px 16px' }}>Battery %</th>
                  <th style={{ padding: '12px 16px' }}>Range Left</th>
                  <th style={{ padding: '12px 16px' }}>Status</th>
                  <th style={{ padding: '12px 16px' }}>Today's Route</th>
                  <th style={{ padding: '12px 16px' }}>Last Charged</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredVehicles.map((v) => (
                  <tr
                    key={v.id}
                    onClick={() => router.push(`/fleet/vehicles/${v.id}`)}
                    style={{ borderBottom: '1px solid #E4DED5', cursor: 'pointer', transition: 'background 0.15s ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#F6F3EE')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
                  >
                    <td style={{ padding: '14px 16px', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
                      {v.reg}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 500, color: '#1E1915' }}>{v.type}</div>
                      <div style={{ fontSize: '11px', color: '#6F665D' }}>{v.makeModel}</div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 500, color: '#1E1915' }}>{v.driver}</div>
                      <div style={{ fontSize: '11px', color: '#6F665D' }}>{v.driverPhone}</div>
                    </td>
                    <td style={{ padding: '14px 16px', minWidth: '130px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                        <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{v.batteryPercent}%</span>
                      </div>
                      <div style={{ width: '100%', height: '6px', background: '#F6F3EE', borderRadius: '3px', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${v.batteryPercent}%`,
                            height: '100%',
                            background: v.batteryPercent < 20 ? '#9B2C1F' : v.batteryPercent < 50 ? '#9A5B00' : '#2E7D4F',
                            borderRadius: '3px',
                          }}
                        />
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px', fontVariantNumeric: 'tabular-nums' }}>
                      <div style={{ fontWeight: 600, color: '#1E1915' }}>{v.rangeKm} km</div>
                      <div style={{ fontSize: '11px', color: '#6F665D' }}>{v.usableRangeKm} km usable</div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      {getStatusBadge(v.status, v.isAtRisk)}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 500, color: '#1E1915' }}>{v.currentRouteId || 'None'}</div>
                      <div style={{ fontSize: '11px', color: '#6F665D' }}>{v.stopsProgress}</div>
                    </td>
                    <td style={{ padding: '14px 16px', color: '#6F665D', fontSize: '12px' }}>
                      {v.lastCharged}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                      {v.status !== 'Maintenance' && (
                        <button
                          onClick={() => setMaintenanceTarget(v)}
                          style={{
                            padding: '4px 8px',
                            background: '#ffffff',
                            border: '1px solid #E4DED5',
                            borderRadius: '4px',
                            color: '#6F665D',
                            fontSize: '11px',
                            fontWeight: 500,
                            cursor: 'pointer',
                          }}
                          title="Set to maintenance"
                        >
                          Maintenance
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Set to Maintenance Confirmation Dialog */}
      {maintenanceTarget && (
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#9B2C1F' }}>
              <AlertTriangle size={20} />
              <h3 style={{ fontSize: '16px', fontWeight: 600, margin: 0 }}>
                Set {maintenanceTarget.reg} to Maintenance?
              </h3>
            </div>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '12px 0 16px 0', lineHeight: 1.5 }}>
              {maintenanceTarget.currentRouteId ? (
                <span>
                  <strong>Warning:</strong> This vehicle is currently assigned to route <strong>#{maintenanceTarget.currentRouteId}</strong>. Setting it to maintenance will de-allocate the route.
                </span>
              ) : (
                'This vehicle will be excluded from automated charging planning and route dispatch until set back to Ready.'
              )}
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setMaintenanceTarget(null)}
                disabled={settingMaintenance}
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
                onClick={handleConfirmMaintenance}
                disabled={settingMaintenance}
                style={{
                  height: '36px',
                  padding: '0 16px',
                  background: '#9B2C1F',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: settingMaintenance ? 'not-allowed' : 'pointer',
                }}
              >
                {settingMaintenance ? 'Updating…' : 'Confirm Maintenance'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

