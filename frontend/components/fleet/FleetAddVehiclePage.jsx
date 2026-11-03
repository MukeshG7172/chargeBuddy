'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Truck,
  ArrowLeft,
  Battery,
  Zap,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react'
import { mockFleetVehicles, USE_MOCKS } from '@/src/mocks/fleet'

export default function FleetAddVehiclePage({ onShowToast }) {
  const router = useRouter()

  // Form state
  const [reg, setReg] = useState('')
  const [type, setType] = useState('Van') // 'Van' | 'Bike'
  const [makeModel, setMakeModel] = useState('Tata Ace EV')
  const [driver, setDriver] = useState('')
  const [driverPhone, setDriverPhone] = useState('')
  const [batteryKwh, setBatteryKwh] = useState(21.3)
  const [efficiency, setEfficiency] = useState(5.5)
  const [maxChargeRate, setMaxChargeRate] = useState(22)
  const [connectorType, setConnectorType] = useState('CCS2')
  const [reservePercent, setReservePercent] = useState(10)

  // Validation & Submission
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [showDiscardDialog, setShowDiscardDialog] = useState(false)

  // Real-time calculated range preview
  const fullRangeKm = Math.round(batteryKwh * efficiency)
  const usableRangeKm = Math.round(batteryKwh * (1 - reservePercent / 100) * efficiency)

  // Validation
  const validateForm = () => {
    const errs = {}
    const cleanReg = reg.trim().toUpperCase()

    if (!cleanReg) {
      errs.reg = 'Registration number is required.'
    } else if (cleanReg.length < 6) {
      errs.reg = 'Invalid format (e.g. TN-09-EV-2041).'
    } else if (mockFleetVehicles.some((v) => v.reg.replace(/[-\s]/g, '') === cleanReg.replace(/[-\s]/g, ''))) {
      errs.reg = 'This registration already exists in your fleet.'
    }

    if (!makeModel.trim()) errs.makeModel = 'Make and model is required.'
    if (!driver.trim()) errs.driver = 'Driver name is required.'
    if (!driverPhone.trim()) errs.driverPhone = 'Driver phone number is required.'

    if (batteryKwh < 1 || batteryKwh > 200) errs.batteryKwh = 'Capacity must be between 1 and 200 kWh.'
    if (efficiency < 0.5 || efficiency > 10) errs.efficiency = 'Efficiency must be between 0.5 and 10 km/kWh.'
    if (maxChargeRate < 1 || maxChargeRate > 350) errs.maxChargeRate = 'Max rate must be between 1 and 350 kW.'

    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  // Handle Save
  const handleSave = (addAnother = false) => {
    if (!validateForm()) return

    setSubmitting(true)
    setTimeout(() => {
      setSubmitting(false)
      const newVehicle = {
        id: `v-${Date.now()}`,
        reg: reg.trim().toUpperCase(),
        type,
        makeModel,
        driver,
        driverPhone,
        batteryCapacityKwh: Number(batteryKwh),
        efficiencyKmPerKwh: Number(efficiency),
        maxChargeRateKw: Number(maxChargeRate),
        connectorType,
        reservePercent: Number(reservePercent),
        batteryPercent: 100,
        rangeKm: fullRangeKm,
        usableRangeKm,
        status: 'Ready',
        lat: 13.0067,
        lng: 80.2025,
        currentRouteId: null,
        stopsProgress: 'Standby at Hub',
        lastCharged: 'Just added',
        chargingHistory: [],
      }

      mockFleetVehicles.push(newVehicle)

      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: `Vehicle ${newVehicle.reg} successfully enrolled into fleet assets.`,
        })
      }

      if (addAnother) {
        setReg('')
        setDriver('')
        setDriverPhone('')
        setErrors({})
      } else {
        router.push(`/fleet/vehicles/${newVehicle.id}`)
      }
    }, 500)
  }

  const handleCancel = () => {
    if (reg.trim() || driver.trim()) {
      setShowDiscardDialog(true)
    } else {
      router.push('/fleet/vehicles')
    }
  }

  return (
    <div style={{ maxWidth: '840px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Back Button */}
      <div>
        <button
          onClick={handleCancel}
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
          <ArrowLeft size={16} /> Back to vehicles
        </button>
      </div>

      {/* Header */}
      <div>
        <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
          Add Fleet Vehicle
        </h1>
        <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
          Register an electric delivery van or bike into automated range feasibility calculations.
        </p>
      </div>

      {/* Live Calculated Range Card */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #E4DED5',
          padding: '18px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ fontSize: '12px', color: '#6F665D', fontWeight: 600, textTransform: 'uppercase' }}>
            Calculated Dispatch Telemetry
          </div>
          <div style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', marginTop: '4px' }}>
            Full-charge range: <span style={{ color: '#2E7D4F' }}>~{fullRangeKm} km</span> • Usable with {reservePercent}% reserve: <span style={{ color: '#3A271C' }}>~{usableRangeKm} km</span>
          </div>
          <div style={{ fontSize: '12px', color: '#6F665D', marginTop: '2px' }}>
            Routes exceeding {usableRangeKm} km will automatically receive automated charging stops.
          </div>
        </div>

        <div
          style={{
            background: '#F6F3EE',
            padding: '8px 14px',
            borderRadius: '6px',
            border: '1px solid #E4DED5',
            fontSize: '12px',
            fontWeight: 600,
            color: '#3A271C',
          }}
        >
          {type.toUpperCase()} • {connectorType}
        </div>
      </div>

      {/* Form Card */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #E4DED5',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        {/* Group 1: Identity */}
        <div>
          <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: '0 0 16px 0' }}>
            Vehicle & Driver Identity
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                Registration Number (RTO)
              </label>
              <input
                type="text"
                value={reg}
                onChange={(e) => setReg(e.target.value.toUpperCase())}
                placeholder="e.g. TN-09-EV-2041"
                style={{
                  width: '100%',
                  height: '38px',
                  padding: '0 12px',
                  background: '#F6F3EE',
                  border: errors.reg ? '1px solid #9B2C1F' : '1px solid #E4DED5',
                  borderRadius: '6px',
                  fontSize: '13px',
                  color: '#1E1915',
                  outline: 'none',
                }}
              />
              {errors.reg && <div style={{ fontSize: '11px', color: '#9B2C1F', marginTop: '4px' }}>{errors.reg}</div>}
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                Vehicle Classification
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setType('Van')
                    setMakeModel('Tata Ace EV')
                    setBatteryKwh(21.3)
                    setEfficiency(5.5)
                  }}
                  style={{
                    flex: 1,
                    height: '38px',
                    borderRadius: '6px',
                    border: '1px solid #E4DED5',
                    background: type === 'Van' ? '#3A271C' : '#F6F3EE',
                    color: type === 'Van' ? '#ffffff' : '#1E1915',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Delivery Van
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setType('Bike')
                    setMakeModel('Euler HiLoad EV')
                    setBatteryKwh(12.4)
                    setEfficiency(9.0)
                  }}
                  style={{
                    flex: 1,
                    height: '38px',
                    borderRadius: '6px',
                    border: '1px solid #E4DED5',
                    background: type === 'Bike' ? '#3A271C' : '#F6F3EE',
                    color: type === 'Bike' ? '#ffffff' : '#1E1915',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Electric 3W / Bike
                </button>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '16px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                Make & Model
              </label>
              <input
                type="text"
                value={makeModel}
                onChange={(e) => setMakeModel(e.target.value)}
                placeholder="e.g. Tata Ace EV / Mahindra Zor"
                style={{
                  width: '100%',
                  height: '38px',
                  padding: '0 12px',
                  background: '#F6F3EE',
                  border: errors.makeModel ? '1px solid #9B2C1F' : '1px solid #E4DED5',
                  borderRadius: '6px',
                  fontSize: '13px',
                  color: '#1E1915',
                  outline: 'none',
                }}
              />
              {errors.makeModel && <div style={{ fontSize: '11px', color: '#9B2C1F', marginTop: '4px' }}>{errors.makeModel}</div>}
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                Assigned Primary Driver
              </label>
              <input
                type="text"
                value={driver}
                onChange={(e) => setDriver(e.target.value)}
                placeholder="e.g. Ravi Kumar"
                style={{
                  width: '100%',
                  height: '38px',
                  padding: '0 12px',
                  background: '#F6F3EE',
                  border: errors.driver ? '1px solid #9B2C1F' : '1px solid #E4DED5',
                  borderRadius: '6px',
                  fontSize: '13px',
                  color: '#1E1915',
                  outline: 'none',
                }}
              />
              {errors.driver && <div style={{ fontSize: '11px', color: '#9B2C1F', marginTop: '4px' }}>{errors.driver}</div>}
            </div>
          </div>

          <div style={{ marginTop: '16px', width: '50%', paddingRight: '8px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
              Driver Phone Number (SMS dispatch alerts)
            </label>
            <input
              type="text"
              value={driverPhone}
              onChange={(e) => setDriverPhone(e.target.value)}
              placeholder="e.g. +91 98401 22891"
              style={{
                width: '100%',
                height: '38px',
                padding: '0 12px',
                background: '#F6F3EE',
                border: errors.driverPhone ? '1px solid #9B2C1F' : '1px solid #E4DED5',
                borderRadius: '6px',
                fontSize: '13px',
                color: '#1E1915',
                outline: 'none',
              }}
            />
            {errors.driverPhone && <div style={{ fontSize: '11px', color: '#9B2C1F', marginTop: '4px' }}>{errors.driverPhone}</div>}
          </div>
        </div>

        <div style={{ height: '1px', background: '#E4DED5' }} />

        {/* Group 2: Battery & Charging Parameters */}
        <div>
          <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: '0 0 16px 0' }}>
            Battery & Charging Technical Specs
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                Battery Pack (kWh)
              </label>
              <input
                type="number"
                step="0.1"
                min="1"
                max="200"
                value={batteryKwh}
                onChange={(e) => setBatteryKwh(Number(e.target.value))}
                style={{
                  width: '100%',
                  height: '38px',
                  padding: '0 12px',
                  background: '#F6F3EE',
                  border: errors.batteryKwh ? '1px solid #9B2C1F' : '1px solid #E4DED5',
                  borderRadius: '6px',
                  fontSize: '13px',
                  color: '#1E1915',
                  outline: 'none',
                }}
              />
              {errors.batteryKwh && <div style={{ fontSize: '11px', color: '#9B2C1F', marginTop: '4px' }}>{errors.batteryKwh}</div>}
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                Real Efficiency (km / kWh)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.5"
                max="10"
                value={efficiency}
                onChange={(e) => setEfficiency(Number(e.target.value))}
                style={{
                  width: '100%',
                  height: '38px',
                  padding: '0 12px',
                  background: '#F6F3EE',
                  border: errors.efficiency ? '1px solid #9B2C1F' : '1px solid #E4DED5',
                  borderRadius: '6px',
                  fontSize: '13px',
                  color: '#1E1915',
                  outline: 'none',
                }}
              />
              {errors.efficiency && <div style={{ fontSize: '11px', color: '#9B2C1F', marginTop: '4px' }}>{errors.efficiency}</div>}
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                Max Charge Rate (kW)
              </label>
              <input
                type="number"
                min="1"
                max="350"
                value={maxChargeRate}
                onChange={(e) => setMaxChargeRate(Number(e.target.value))}
                style={{
                  width: '100%',
                  height: '38px',
                  padding: '0 12px',
                  background: '#F6F3EE',
                  border: errors.maxChargeRate ? '1px solid #9B2C1F' : '1px solid #E4DED5',
                  borderRadius: '6px',
                  fontSize: '13px',
                  color: '#1E1915',
                  outline: 'none',
                }}
              />
              {errors.maxChargeRate && <div style={{ fontSize: '11px', color: '#9B2C1F', marginTop: '4px' }}>{errors.maxChargeRate}</div>}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '16px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                Inlet Connector Standard
              </label>
              <select
                value={connectorType}
                onChange={(e) => setConnectorType(e.target.value)}
                style={{
                  width: '100%',
                  height: '38px',
                  padding: '0 12px',
                  background: '#F6F3EE',
                  border: '1px solid #E4DED5',
                  borderRadius: '6px',
                  fontSize: '13px',
                  color: '#1E1915',
                }}
              >
                <option value="CCS2">CCS2 (DC Fast & AC)</option>
                <option value="Type 2">Type 2 (AC European)</option>
                <option value="CHAdeMO">CHAdeMO</option>
                <option value="3-Pin">16A 3-Pin Industrial AC</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                Emergency Reserve Buffer % (Default 10%)
              </label>
              <input
                type="number"
                min="5"
                max="30"
                value={reservePercent}
                onChange={(e) => setReservePercent(Number(e.target.value))}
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
                }}
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '8px' }}>
          <button
            type="button"
            onClick={handleCancel}
            disabled={submitting}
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
            Cancel
          </button>

          <button
            type="button"
            onClick={() => handleSave(true)}
            disabled={submitting}
            style={{
              height: '38px',
              padding: '0 16px',
              background: '#ffffff',
              border: '1px solid #3A271C',
              borderRadius: '6px',
              color: '#3A271C',
              fontSize: '13px',
              fontWeight: 600,
              cursor: submitting ? 'not-allowed' : 'pointer',
            }}
          >
            {submitting ? 'Saving…' : 'Save and add another'}
          </button>

          <button
            type="button"
            onClick={() => handleSave(false)}
            disabled={submitting}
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
            {submitting ? 'Enrolling…' : 'Save vehicle'}
          </button>
        </div>
      </div>

      {/* Discard Dialog */}
      {showDiscardDialog && (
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
              Discard this vehicle?
            </h3>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '0 0 20px 0', lineHeight: 1.5 }}>
              The entered registration and specifications will be lost.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowDiscardDialog(false)}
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
                Continue editing
              </button>
              <button
                type="button"
                onClick={() => router.push('/fleet/vehicles')}
                style={{
                  height: '36px',
                  padding: '0 16px',
                  background: '#9B2C1F',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

