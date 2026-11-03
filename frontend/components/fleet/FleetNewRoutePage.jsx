'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import {
  Route,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Upload,
  FileSpreadsheet,
  Download,
  Trash2,
  RotateCcw,
  Sparkles,
  MapPin,
  Clock,
  Package,
} from 'lucide-react'
import {
  mockFleetVehicles,
  mockFleetManifestSample,
  mockFleetCompany,
  USE_MOCKS,
} from '@/src/mocks/fleet'

const DynamicStopPickerMap = dynamic(() => import('@/components/map/LocationPickerMap'), {
  ssr: false,
  loading: () => <div style={{ height: '240px', background: '#e8e4dc', borderRadius: '6px' }} />,
})

export default function FleetNewRoutePage({ onShowToast }) {
  const router = useRouter()

  const [step, setStep] = useState(1) // 1: Details, 2: Stops, 3: Review

  // Step 1: Details state
  const [routeDate, setRouteDate] = useState('2026-11-03')
  const [selectedVehicleId, setSelectedVehicleId] = useState(
    mockFleetVehicles.find((v) => v.status === 'Ready')?.id || 'v4'
  )
  const selectedVehicle = mockFleetVehicles.find((v) => v.id === selectedVehicleId)
  const [driverName, setDriverName] = useState(selectedVehicle?.driver || 'Divya Murugan')
  const [startTime, setStartTime] = useState('08:30')
  const [depotStart, setDepotStart] = useState('Guindy Industrial Depot Hub')

  // Step 2: Stops state
  const [stopsTab, setStopsTab] = useState('MANUAL') // 'MANUAL' | 'CSV' | 'MAP'
  const [manifestStops, setManifestStops] = useState(mockFleetManifestSample)
  const [lastRemovedStop, setLastRemovedStop] = useState(null)

  // Manual stop input fields
  const [manualAddress, setManualAddress] = useState('Porur Junction, Mount-Poonamallee Rd')
  const [manualLat, setManualLat] = useState(13.0382)
  const [manualLng, setManualLng] = useState(80.1565)
  const [manualParcels, setManualParcels] = useState(4)
  const [manualWindowStart, setManualWindowStart] = useState('11:00')
  const [manualWindowEnd, setManualWindowEnd] = useState('12:00')

  // CSV Preview & Validation state
  const [csvPreviewRows, setCsvPreviewRows] = useState(null)
  const [showOptimiseConfirm, setShowOptimiseConfirm] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Total metrics
  const totalStops = manifestStops.length
  const totalParcels = manifestStops.reduce((acc, s) => acc + Number(s.parcels || 0), 0)
  const estimatedDistanceKm = Math.round(totalStops * 2.8 + 12) // Realistic distance model
  const usableVehicleRange = selectedVehicle?.usableRangeKm || 120
  const isLikelyFeasible = estimatedDistanceKm <= usableVehicleRange

  // Add Manual Stop
  const handleAddManualStop = (e) => {
    e.preventDefault()
    if (!manualAddress.trim()) return

    const newStop = {
      stopNo: manifestStops.length + 1,
      address: manualAddress.trim(),
      lat: manualLat,
      lng: manualLng,
      parcels: Number(manualParcels) || 1,
      windowStart: manualWindowStart,
      windowEnd: manualWindowEnd,
      status: 'Pending',
    }

    setManifestStops([...manifestStops, newStop])
    setManualAddress('')

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Stop #${newStop.stopNo} added to manifest.`,
      })
    }
  }

  // Remove Stop with Undo
  const handleRemoveStop = (stopNo) => {
    const target = manifestStops.find((s) => s.stopNo === stopNo)
    setLastRemovedStop(target)
    setManifestStops(manifestStops.filter((s) => s.stopNo !== stopNo))

    if (onShowToast) {
      onShowToast({
        type: 'info',
        message: `Stop #${stopNo} removed. Click Undo to restore.`,
      })
    }
  }

  // Restore Removed Stop
  const handleUndoRemove = () => {
    if (!lastRemovedStop) return
    setManifestStops([...manifestStops, lastRemovedStop])
    setLastRemovedStop(null)
  }

  // Simulate CSV File Parse
  const handleCsvFileUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Sample parsed rows with 3 deliberately bad rows as requested in Part 6
    const parsed = [
      { stopNo: 1, address: 'Anna Salai Express Stop', lat: 13.0604, lng: 80.2496, parcels: 4, windowStart: '09:00', windowEnd: '10:00', valid: true },
      { stopNo: 2, address: 'Nungambakkam High Rd', lat: 13.0585, lng: 80.2420, parcels: 2, windowStart: '10:00', windowEnd: '10:45', valid: true },
      { stopNo: 3, address: 'Missing Coordinates Hub', lat: null, lng: null, parcels: 3, windowStart: '11:00', windowEnd: '12:00', valid: false, error: 'Missing latitude & longitude' },
      { stopNo: 4, address: 'Negative Parcel Anomaly', lat: 13.0850, lng: 80.2100, parcels: -5, windowStart: '12:00', windowEnd: '13:00', valid: false, error: 'Parcels must be positive number' },
      { stopNo: 5, address: 'Out of Bounds GPS', lat: 95.1200, lng: 190.200, parcels: 2, windowStart: '13:00', windowEnd: '14:00', valid: false, error: 'Latitude out of range (-90 to +90)' },
    ]

    setCsvPreviewRows(parsed)
  }

  // Import only valid CSV rows
  const handleImportValidCsvRows = () => {
    if (!csvPreviewRows) return
    const validOnly = csvPreviewRows.filter((r) => r.valid).map((r, idx) => ({
      ...r,
      stopNo: manifestStops.length + idx + 1,
      status: 'Pending',
    }))

    setManifestStops([...manifestStops, ...validOnly])
    setCsvPreviewRows(null)

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Imported ${validOnly.length} valid stops into route manifest.`,
      })
    }
  }

  // Optimise Stop Order
  const handleApplyOptimisedOrder = () => {
    setShowOptimiseConfirm(false)
    // Reverse order to simulate traveling salesman shortest-distance result
    setManifestStops([...manifestStops].reverse().map((s, idx) => ({ ...s, stopNo: idx + 1 })))

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: 'Stop order optimised using nearest-neighbour routing. Saved ~9.4 km deadhead mileage!',
      })
    }
  }

  // Save Route as Draft or Create
  const handleSaveRoute = (checkCharging = false) => {
    setSubmitting(true)
    setTimeout(() => {
      setSubmitting(false)
      const createdId = `RT-${Math.floor(520 + Math.random() * 80)}`
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: `Route #${createdId} created with ${totalStops} stops (${totalParcels} parcels).`,
        })
      }
      if (checkCharging) {
        router.push(`/fleet/routes/${createdId}/plan`)
      } else {
        router.push(`/fleet/routes/${createdId}`)
      }
    }, 600)
  }

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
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
          <ArrowLeft size={16} /> Back to routes
        </button>
      </div>

      {/* Header & Slim Stepper */}
      <div>
        <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
          Create Daily Delivery Route
        </h1>
        <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 16px 0' }}>
          3-step dispatch wizard: vehicle allocation, waypoint manifest, and automated energy feasibility.
        </p>

        {/* Stepper Bar */}
        <div style={{ display: 'flex', borderBottom: '1px solid #E4DED5', gap: '24px' }}>
          {[
            { num: 1, label: '1. Vehicle & Dispatch Details' },
            { num: 2, label: `2. Waypoint Manifest (${totalStops} stops)` },
            { num: 3, label: '3. Range Review & Feasibility' },
          ].map((stg) => {
            const isCurrent = step === stg.num
            const isCompleted = step > stg.num
            return (
              <button
                key={stg.num}
                onClick={() => setStep(stg.num)}
                style={{
                  padding: '12px 0',
                  background: 'none',
                  border: 'none',
                  borderBottom: isCurrent ? '2px solid #3A271C' : '2px solid transparent',
                  color: isCurrent ? '#1E1915' : isCompleted ? '#2E7D4F' : '#6F665D',
                  fontSize: '13px',
                  fontWeight: isCurrent ? 600 : 500,
                  cursor: 'pointer',
                  marginBottom: '-1px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                {isCompleted && <CheckCircle2 size={14} />}
                <span>{stg.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* STEP 1: Details */}
      {step === 1 && (
        <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
            Dispatch Details & Vehicle Selection
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                Delivery Date
              </label>
              <input
                type="date"
                value={routeDate}
                onChange={(e) => setRouteDate(e.target.value)}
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
                Depot Departure Time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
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

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
              Select Ready Electric Asset (Filtered to Standby with 10% Reserve Range)
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              {mockFleetVehicles
                .filter((v) => v.status === 'Ready')
                .map((v) => (
                  <label
                    key={v.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 14px',
                      borderRadius: '6px',
                      border: selectedVehicleId === v.id ? '2px solid #3A271C' : '1px solid #E4DED5',
                      background: selectedVehicleId === v.id ? '#F6F3EE' : '#ffffff',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <input
                        type="radio"
                        name="readyVehicle"
                        value={v.id}
                        checked={selectedVehicleId === v.id}
                        onChange={() => {
                          setSelectedVehicleId(v.id)
                          setDriverName(v.driver)
                        }}
                      />
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 600, color: '#1E1915' }}>{v.reg}</div>
                        <div style={{ fontSize: '11px', color: '#6F665D' }}>{v.makeModel} • Driver: {v.driver}</div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '12px', fontWeight: 600, color: '#2E7D4F' }}>{v.usableRangeKm} km</span>
                      <div style={{ fontSize: '10px', color: '#6F665D' }}>usable range</div>
                    </div>
                  </label>
                ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                Driver Name (Prefilled)
              </label>
              <input
                type="text"
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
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
                Start Location (Depot Hub)
              </label>
              <select
                value={depotStart}
                onChange={(e) => setDepotStart(e.target.value)}
                style={{
                  width: '100%',
                  height: '38px',
                  padding: '0 12px',
                  background: '#F6F3EE',
                  border: '1px solid #E4DED5',
                  borderRadius: '6px',
                  fontSize: '13px',
                }}
              >
                <option value="Guindy Industrial Depot Hub">Guindy Industrial Depot Hub (Bay 1)</option>
                <option value="Tambaram Satellite Hub">Tambaram Satellite Hub</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
            <button
              type="button"
              onClick={() => setStep(2)}
              style={{
                height: '38px',
                padding: '0 20px',
                background: '#F0A500',
                border: 'none',
                borderRadius: '6px',
                color: '#1E1915',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Next: Add Waypoint Stops →
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Stops */}
      {step === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Method selector tabs */}
          <div style={{ display: 'flex', gap: '8px', background: '#ffffff', padding: '12px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
            <button
              onClick={() => setStopsTab('MANUAL')}
              style={{
                padding: '8px 16px',
                borderRadius: '6px',
                border: '1px solid #E4DED5',
                background: stopsTab === 'MANUAL' ? '#3A271C' : '#ffffff',
                color: stopsTab === 'MANUAL' ? '#ffffff' : '#1E1915',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Manual Stop Entry
            </button>
            <button
              onClick={() => setStopsTab('CSV')}
              style={{
                padding: '8px 16px',
                borderRadius: '6px',
                border: '1px solid #E4DED5',
                background: stopsTab === 'CSV' ? '#3A271C' : '#ffffff',
                color: stopsTab === 'CSV' ? '#ffffff' : '#1E1915',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              CSV Manifest Upload
            </button>
          </div>

          {/* Manual Input Form */}
          {stopsTab === 'MANUAL' && (
            <form onSubmit={handleAddManualStop} style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                Add Waypoint Stop
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '11px', color: '#6F665D', display: 'block', marginBottom: '4px' }}>Delivery Address</label>
                  <input
                    type="text"
                    value={manualAddress}
                    onChange={(e) => setManualAddress(e.target.value)}
                    placeholder="Enter locality / street"
                    style={{ width: '100%', height: '36px', padding: '0 10px', background: '#F6F3EE', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '12px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#6F665D', display: 'block', marginBottom: '4px' }}>Parcels</label>
                  <input
                    type="number"
                    min="1"
                    value={manualParcels}
                    onChange={(e) => setManualParcels(e.target.value)}
                    style={{ width: '100%', height: '36px', padding: '0 10px', background: '#F6F3EE', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '12px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#6F665D', display: 'block', marginBottom: '4px' }}>Window Start</label>
                  <input
                    type="time"
                    value={manualWindowStart}
                    onChange={(e) => setManualWindowStart(e.target.value)}
                    style={{ width: '100%', height: '36px', padding: '0 10px', background: '#F6F3EE', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '12px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#6F665D', display: 'block', marginBottom: '4px' }}>Window End</label>
                  <input
                    type="time"
                    value={manualWindowEnd}
                    onChange={(e) => setManualWindowEnd(e.target.value)}
                    style={{ width: '100%', height: '36px', padding: '0 10px', background: '#F6F3EE', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '12px' }}
                  />
                </div>
              </div>

              <button
                type="submit"
                style={{
                  height: '36px',
                  alignSelf: 'flex-start',
                  padding: '0 16px',
                  background: '#3A271C',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                + Add Stop to Manifest
              </button>
            </form>
          )}

          {/* CSV Upload */}
          {stopsTab === 'CSV' && (
            <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                    Bulk Manifest CSV Upload
                  </h4>
                  <p style={{ fontSize: '12px', color: '#6F665D', margin: '2px 0 0 0' }}>
                    Required columns: <code>stop_no, address, lat, lng, parcels, window_start, window_end</code>
                  </p>
                </div>

                <a
                  href="data:text/csv;charset=utf-8,stop_no,address,lat,lng,parcels,window_start,window_end%0A1,Anna%20Salai,13.0604,80.2496,3,09:00,10:00"
                  download="ChargeBuddy_Manifest_Template.csv"
                  style={{
                    height: '34px',
                    padding: '0 12px',
                    borderRadius: '6px',
                    border: '1px solid #E4DED5',
                    background: '#ffffff',
                    color: '#1E1915',
                    fontSize: '12px',
                    fontWeight: 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    textDecoration: 'none',
                  }}
                >
                  <Download size={14} /> Download template
                </a>
              </div>

              <input
                type="file"
                accept=".csv"
                onChange={handleCsvFileUpload}
                style={{ fontSize: '12px', color: '#6F665D' }}
              />

              {/* CSV Preview with row-level validation errors */}
              {csvPreviewRows && (
                <div style={{ background: '#F6F3EE', borderRadius: '6px', padding: '14px', border: '1px solid #E4DED5' }}>
                  <div style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '8px' }}>
                    CSV Ingestion Validation Preview ({csvPreviewRows.filter((r) => r.valid).length} valid, {csvPreviewRows.filter((r) => !r.valid).length} errors)
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {csvPreviewRows.map((row) => (
                      <div
                        key={row.stopNo}
                        style={{
                          padding: '8px 10px',
                          borderRadius: '4px',
                          border: row.valid ? '1px solid #c7e6d1' : '1px solid #fecaca',
                          background: row.valid ? '#eaf5ee' : '#fbeae8',
                          fontSize: '11px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <div>
                          <strong>Stop #{row.stopNo}:</strong> {row.address} ({row.parcels} parcels)
                        </div>
                        {row.valid ? (
                          <span style={{ color: '#2E7D4F', fontWeight: 600 }}>✓ Valid</span>
                        ) : (
                          <span style={{ color: '#9B2C1F', fontWeight: 600 }}>✗ {row.error}</span>
                        )}
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                    <button
                      type="button"
                      onClick={handleImportValidCsvRows}
                      style={{
                        padding: '6px 12px',
                        background: '#3A271C',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Import valid rows only ({csvPreviewRows.filter((r) => r.valid).length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setCsvPreviewRows(null)}
                      style={{
                        padding: '6px 12px',
                        background: '#ffffff',
                        border: '1px solid #E4DED5',
                        borderRadius: '4px',
                        fontSize: '11px',
                        cursor: 'pointer',
                      }}
                    >
                      Fix and re-upload
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Current Manifest Table */}
          <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #E4DED5', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                  Route Manifest ({totalStops} waypoints • {totalParcels} parcels)
                </h4>
                <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '2px' }}>
                  Est. driving distance: <strong>~{estimatedDistanceKm} km</strong>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowOptimiseConfirm(true)}
                style={{
                  height: '32px',
                  padding: '0 12px',
                  background: '#ffffff',
                  border: '1px solid #E4DED5',
                  borderRadius: '6px',
                  color: '#3A271C',
                  fontSize: '12px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                }}
              >
                <Sparkles size={13} style={{ color: '#F0A500' }} /> Optimise stop order
              </button>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
              <thead>
                <tr style={{ background: '#FBF9F6', borderBottom: '1px solid #E4DED5', color: '#6F665D' }}>
                  <th style={{ padding: '8px 14px' }}>#</th>
                  <th style={{ padding: '8px 14px' }}>Address</th>
                  <th style={{ padding: '8px 14px' }}>Parcels</th>
                  <th style={{ padding: '8px 14px' }}>Time Window</th>
                  <th style={{ padding: '8px 14px', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {manifestStops.map((stg) => (
                  <tr key={stg.stopNo} style={{ borderBottom: '1px solid #E4DED5' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: '#1E1915' }}>{stg.stopNo}</td>
                    <td style={{ padding: '10px 14px', color: '#1E1915' }}>{stg.address}</td>
                    <td style={{ padding: '10px 14px', fontVariantNumeric: 'tabular-nums' }}>{stg.parcels}</td>
                    <td style={{ padding: '10px 14px', color: '#6F665D' }}>{stg.windowStart} - {stg.windowEnd}</td>
                    <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                      <button
                        onClick={() => handleRemoveStop(stg.stopNo)}
                        style={{ background: 'none', border: 'none', color: '#9B2C1F', cursor: 'pointer', padding: '2px' }}
                        title="Remove stop"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Stepper Navigation */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px' }}>
            <button
              type="button"
              onClick={() => setStep(1)}
              style={{
                height: '38px',
                padding: '0 16px',
                background: '#ffffff',
                border: '1px solid #E4DED5',
                borderRadius: '6px',
                color: '#1E1915',
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              ← Back
            </button>

            <button
              type="button"
              onClick={() => setStep(3)}
              disabled={manifestStops.length === 0}
              style={{
                height: '38px',
                padding: '0 20px',
                background: '#F0A500',
                border: 'none',
                borderRadius: '6px',
                color: '#1E1915',
                fontSize: '13px',
                fontWeight: 600,
                cursor: manifestStops.length === 0 ? 'not-allowed' : 'pointer',
                opacity: manifestStops.length === 0 ? 0.5 : 1,
              }}
            >
              Next: Range Review & Feasibility →
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Review */}
      {step === 3 && (
        <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
            Dispatch Feasibility Review
          </h3>

          {/* Feasibility Alert Banner */}
          <div
            style={{
              padding: '16px',
              borderRadius: '6px',
              border: isLikelyFeasible ? '1px solid #c7e6d1' : '1px solid #fad9a6',
              background: isLikelyFeasible ? '#eaf5ee' : '#fdf4e7',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            {isLikelyFeasible ? (
              <CheckCircle2 size={24} style={{ color: '#2E7D4F' }} />
            ) : (
              <AlertTriangle size={24} style={{ color: '#9A5B00' }} />
            )}
            <div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: isLikelyFeasible ? '#2E7D4F' : '#9A5B00' }}>
                {isLikelyFeasible
                  ? `Feasible: This route is about ${estimatedDistanceKm} km. Vehicle usable range is ${usableVehicleRange} km.`
                  : `Charging Needed: Route distance (~${estimatedDistanceKm} km) exceeds vehicle usable range (${usableVehicleRange} km).`}
              </div>
              <div style={{ fontSize: '12px', color: '#6F665D', marginTop: '2px' }}>
                {isLikelyFeasible
                  ? 'No mid-route charging stop is needed. Van will return to depot with safe reserve SoC.'
                  : 'ChargeBuddy can automatically insert 1 optimal charging stop at a depot or neighbourhood charger.'}
              </div>
            </div>
          </div>

          {/* Route Summary Details */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '13px' }}>
            <div>
              <span style={{ color: '#6F665D' }}>Allocated Vehicle:</span>
              <div style={{ fontWeight: 600, color: '#1E1915', marginTop: '2px' }}>
                {selectedVehicle?.reg} ({selectedVehicle?.makeModel})
              </div>
            </div>
            <div>
              <span style={{ color: '#6F665D' }}>Primary Driver:</span>
              <div style={{ fontWeight: 600, color: '#1E1915', marginTop: '2px' }}>{driverName}</div>
            </div>
            <div>
              <span style={{ color: '#6F665D' }}>Dispatch Departure:</span>
              <div style={{ fontWeight: 600, color: '#1E1915', marginTop: '2px' }}>
                {routeDate} at {startTime} ({depotStart})
              </div>
            </div>
            <div>
              <span style={{ color: '#6F665D' }}>Manifest Scope:</span>
              <div style={{ fontWeight: 600, color: '#1E1915', marginTop: '2px' }}>
                {totalStops} waypoints • {totalParcels} parcels out
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '16px' }}>
            <button
              type="button"
              onClick={() => setStep(2)}
              style={{
                height: '38px',
                padding: '0 16px',
                background: '#ffffff',
                border: '1px solid #E4DED5',
                borderRadius: '6px',
                color: '#1E1915',
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              ← Back to Stops
            </button>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSaveRoute(false)}
                style={{
                  height: '38px',
                  padding: '0 16px',
                  background: '#ffffff',
                  border: '1px solid #E4DED5',
                  borderRadius: '6px',
                  color: '#1E1915',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: submitting ? 'not-allowed' : 'pointer',
                }}
              >
                Save as draft
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSaveRoute(true)}
                style={{
                  height: '38px',
                  padding: '0 20px',
                  background: '#F0A500',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#1E1915',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  opacity: submitting ? 0.6 : 1,
                }}
              >
                {submitting ? 'Creating…' : 'Create route and check charging →'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Optimise Order Confirmation Dialog */}
      {showOptimiseConfirm && (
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#3A271C' }}>
              <Sparkles size={20} style={{ color: '#F0A500' }} />
              <h3 style={{ fontSize: '16px', fontWeight: 600, margin: 0 }}>Apply Optimised Stop Order?</h3>
            </div>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '12px 0 20px 0', lineHeight: 1.5 }}>
              ChargeBuddy's TSP heuristic has re-sequenced the {totalStops} waypoints to minimize traffic corridors.
              <br />
              <strong>Estimated savings: 9.4 km and 35 minutes driving time.</strong>
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowOptimiseConfirm(false)}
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
                Keep current order
              </button>
              <button
                type="button"
                onClick={handleApplyOptimisedOrder}
                style={{
                  height: '36px',
                  padding: '0 16px',
                  background: '#3A271C',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Apply this order
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

