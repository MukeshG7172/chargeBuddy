'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import {
  Route,
  ArrowLeft,
  Zap,
  Play,
  XCircle,
  Clock,
  Package,
  Truck,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  ExternalLink,
} from 'lucide-react'
import {
  mockFleetRoutes,
  mockFleetManifestSample,
  mockChargingPlanAtRisk,
  USE_MOCKS,
} from '@/src/mocks/fleet'

const DynamicRouteMap = dynamic(() => import('@/components/map/OpenStreetMap'), {
  ssr: false,
  loading: () => <div style={{ height: '360px', background: '#e8e4dc', borderRadius: '8px' }} />,
})

export default function FleetRouteDetailPage({ routeId, onShowToast }) {
  const router = useRouter()

  const [route, setRoute] = useState(() => {
    return mockFleetRoutes.find((r) => r.id === routeId) || mockFleetRoutes[0]
  })

  const [manifest, setManifest] = useState(mockFleetManifestSample)
  const [showStartDialog, setShowStartDialog] = useState(false)
  const [starting, setStarting] = useState(false)
  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  // Start Route handler
  const handleStartRoute = () => {
    setStarting(true)
    setTimeout(() => {
      setStarting(false)
      setShowStartDialog(false)
      setRoute({ ...route, status: 'In progress', stopsDelivered: 1 })
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: `Route #${route.id} started. Dispatch push notification sent to ${route.driverName}.`,
        })
      }
    }, 500)
  }

  // Cancel Route handler
  const handleCancelRoute = () => {
    setCancelling(true)
    setTimeout(() => {
      setCancelling(false)
      setShowCancelDialog(false)
      setRoute({ ...route, status: 'Cancelled', chargingPlanApplied: false })
      if (onShowToast) {
        onShowToast({
          type: 'info',
          message: `Route #${route.id} has been cancelled and vehicle unassigned.`,
        })
      }
    }, 500)
  }

  return (
    <div style={{ maxWidth: '1120px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Back button */}
      <div>
        <button
          onClick={() => router.push('/fleet/routes')}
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
          <ArrowLeft size={16} /> Back to all routes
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
              Route #{route.id}
            </h1>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                padding: '3px 8px',
                borderRadius: '4px',
                background:
                  route.status === 'At risk'
                    ? '#fbeae8'
                    : route.status === 'In progress'
                    ? '#eaf5ee'
                    : route.status === 'Planned'
                    ? '#fdf4e7'
                    : '#f3efea',
                color:
                  route.status === 'At risk'
                    ? '#9B2C1F'
                    : route.status === 'In progress'
                    ? '#2E7D4F'
                    : route.status === 'Planned'
                    ? '#9A5B00'
                    : '#6F665D',
              }}
            >
              {route.status}
            </span>
          </div>

          <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
            {route.name} • {route.date} • Vehicle: <strong>{route.vehicleReg}</strong> (Driver: {route.driverName})
          </p>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            onClick={() => router.push(`/fleet/routes/${route.id}/plan`)}
            style={{
              height: '38px',
              padding: '0 16px',
              background: '#3A271C',
              border: 'none',
              borderRadius: '6px',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
            }}
          >
            <Zap size={15} style={{ color: '#F0A500' }} /> Check charging plan
          </button>

          {route.status === 'Planned' && (
            <button
              onClick={() => setShowStartDialog(true)}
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
              <Play size={15} /> Start route
            </button>
          )}

          {route.status !== 'Completed' && route.status !== 'Cancelled' && (
            <button
              onClick={() => setShowCancelDialog(true)}
              style={{
                height: '38px',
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
              Cancel route
            </button>
          )}
        </div>
      </div>

      {/* Totals Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '14px' }}>
        <div style={{ background: '#ffffff', padding: '14px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '11px', color: '#6F665D', textTransform: 'uppercase' }}>Total Waypoints</div>
          <div style={{ fontSize: '20px', fontWeight: 600, color: '#1E1915', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>
            {route.stopsCount} stops
          </div>
          <div style={{ fontSize: '11px', color: '#2E7D4F', marginTop: '2px' }}>
            {route.stopsDelivered} delivered
          </div>
        </div>

        <div style={{ background: '#ffffff', padding: '14px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '11px', color: '#6F665D', textTransform: 'uppercase' }}>Manifest Parcels</div>
          <div style={{ fontSize: '20px', fontWeight: 600, color: '#1E1915', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>
            {route.parcelsCount} units
          </div>
          <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '2px' }}>Standard cartons</div>
        </div>

        <div style={{ background: '#ffffff', padding: '14px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '11px', color: '#6F665D', textTransform: 'uppercase' }}>Driving Distance</div>
          <div style={{ fontSize: '20px', fontWeight: 600, color: '#1E1915', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>
            {route.distanceKm} km
          </div>
          <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '2px' }}>Optimised TSP loop</div>
        </div>

        <div style={{ background: '#ffffff', padding: '14px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '11px', color: '#6F665D', textTransform: 'uppercase' }}>Estimated Duration</div>
          <div style={{ fontSize: '20px', fontWeight: 600, color: '#1E1915', marginTop: '2px' }}>
            {route.estimatedDuration}
          </div>
          <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '2px' }}>
            {route.departureTime} → {route.returnTime}
          </div>
        </div>

        <div style={{ background: '#ffffff', padding: '14px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '11px', color: '#6F665D', textTransform: 'uppercase' }}>Mid-Route Charging</div>
          <div style={{ fontSize: '20px', fontWeight: 600, color: route.chargingNeeded === 'Yes' ? '#9B2C1F' : '#2E7D4F', marginTop: '2px' }}>
            {route.chargingNeeded === 'Yes' ? '1 Stop Needed' : 'Direct (0 Stops)'}
          </div>
          <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '2px' }}>
            {route.chargingStopInfo ? `Cost: ₹${route.chargingStopInfo.cost.toFixed(2)}` : 'Depot overnight sufficient'}
          </div>
        </div>
      </div>

      {/* Charging Plan Summary Card if route has charging info */}
      {route.chargingStopInfo && (
        <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '18px 22px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Zap size={18} style={{ color: '#F0A500' }} />
              <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                Scheduled Charging Stop: {route.chargingStopInfo.chargerName}
              </h3>
            </div>
            <span style={{ fontSize: '11px', fontWeight: 600, color: '#2E7D4F', background: '#eaf5ee', padding: '2px 8px', borderRadius: '4px' }}>
              {route.chargingStopInfo.slotStatus}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '24px', marginTop: '12px', fontSize: '13px', color: '#6F665D' }}>
            <div>Charge window: <strong style={{ color: '#1E1915' }}>{route.chargingStopInfo.durationMins} minutes</strong></div>
            <div>Battery boost: <strong style={{ color: '#2E7D4F' }}>{route.chargingStopInfo.chargeFrom}% → {route.chargingStopInfo.chargeTo}%</strong></div>
            <div>Reserved tariff: <strong style={{ color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>₹{route.chargingStopInfo.cost.toFixed(2)}</strong></div>
          </div>
        </div>
      )}

      {/* Map & Manifest Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px', alignItems: 'start' }}>
        {/* Manifest Table */}
        <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid #E4DED5' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              Waypoint Manifest ({manifest.length} Stops)
            </h3>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
            <thead>
              <tr style={{ background: '#FBF9F6', borderBottom: '1px solid #E4DED5', color: '#6F665D' }}>
                <th style={{ padding: '8px 14px' }}>#</th>
                <th style={{ padding: '8px 14px' }}>Address</th>
                <th style={{ padding: '8px 14px' }}>Parcels</th>
                <th style={{ padding: '8px 14px' }}>Time</th>
                <th style={{ padding: '8px 14px' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {manifest.map((s) => (
                <tr key={s.stopNo} style={{ borderBottom: '1px solid #E4DED5' }}>
                  <td style={{ padding: '10px 14px', fontWeight: 600, color: '#1E1915' }}>{s.stopNo}</td>
                  <td style={{ padding: '10px 14px', color: '#1E1915' }}>{s.address}</td>
                  <td style={{ padding: '10px 14px', fontVariantNumeric: 'tabular-nums' }}>{s.parcels}</td>
                  <td style={{ padding: '10px 14px', color: '#6F665D' }}>{s.windowStart} - {s.windowEnd}</td>
                  <td style={{ padding: '10px 14px' }}>
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 600,
                        padding: '2px 6px',
                        borderRadius: '4px',
                        background: s.status === 'Delivered' ? '#eaf5ee' : '#f3efea',
                        color: s.status === 'Delivered' ? '#2E7D4F' : '#6F665D',
                      }}
                    >
                      {s.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Route Map Card */}
        <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid #E4DED5' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              Corridor Map & Stops
            </h3>
          </div>
          <div style={{ height: '420px' }}>
            <DynamicRouteMap fleet={true} />
          </div>
        </div>
      </div>

      {/* Start Route Confirmation Dialog */}
      {showStartDialog && (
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
              Start Route #{route.id}?
            </h3>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '0 0 20px 0', lineHeight: 1.5 }}>
              This will transition the route status to <strong>In progress</strong> and send the delivery manifest directly to driver <strong>{route.driverName}</strong>'s mobile terminal.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowStartDialog(false)}
                disabled={starting}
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
                onClick={handleStartRoute}
                disabled={starting}
                style={{
                  height: '36px',
                  padding: '0 18px',
                  background: '#F0A500',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#1E1915',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: starting ? 'not-allowed' : 'pointer',
                }}
              >
                {starting ? 'Starting…' : 'Confirm & Start'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Route Dialog */}
      {showCancelDialog && (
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
                Cancel Route #{route.id}?
              </h3>
            </div>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '12px 0 20px 0', lineHeight: 1.5 }}>
              Charging bookings for this route will also be cancelled and the assigned vehicle will return to Ready standby.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowCancelDialog(false)}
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
                onClick={handleCancelRoute}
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

