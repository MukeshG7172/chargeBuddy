'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
  Route,
  Plus,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Copy,
  XCircle,
  AlertTriangle,
  Zap,
  Package,
} from 'lucide-react'
import { mockFleetRoutes, USE_MOCKS } from '@/src/mocks/fleet'

export default function FleetRoutesPage({ onShowToast }) {
  const router = useRouter()

  const [routes, setRoutes] = useState(mockFleetRoutes)
  const [selectedDate, setSelectedDate] = useState('2026-11-03')
  const [statusTab, setStatusTab] = useState('ALL') // 'ALL' | 'DRAFT' | 'PLANNED' | 'AT_RISK' | 'IN_PROGRESS' | 'COMPLETED'

  // Cancel dialog
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelling, setCancelling] = useState(false)

  // Filter routes
  const filteredRoutes = useMemo(() => {
    return routes.filter((r) => {
      if (statusTab === 'DRAFT' && r.status !== 'Draft') return false
      if (statusTab === 'PLANNED' && r.status !== 'Planned') return false
      if (statusTab === 'AT_RISK' && r.status !== 'At risk') return false
      if (statusTab === 'IN_PROGRESS' && r.status !== 'In progress') return false
      if (statusTab === 'COMPLETED' && r.status !== 'Completed') return false
      return true
    })
  }, [routes, statusTab])

  // Duplicate to tomorrow
  const handleDuplicateToTomorrow = (e, route) => {
    e.stopPropagation()
    const duplicated = {
      ...route,
      id: `RT-${Math.floor(600 + Math.random() * 300)}`,
      name: `${route.name} (Copy)`,
      date: '2026-11-04',
      status: 'Draft',
      stopsDelivered: 0,
      chargingPlanApplied: false,
    }

    setRoutes([duplicated, ...routes])

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Route #${route.id} duplicated to tomorrow (04 Nov 2026) as Draft.`,
      })
    }
  }

  // Confirm cancel route
  const handleConfirmCancel = () => {
    if (!cancelTarget) return
    setCancelling(true)
    setTimeout(() => {
      setCancelling(false)
      setRoutes((prev) =>
        prev.map((r) =>
          r.id === cancelTarget.id
            ? { ...r, status: 'Cancelled', chargingPlanApplied: false }
            : r
        )
      )
      const targetId = cancelTarget.id
      setCancelTarget(null)
      if (onShowToast) {
        onShowToast({
          type: 'info',
          message: `Route #${targetId} cancelled. Linked charging reservations have been released.`,
        })
      }
    }, 500)
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'At risk':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#fbeae8', color: '#9B2C1F', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#9B2C1F' }} />
            At risk
          </span>
        )
      case 'In progress':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#eaf5ee', color: '#2E7D4F', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
            In progress
          </span>
        )
      case 'Planned':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#fdf4e7', color: '#9A5B00', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
            Planned
          </span>
        )
      case 'Draft':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#f3efea', color: '#6F665D', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
            Draft
          </span>
        )
      case 'Completed':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#eaf5ee', color: '#2E7D4F', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
            Completed
          </span>
        )
      case 'Cancelled':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#f3efea', color: '#6F665D', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
            Cancelled
          </span>
        )
      default:
        return <span>{status}</span>
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Header & Date Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
            Delivery Routes
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
            Daily parcel dispatch runs • Waypoint sequencing and charging feasibility
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {/* Date Picker Switcher */}
          <div style={{ display: 'flex', alignItems: 'center', background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '6px', height: '38px', padding: '0 4px' }}>
            <button
              onClick={() => setSelectedDate('2026-11-02')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '6px', color: '#6F665D' }}
            >
              <ChevronLeft size={16} />
            </button>
            <span style={{ fontSize: '13px', fontWeight: 600, padding: '0 8px', color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
              Tuesday, 3 Nov 2026
            </span>
            <button
              onClick={() => setSelectedDate('2026-11-04')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '6px', color: '#6F665D' }}
            >
              <ChevronRight size={16} />
            </button>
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
              gap: '6px',
              cursor: 'pointer',
            }}
          >
            <Plus size={16} /> New route
          </button>
        </div>
      </div>

      {/* Status Tabs */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid #E4DED5', overflowX: 'auto' }}>
        {[
          { key: 'ALL', label: 'All routes', count: routes.length },
          { key: 'IN_PROGRESS', label: 'In progress', count: routes.filter((r) => r.status === 'In progress').length },
          { key: 'AT_RISK', label: 'At risk', count: routes.filter((r) => r.status === 'At risk').length },
          { key: 'PLANNED', label: 'Planned', count: routes.filter((r) => r.status === 'Planned').length },
          { key: 'DRAFT', label: 'Draft', count: routes.filter((r) => r.status === 'Draft').length },
        ].map((tab) => {
          const isCurrent = statusTab === tab.key
          return (
            <button
              key={tab.key}
              onClick={() => setStatusTab(tab.key)}
              style={{
                padding: '10px 16px',
                background: 'transparent',
                border: 'none',
                borderBottom: isCurrent ? '2px solid #3A271C' : '2px solid transparent',
                color: isCurrent ? '#1E1915' : '#6F665D',
                fontSize: '13px',
                fontWeight: isCurrent ? 600 : 500,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '-1px',
                whiteSpace: 'nowrap',
              }}
            >
              <span>{tab.label}</span>
              <span
                style={{
                  background: isCurrent ? '#3A271C' : '#E4DED5',
                  color: isCurrent ? '#ffffff' : '#6F665D',
                  padding: '1px 6px',
                  borderRadius: '10px',
                  fontSize: '11px',
                  fontWeight: 600,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {tab.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Routes Table */}
      <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#FBF9F6', borderBottom: '1px solid #E4DED5', color: '#6F665D', fontSize: '12px', fontWeight: 600 }}>
              <th style={{ padding: '12px 16px' }}>Route ID & Corridor</th>
              <th style={{ padding: '12px 16px' }}>Vehicle</th>
              <th style={{ padding: '12px 16px' }}>Driver</th>
              <th style={{ padding: '12px 16px' }}>Stops</th>
              <th style={{ padding: '12px 16px' }}>Parcels</th>
              <th style={{ padding: '12px 16px' }}>Distance</th>
              <th style={{ padding: '12px 16px' }}>Charging Needed</th>
              <th style={{ padding: '12px 16px' }}>Status</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredRoutes.map((r) => (
              <tr
                key={r.id}
                onClick={() => router.push(`/fleet/routes/${r.id}`)}
                style={{ borderBottom: '1px solid #E4DED5', cursor: 'pointer', transition: 'background 0.15s ease' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#F6F3EE')}
                onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
              >
                <td style={{ padding: '14px 16px' }}>
                  <div style={{ fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>#{r.id}</div>
                  <div style={{ fontSize: '11px', color: '#6F665D' }}>{r.name}</div>
                </td>
                <td style={{ padding: '14px 16px', fontWeight: 600, color: '#1E1915' }}>
                  {r.vehicleReg}
                </td>
                <td style={{ padding: '14px 16px', color: '#1E1915' }}>
                  {r.driverName}
                </td>
                <td style={{ padding: '14px 16px', fontVariantNumeric: 'tabular-nums' }}>
                  {r.stopsDelivered > 0 ? `${r.stopsDelivered} of ${r.stopsCount}` : `${r.stopsCount} stops`}
                </td>
                <td style={{ padding: '14px 16px', fontVariantNumeric: 'tabular-nums' }}>
                  {r.parcelsCount}
                </td>
                <td style={{ padding: '14px 16px', fontVariantNumeric: 'tabular-nums', fontWeight: 500 }}>
                  {r.distanceKm} km
                </td>
                <td style={{ padding: '14px 16px' }}>
                  {r.chargingNeeded === 'Yes' ? (
                    <span style={{ color: '#9B2C1F', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Zap size={13} /> Yes (Stop req)
                    </span>
                  ) : r.chargingNeeded === 'No' ? (
                    <span style={{ color: '#2E7D4F' }}>No (Direct)</span>
                  ) : (
                    <span style={{ color: '#6F665D' }}>Not checked</span>
                  )}
                </td>
                <td style={{ padding: '14px 16px' }}>
                  {getStatusBadge(r.status)}
                </td>
                <td style={{ padding: '14px 16px', textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                  <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                    <button
                      onClick={(e) => handleDuplicateToTomorrow(e, r)}
                      style={{
                        padding: '4px 8px',
                        background: '#ffffff',
                        border: '1px solid #E4DED5',
                        borderRadius: '4px',
                        color: '#6F665D',
                        fontSize: '11px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                      title="Duplicate to tomorrow"
                    >
                      <Copy size={12} /> Duplicate
                    </button>
                    {r.status !== 'Completed' && r.status !== 'Cancelled' && (
                      <button
                        onClick={() => setCancelTarget(r)}
                        style={{
                          padding: '4px 8px',
                          background: '#ffffff',
                          border: '1px solid #E4DED5',
                          borderRadius: '4px',
                          color: '#9B2C1F',
                          fontSize: '11px',
                          cursor: 'pointer',
                        }}
                        title="Cancel route"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Cancel Route Dialog */}
      {cancelTarget && (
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
                Cancel Route #{cancelTarget.id}?
              </h3>
            </div>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '12px 0 16px 0', lineHeight: 1.5 }}>
              Charging reservations and depot allocations for this route will also be cancelled. Affected community hosts will be notified immediately.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                disabled={cancelling}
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
                Keep route
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={cancelling}
                style={{
                  height: '36px',
                  padding: '0 16px',
                  background: '#9B2C1F',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: cancelling ? 'not-allowed' : 'pointer',
                }}
              >
                {cancelling ? 'Cancelling…' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

