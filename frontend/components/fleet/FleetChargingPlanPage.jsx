'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import {
  Zap,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Check,
  Clock,
  Battery,
  MapPin,
  Sliders,
  DollarSign,
  AlertOctagon,
} from 'lucide-react'
import {
  mockChargingPlanAtRisk,
  mockFleetRoutes,
  mockFleetVehicles,
  mockCommunityChargersNearby,
  USE_MOCKS,
} from '@/src/mocks/fleet'

const DynamicPlanMap = dynamic(() => import('@/components/map/OpenStreetMap'), {
  ssr: false,
  loading: () => <div style={{ height: '300px', background: '#e8e4dc', borderRadius: '6px' }} />,
})

export default function FleetChargingPlanPage({ routeId, onShowToast }) {
  const router = useRouter()

  const [plan, setPlan] = useState(mockChargingPlanAtRisk)
  const [isUpToDate, setIsUpToDate] = useState(true)
  const [recomputing, setRecomputing] = useState(false)

  // Plan parameters
  const [startSoc, setStartSoc] = useState(plan.vehicleStartSoc)
  const [reserveSoc, setReserveSoc] = useState(plan.vehicleReserveSoc)
  const [targetSoc, setTargetSoc] = useState(80)
  const [preferDepot, setPreferDepot] = useState(true)
  const [avoidPeak, setAvoidPeak] = useState(true)
  const [maxDetourKm, setMaxDetourKm] = useState(3.5)

  // Dialogs
  const [showApplyDialog, setShowApplyDialog] = useState(false)
  const [applying, setApplying] = useState(false)
  const [simulatedSlotFailure, setSimulatedSlotFailure] = useState(false)
  const [showAltChargerDialog, setShowAltChargerDialog] = useState(false)

  // Handle setting adjustment
  const handleSettingChange = (setter, val) => {
    setter(val)
    setIsUpToDate(false)
  }

  // Recompute plan
  const handleRecompute = () => {
    setRecomputing(true)
    setTimeout(() => {
      setRecomputing(false)
      setIsUpToDate(true)
      setPlan({
        ...plan,
        vehicleStartSoc: startSoc,
        vehicleReserveSoc: reserveSoc,
      })
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: 'Charging plan recalculated based on updated SoC and reserve limits.',
        })
      }
    }, 600)
  }

  // Apply plan
  const handleConfirmApply = () => {
    setApplying(true)
    setTimeout(() => {
      setApplying(false)
      setShowApplyDialog(false)

      if (simulatedSlotFailure) {
        if (onShowToast) {
          onShowToast({
            type: 'error',
            message: 'Booking failed: Stop 1 was just taken by another vehicle. Please re-plan.',
          })
        }
        return
      }

      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: `Charging plan applied! 1 stop reserved at ${plan.suggestedStop.chargerName}. Route is now Planned.`,
        })
      }
      router.push(`/fleet/routes/${routeId}`)
    }, 700)
  }

  return (
    <div style={{ maxWidth: '1120px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Back button */}
      <div>
        <button
          onClick={() => router.push(`/fleet/routes/${routeId}`)}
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
          <ArrowLeft size={16} /> Back to route #{routeId}
        </button>
      </div>

      {/* Header Verdict Banner */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #fad9a6',
          padding: '20px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '50%',
              background: '#fdf4e7',
              border: '1px solid #fad9a6',
              display: 'grid',
              placeItems: 'center',
              color: '#9A5B00',
            }}
          >
            <Zap size={22} />
          </div>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#9A5B00', textTransform: 'uppercase' }}>
              Range Feasibility Verdict
            </div>
            <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#1E1915', margin: '2px 0 0 0' }}>
              {plan.verdictText}
            </h2>
            <p style={{ fontSize: '12px', color: '#6F665D', margin: '2px 0 0 0' }}>
              Vehicle {plan.vehicleReg} starts at {startSoc}% SoC with 118 km route distance.
            </p>
          </div>
        </div>

        {/* Top actions */}
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => router.push(`/fleet/routes/${routeId}`)}
            style={{
              height: '38px',
              padding: '0 14px',
              background: '#ffffff',
              border: '1px solid #E4DED5',
              borderRadius: '6px',
              color: '#1E1915',
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            Save as draft plan
          </button>

          <button
            onClick={() => setShowApplyDialog(true)}
            disabled={!isUpToDate}
            style={{
              height: '38px',
              padding: '0 20px',
              background: '#F0A500',
              border: 'none',
              borderRadius: '6px',
              color: '#1E1915',
              fontSize: '13px',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: !isUpToDate ? 'not-allowed' : 'pointer',
              opacity: !isUpToDate ? 0.5 : 1,
            }}
          >
            <Check size={16} /> Apply charging plan
          </button>
        </div>
      </div>

      {!isUpToDate && (
        <div style={{ padding: '10px 16px', background: '#fdf4e7', border: '1px solid #fad9a6', borderRadius: '6px', fontSize: '12px', color: '#9A5B00', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Parameters changed. Press "Recompute" to recalculate timeline and SoC arrivals.</span>
          <button
            onClick={handleRecompute}
            disabled={recomputing}
            style={{
              padding: '4px 10px',
              background: '#3A271C',
              color: '#ffffff',
              border: 'none',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {recomputing ? 'Computing…' : 'Recompute'}
          </button>
        </div>
      )}

      {/* Main Grid: Left Plan Timeline, Right Settings & Map */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '20px', alignItems: 'start' }}>
        {/* Left Column: Plan Timeline */}
        <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
            Optimised Dispatch & Charging Timeline
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', position: 'relative' }}>
            {/* 1. Depot Departure */}
            <div style={{ display: 'flex', gap: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#3A271C' }} />
                <div style={{ width: '2px', flex: 1, background: '#E4DED5', margin: '4px 0' }} />
              </div>
              <div style={{ paddingBottom: '12px' }}>
                <div style={{ fontSize: '12px', color: '#6F665D' }}>08:30 AM</div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915' }}>Depot Departure (Guindy Hub)</div>
                <div style={{ fontSize: '12px', color: '#6F665D' }}>Starting battery: <strong>{startSoc}% SoC</strong></div>
              </div>
            </div>

            {/* 2. Stops Group 1 to 9 */}
            <div style={{ display: 'flex', gap: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#2E7D4F' }} />
                <div style={{ width: '2px', flex: 1, background: '#E4DED5', margin: '4px 0' }} />
              </div>
              <div style={{ paddingBottom: '12px' }}>
                <div style={{ fontSize: '12px', color: '#6F665D' }}>08:30 - 11:30 AM</div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915' }}>Waypoints 1 to 9 Delivered (Mount Rd, T. Nagar)</div>
                <div style={{ fontSize: '12px', color: '#6F665D' }}>Battery drains from {startSoc}% → 14% SoC</div>
              </div>
            </div>

            {/* 3. Mid-Route Charging Stop (Highlighted Card) */}
            <div style={{ display: 'flex', gap: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: '16px', height: '16px', borderRadius: '50%', background: '#F0A500', display: 'grid', placeItems: 'center', color: '#1E1915', fontSize: '10px', fontWeight: 800 }}>⚡</div>
                <div style={{ width: '2px', flex: 1, background: '#E4DED5', margin: '4px 0' }} />
              </div>
              <div style={{ flex: 1, background: '#F6F3EE', padding: '16px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '11px', fontWeight: 600, color: '#3A271C', background: '#E4DED5', padding: '2px 6px', borderRadius: '4px' }}>
                    PRIMARY CHARGING STOP
                  </span>
                  <button
                    onClick={() => setShowAltChargerDialog(true)}
                    style={{ background: 'none', border: 'none', color: '#3A271C', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Change charger →
                  </button>
                </div>

                <div style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', marginTop: '6px' }}>
                  {plan.suggestedStop.chargerName}
                </div>
                <div style={{ fontSize: '12px', color: '#6F665D', marginTop: '2px' }}>
                  {plan.suggestedStop.address} • {plan.suggestedStop.arrivalTime} - {plan.suggestedStop.departureTime}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginTop: '12px', fontSize: '12px' }}>
                  <div>
                    <span style={{ color: '#6F665D' }}>Charge Window:</span>
                    <div style={{ fontWeight: 600, color: '#1E1915' }}>{plan.suggestedStop.durationMins} mins</div>
                  </div>
                  <div>
                    <span style={{ color: '#6F665D' }}>Battery Target:</span>
                    <div style={{ fontWeight: 600, color: '#2E7D4F' }}>{plan.suggestedStop.chargeFromSoc}% → {plan.suggestedStop.chargeToSoc}%</div>
                  </div>
                  <div>
                    <span style={{ color: '#6F665D' }}>Cost:</span>
                    <div style={{ fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>₹{plan.suggestedStop.costInr.toFixed(2)}</div>
                  </div>
                </div>

                {/* Backup Charger Preview */}
                <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid #E4DED5', fontSize: '11px', color: '#6F665D' }}>
                  <strong>Failover Backup:</strong> {plan.suggestedStop.backupCharger.chargerName} (+{plan.suggestedStop.backupCharger.distanceDetourKm} km detour)
                </div>
              </div>
            </div>

            {/* 4. Stops Group 10 to 45 */}
            <div style={{ display: 'flex', gap: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#2E7D4F' }} />
                <div style={{ width: '2px', flex: 1, background: '#E4DED5', margin: '4px 0' }} />
              </div>
              <div style={{ paddingBottom: '12px' }}>
                <div style={{ fontSize: '12px', color: '#6F665D' }}>12:30 - 16:45 PM</div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915' }}>Remaining Stops 10 to 45 Delivered</div>
                <div style={{ fontSize: '12px', color: '#6F665D' }}>Smooth delivery runs powered by charged 80% pack</div>
              </div>
            </div>

            {/* 5. Depot Return */}
            <div style={{ display: 'flex', gap: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#3A271C' }} />
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#6F665D' }}>17:00 PM</div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915' }}>Return to Guindy Hub</div>
                <div style={{ fontSize: '12px', color: '#2E7D4F', fontWeight: 600 }}>Safe Arrival Battery: 24% SoC (above {reserveSoc}% reserve)</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Settings & Mini Map */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Plan Settings Card */}
          <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              Optimization Heuristic Controls
            </h4>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '11px', color: '#6F665D', display: 'block', marginBottom: '4px' }}>Start Battery %</label>
                <input
                  type="number"
                  min="10"
                  max="100"
                  value={startSoc}
                  onChange={(e) => handleSettingChange(setStartSoc, Number(e.target.value))}
                  style={{ width: '100%', height: '34px', padding: '0 8px', background: '#F6F3EE', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '12px' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', color: '#6F665D', display: 'block', marginBottom: '4px' }}>Charge Target %</label>
                <input
                  type="number"
                  min="50"
                  max="100"
                  value={targetSoc}
                  onChange={(e) => handleSettingChange(setTargetSoc, Number(e.target.value))}
                  style={{ width: '100%', height: '34px', padding: '0 8px', background: '#F6F3EE', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '12px' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={preferDepot}
                  onChange={(e) => handleSettingChange(setPreferDepot, e.target.checked)}
                />
                <span>Prefer private depot chargers first</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={avoidPeak}
                  onChange={(e) => handleSettingChange(setAvoidPeak, e.target.checked)}
                />
                <span>Avoid peak grid hours (18:00 - 22:00)</span>
              </label>
            </div>

            <button
              onClick={handleRecompute}
              disabled={recomputing}
              style={{
                height: '36px',
                background: '#3A271C',
                border: 'none',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                marginTop: '6px',
              }}
            >
              <RotateCcw size={14} className={recomputing ? 'animate-spin' : ''} />
              {recomputing ? 'Recomputing…' : 'Recompute Plan'}
            </button>
          </div>

          {/* Map Preview */}
          <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', overflow: 'hidden' }}>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid #E4DED5' }}>
              <h4 style={{ fontSize: '13px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                Corridor & Charger Pin
              </h4>
            </div>
            <div style={{ height: '240px' }}>
              <DynamicPlanMap fleet={true} />
            </div>
          </div>
        </div>
      </div>

      {/* Apply Plan Confirmation Dialog */}
      {showApplyDialog && (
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
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', margin: '0 0 8px 0' }}>
              Apply Automated Charging Plan?
            </h3>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '0 0 16px 0', lineHeight: 1.5 }}>
              This will book all scheduled charging slots in one transaction:
            </p>

            <div style={{ background: '#F6F3EE', padding: '12px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '12px', marginBottom: '16px' }}>
              <div style={{ fontWeight: 600, color: '#1E1915' }}>
                1. {plan.suggestedStop.chargerName}
              </div>
              <div style={{ color: '#6F665D', marginTop: '2px' }}>
                Time: {plan.suggestedStop.arrivalTime} - {plan.suggestedStop.departureTime} (35 mins) • Tariff: ₹{plan.suggestedStop.costInr.toFixed(2)}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowApplyDialog(false)}
                disabled={applying}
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
                onClick={handleConfirmApply}
                disabled={applying}
                style={{
                  height: '36px',
                  padding: '0 18px',
                  background: '#F0A500',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#1E1915',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: applying ? 'not-allowed' : 'pointer',
                  opacity: applying ? 0.6 : 1,
                }}
              >
                {applying ? 'Reserving Slots…' : 'Confirm & Book Slots'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Choose Another Charger Modal */}
      {showAltChargerDialog && (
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
              maxWidth: '500px',
              width: '100%',
              border: '1px solid #E4DED5',
            }}
          >
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', margin: '0 0 8px 0' }}>
              Select Alternative Charger
            </h3>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '0 0 16px 0' }}>
              Choose another charging station along the route corridor:
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
              {mockCommunityChargersNearby.map((c) => (
                <div
                  key={c.id}
                  onClick={() => {
                    setPlan({
                      ...plan,
                      suggestedStop: {
                        ...plan.suggestedStop,
                        chargerId: c.id,
                        chargerName: c.name,
                        address: c.address,
                        costInr: c.pricePerKwh * 14.1,
                      },
                    })
                    setShowAltChargerDialog(false)
                  }}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '6px',
                    border: '1px solid #E4DED5',
                    background: '#ffffff',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#1E1915' }}>{c.name}</div>
                    <div style={{ fontSize: '11px', color: '#6F665D' }}>{c.address} • {c.powerKw} kW ({c.connector})</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '12px', fontWeight: 600, color: '#2E7D4F' }}>₹{c.pricePerKwh}/kWh</div>
                    <div style={{ fontSize: '11px', color: '#6F665D' }}>{c.distanceKm} km detour</div>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowAltChargerDialog(false)}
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
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

