  'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import {
  ShieldCheck,
  Zap,
  Clock,
  KeyRound,
  TrendingUp,
  CreditCard,
  Star,
  CheckCircle2,
  AlertTriangle,
  PlusCircle,
  ArrowRight,
  Sliders,
  DollarSign,
  X,
  Loader2,
  Navigation,
  MapPin,
} from 'lucide-react'
import { hostSections } from '@/data/mockHost'
import { useAuth } from '@/context/AuthContext'
import { apiGet, apiPost } from '@/lib/api'

const DynamicLocationPicker = dynamic(() => import('@/components/map/LocationPickerMap'), {
  ssr: false,
  loading: () => (
    <div
      style={{
        height: '220px',
        background: '#e8e4dc',
        borderRadius: '10px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#6b625c',
        fontSize: '12px',
        fontWeight: 'bold',
      }}
    >
      Loading interactive map pin picker…
    </div>
  ),
})

export default function HostView({ section = 'kyc' }) {
  const router = useRouter()
  const { user } = useAuth()
  const data = hostSections[section] || hostSections.kyc
  const [inputPin, setInputPin] = useState('')
  const [pinValidationResult, setPinValidationResult] = useState(null)

  // Live host chargers
  const [liveChargers, setLiveChargers] = useState(data.chargers || [])
  const [loadingChargers, setLoadingChargers] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [submittingCharger, setSubmittingCharger] = useState(false)
  const [addChargerError, setAddChargerError] = useState('')
  const [addChargerSuccess, setAddChargerSuccess] = useState('')

  // New charger form state
  const [newCharger, setNewCharger] = useState({
    title: '',
    address: 'Kundrathur, Chennai',
    latitude: 12.9972,
    longitude: 80.0965,
    connectorType: 'TYPE_2',
    powerOutputKw: 7.4,
    pricingModel: 'PER_KWH',
    pricePerKwh: 12.50,
    accessInstructions: 'Driveway parking, ring bell on arrival',
    enableQuietHours: false,
  })

  // Load host chargers from backend
  const loadHostChargers = async () => {
    try {
      setLoadingChargers(true)
      const res = await apiGet('/chargers/my-listings')
      if (res && res.data && Array.isArray(res.data) && res.data.length > 0) {
        const mapped = res.data.map((c) => ({
          name: c.title,
          type: `${c.connectorType === 'CCS_2' ? 'CCS2 Fast DC' : 'Type 2 AC'} (${c.powerOutputKw} kW)`,
          access: c.accessInstructions || c.address,
          status: c.status === 'AVAILABLE' ? 'Online & Available' : c.status,
          rate: c.pricePerKwh ? `₹${c.pricePerKwh} / kWh` : `₹${c.pricePerHour} / hr`,
          raw: c,
        }))
        setLiveChargers(mapped)
      }
    } catch (err) {
      console.warn('Host chargers endpoint unreachable, retaining current list:', err.message)
    } finally {
      setLoadingChargers(false)
    }
  }

  useEffect(() => {
    if (section === 'add-charger') {
      loadHostChargers()
    }
  }, [section])

  const handleCreateCharger = async (e) => {
    e.preventDefault()
    setSubmittingCharger(true)
    setAddChargerError('')
    setAddChargerSuccess('')

    try {
      const payload = {
        title: newCharger.title.trim(),
        address: newCharger.address.trim(),
        latitude: parseFloat(newCharger.latitude),
        longitude: parseFloat(newCharger.longitude),
        connectorType: newCharger.connectorType,
        powerOutputKw: parseFloat(newCharger.powerOutputKw),
        pricingModel: newCharger.pricingModel,
        pricePerKwh: parseFloat(newCharger.pricePerKwh),
        accessInstructions: newCharger.accessInstructions,
        slots: [
          { dayOfWeek: 1, startTime: '06:00', endTime: '22:00' },
          { dayOfWeek: 2, startTime: '06:00', endTime: '22:00' },
          { dayOfWeek: 3, startTime: '06:00', endTime: '22:00' },
          { dayOfWeek: 4, startTime: '06:00', endTime: '22:00' },
          { dayOfWeek: 5, startTime: '06:00', endTime: '22:00' },
          { dayOfWeek: 6, startTime: '06:00', endTime: '22:00' },
          { dayOfWeek: 7, startTime: '06:00', endTime: '22:00' },
        ],
        quietHours: newCharger.enableQuietHours
          ? [
              { dayOfWeek: 1, quietStart: '22:00', quietEnd: '06:00', reason: 'Residential quiet hours' },
              { dayOfWeek: 2, quietStart: '22:00', quietEnd: '06:00', reason: 'Residential quiet hours' },
              { dayOfWeek: 3, quietStart: '22:00', quietEnd: '06:00', reason: 'Residential quiet hours' },
              { dayOfWeek: 4, quietStart: '22:00', quietEnd: '06:00', reason: 'Residential quiet hours' },
              { dayOfWeek: 5, quietStart: '22:00', quietEnd: '06:00', reason: 'Residential quiet hours' },
              { dayOfWeek: 6, quietStart: '22:00', quietEnd: '06:00', reason: 'Residential quiet hours' },
              { dayOfWeek: 7, quietStart: '22:00', quietEnd: '06:00', reason: 'Residential quiet hours' },
            ]
          : [],
      }

      await apiPost('/chargers', payload)
      setAddChargerSuccess('Charger registered successfully on the ChargeBuddy network!')
      setTimeout(() => {
        setShowAddModal(false)
        setAddChargerSuccess('')
        loadHostChargers()
      }, 1200)
    } catch (err) {
      setAddChargerError(err.message || 'Failed to register charger.')
    } finally {
      setSubmittingCharger(false)
    }
  }

  const handleVerifyCode = (e) => {
    e.preventDefault()
    if (inputPin === '482917') {
      setPinValidationResult({
        success: true,
        message: 'Code 482917 Validated! Driver Ravi Kumar (Tata Nexon EV) confirmed. Power relay unlocked for 1 hour.',
      })
    } else {
      setPinValidationResult({
        success: false,
        message: 'Invalid code. Please verify the 6-digit handshake OTP with the arriving driver.',
      })
    }
  }

  return (
    <div className="section-container">
      {/* Hero Header */}
      <div className="section-hero">
        <div className="hero-eyebrow-row">
          <span className="hero-eyebrow host">{data.eyebrow}</span>
          <span className="hero-role-tag host">Host Portal</span>
        </div>
        <h1>{data.title}</h1>
        <p className="hero-description">{data.description}</p>
      </div>

      {/* Metrics Row */}
      <div className="stat-pills-row">
        {data.metrics.map(([val, label]) => (
          <div key={label} className="stat-pill host">
            <strong>{val}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>

      {/* Dynamic Sub-View Content */}
      {section === 'kyc' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <div className="flex-between" style={{ marginBottom: '16px' }}>
              <h3>Verified Host Documentation</h3>
              <span className="status-pill active">{data.statusBadge}</span>
            </div>
            <div className="data-table-vertical">
              {data.details.map((item) => (
                <div key={item.label} className="data-row-vertical">
                  <div>
                    <span className="label-dim">{item.label}</span>
                    <strong className="block-val">{item.value}</strong>
                  </div>
                  <span className="badge-verified">
                    <CheckCircle2 size={12} />
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'add-charger' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <div className="flex-between" style={{ marginBottom: '18px' }}>
              <div>
                <h3>Registered Charging Hardware</h3>
                {loadingChargers && <small className="text-muted">Syncing with live network…</small>}
              </div>
              <button
                type="button"
                className="btn-primary-action host"
                onClick={() => setShowAddModal(true)}
              >
                <PlusCircle size={14} />
                <span>+ Add New Charger</span>
              </button>
            </div>

            <div className="chargers-list">
              {liveChargers.map((ch, idx) => (
                <div key={ch.name + idx} className="charger-list-item">
                  <div className="charger-icon-badge">
                    <Zap size={20} />
                  </div>
                  <div className="charger-content">
                    <h4>{ch.name}</h4>
                    <p className="text-muted">{ch.type} · {ch.access}</p>
                    <span className="rate-text">{ch.rate}</span>
                  </div>
                  <span className="status-pill active">{ch.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Add Charger Modal */}
      {showAddModal && (
        <div className="cb-modal-backdrop" onClick={() => !submittingCharger && setShowAddModal(false)}>
          <div
            className="cb-modal-card"
            style={{ maxWidth: '600px', maxHeight: '92vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex-between" style={{ marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="cb-brand-badge" style={{ background: '#0d9488' }}>
                  <Zap size={16} color="#fff" />
                </span>
                <h2 style={{ fontSize: '18px', fontWeight: '800', color: '#1f1b18' }}>List a New Charger</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                disabled={submittingCharger}
                style={{ background: 'none', border: 0, cursor: 'pointer', color: '#8c827a' }}
              >
                <X size={20} />
              </button>
            </div>

            {addChargerError && (
              <div className="cb-auth-error-banner">
                <AlertTriangle size={15} />
                <span>{addChargerError}</span>
              </div>
            )}

            {addChargerSuccess && (
              <div style={{
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                color: '#15803d',
                padding: '10px 14px',
                borderRadius: '8px',
                fontSize: '13px',
                marginBottom: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <CheckCircle2 size={16} />
                <span>{addChargerSuccess}</span>
              </div>
            )}

            <form onSubmit={handleCreateCharger}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px', color: '#574d46' }}>
                    Charger Title / Node Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kundrathur Fast Wallbox"
                    value={newCharger.title}
                    onChange={(e) => setNewCharger({ ...newCharger, title: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1.5px solid #ded9d3',
                      fontSize: '13px'
                    }}
                  />
                </div>

                {/* 📍 Interactive Map Location Picker (Leaflet / OpenStreetMap) */}
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '6px', color: '#574d46' }}>
                    Pin Location on Map or Use Live GPS
                  </label>
                  <DynamicLocationPicker
                    initialLat={newCharger.latitude}
                    initialLng={newCharger.longitude}
                    onLocationChange={({ lat, lng, address }) => {
                      setNewCharger((prev) => ({
                        ...prev,
                        latitude: lat,
                        longitude: lng,
                        ...(address ? { address } : {}),
                      }))
                    }}
                  />
                </div>

                {/* Lat & Lng Inputs (Synced with Map Pin) */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px', color: '#574d46' }}>
                      Latitude (°N)
                    </label>
                    <input
                      type="number"
                      step="0.000001"
                      required
                      value={newCharger.latitude}
                      onChange={(e) => setNewCharger({ ...newCharger, latitude: parseFloat(e.target.value) || 0 })}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1.5px solid #ded9d3',
                        fontSize: '13px'
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px', color: '#574d46' }}>
                      Longitude (°E)
                    </label>
                    <input
                      type="number"
                      step="0.000001"
                      required
                      value={newCharger.longitude}
                      onChange={(e) => setNewCharger({ ...newCharger, longitude: parseFloat(e.target.value) || 0 })}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1.5px solid #ded9d3',
                        fontSize: '13px'
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px', color: '#574d46' }}>
                    Physical Address (Auto-filled from Map or Custom)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 15 Main Road, Kundrathur, Chennai"
                    value={newCharger.address}
                    onChange={(e) => setNewCharger({ ...newCharger, address: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1.5px solid #ded9d3',
                      fontSize: '13px'
                    }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px', color: '#574d46' }}>
                      Socket Connector
                    </label>
                    <select
                      value={newCharger.connectorType}
                      onChange={(e) => setNewCharger({ ...newCharger, connectorType: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1.5px solid #ded9d3',
                        fontSize: '13px',
                        background: '#fff'
                      }}
                    >
                      <option value="TYPE_2">Type 2 AC Wallbox</option>
                      <option value="CCS_2">CCS 2 Fast DC</option>
                      <option value="BHARAT_AC001">Bharat AC-001</option>
                      <option value="BHARAT_DC001">Bharat DC-001</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px', color: '#574d46' }}>
                      Power Output (kW)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="3.3"
                      max="150"
                      required
                      value={newCharger.powerOutputKw}
                      onChange={(e) => setNewCharger({ ...newCharger, powerOutputKw: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1.5px solid #ded9d3',
                        fontSize: '13px'
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px', color: '#574d46' }}>
                      Tariff (₹ / kWh)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="5"
                      max="50"
                      required
                      value={newCharger.pricePerKwh}
                      onChange={(e) => setNewCharger({ ...newCharger, pricePerKwh: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1.5px solid #ded9d3',
                        fontSize: '13px'
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px', color: '#574d46' }}>
                      Pricing Model
                    </label>
                    <select
                      value={newCharger.pricingModel}
                      onChange={(e) => setNewCharger({ ...newCharger, pricingModel: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1.5px solid #ded9d3',
                        fontSize: '13px',
                        background: '#fff'
                      }}
                    >
                      <option value="PER_KWH">Per kWh consumed</option>
                      <option value="PER_HOUR">Per hour parked</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px', color: '#574d46' }}>
                    Access & Arrival Instructions
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Driveway parking, 15A socket beside garage pillar"
                    value={newCharger.accessInstructions}
                    onChange={(e) => setNewCharger({ ...newCharger, accessInstructions: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1.5px solid #ded9d3',
                      fontSize: '13px'
                    }}
                  />
                </div>

                {/* Quiet Hours Checkbox Toggle */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: '#faf7f2',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #ded9d3'
                }}>
                  <input
                    type="checkbox"
                    id="enableQuietHours"
                    checked={newCharger.enableQuietHours}
                    onChange={(e) => setNewCharger({ ...newCharger, enableQuietHours: e.target.checked })}
                    style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#0d9488' }}
                  />
                  <label htmlFor="enableQuietHours" style={{ fontSize: '12px', fontWeight: '600', color: '#574d46', cursor: 'pointer' }}>
                    Enforce Residential Quiet Hours (10:00 PM - 06:00 AM)
                  </label>
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    style={{
                      flex: 1,
                      padding: '10px',
                      borderRadius: '8px',
                      border: '1.5px solid #ded9d3',
                      background: '#faf7f2',
                      fontSize: '13px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      color: '#574d46'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingCharger}
                    style={{
                      flex: 1,
                      padding: '10px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#0d9488',
                      color: '#ffffff',
                      fontSize: '13px',
                      fontWeight: '700',
                      cursor: submittingCharger ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px'
                    }}
                  >
                    {submittingCharger ? (
                      <>
                        <Loader2 size={14} className="cb-spin" />
                        <span>Registering…</span>
                      </>
                    ) : (
                      <span>List Charger</span>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {section === 'slots' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <h3>Daily Operating Schedule & Quiet Hours</h3>
            <p className="text-muted" style={{ marginBottom: '16px' }}>
              Quiet hours prevent overnight vehicle ingress into residential neighborhoods while permitting daytime fast top-ups.
            </p>

            <div className="rules-table">
              {data.rules.map((rule) => (
                <div key={rule.rule} className="rule-row">
                  <div className="rule-info">
                    <Clock size={16} className="text-teal" />
                    <div>
                      <strong>{rule.rule}</strong>
                      <span className="text-muted block-val">{rule.time}</span>
                    </div>
                  </div>
                  <span className="policy-badge">{rule.policy}</span>
                  <span className="status-pill active">Enforced</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'checkin-codes' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <h3>Validate Arriving Driver PIN</h3>
            <p className="text-muted">
              Enter the 6-digit code shown on the driver&apos;s booking pass to authorize charging power.
            </p>

            <form onSubmit={handleVerifyCode} className="code-verify-form">
              <div className="code-input-group">
                <KeyRound size={20} className="input-icon" />
                <input
                  type="text"
                  maxLength={6}
                  placeholder="Enter 6-digit PIN (e.g. 482917)"
                  value={inputPin}
                  onChange={(e) => setInputPin(e.target.value)}
                  className="code-input"
                  required
                />
              </div>
              <button type="submit" className="btn-primary-action host">
                Verify & Unlock Socket
              </button>
            </form>

            {pinValidationResult && (
              <div className={`validation-alert ${pinValidationResult.success ? 'success' : 'error'}`}>
                {pinValidationResult.success ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                <span>{pinValidationResult.message}</span>
              </div>
            )}

            <h4 style={{ marginTop: '24px' }}>Recent Handshake Log</h4>
            <div className="data-table-vertical">
              {data.recentHandshakes.map((h) => (
                <div key={h.code} className="data-row-vertical">
                  <div>
                    <strong className="code-tag">{h.code}</strong>
                    <span className="driver-label">{h.driver}</span>
                    <small className="time-label">{h.time}</small>
                  </div>
                  <span className={`status-pill ${h.status === 'Success' ? 'active' : 'pending'}`}>
                    {h.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'pricing-hint' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <h3>AI Dynamic Tariff Guidance</h3>
            <p className="text-muted">
              Optimal charging rates calculated based on local solar supply, EB commercial tariff, and neighbor utilization.
            </p>

            <div className="pricing-hints-list">
              {data.hints.map((hint) => (
                <div key={hint.window} className="hint-card">
                  <div className="hint-top">
                    <strong>{hint.window}</strong>
                    <span className="price-tag">{hint.suggested}</span>
                  </div>
                  <p className="hint-reason">{hint.reason}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'earnings' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <h3>Settlement & Bank Payout History</h3>
            <div className="data-table-vertical">
              {data.payouts.map((p) => (
                <div key={p.ref} className="data-row-vertical">
                  <div>
                    <strong className="block-val">{p.amount}</strong>
                    <span className="text-muted">{p.status}</span>
                    <small className="time-label">{p.date} · Ref: {p.ref}</small>
                  </div>
                  <span className="status-pill active">Settled</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'reviews' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <h3>Driver Ratings & Reviews</h3>
            <div className="reviews-feed">
              {data.reviewsList.map((rev) => (
                <div key={rev.author} className="review-item">
                  <div className="review-header">
                    <strong>{rev.author}</strong>
                    <span className="rating-badge-gold">{rev.rating}</span>
                    <small className="time-label">{rev.date}</small>
                  </div>
                  <p className="review-body">{rev.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

