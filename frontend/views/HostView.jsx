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
  Edit3,
  Trash2,
  Moon,
  Sun,
  Calendar,
  Settings2,
  Info,
} from 'lucide-react'
import { hostSections } from '@/data/mockHost'
import { useAuth } from '@/context/AuthContext'
import { apiGet, apiPost, apiPut, apiDelete } from '@/lib/api'
import VerificationModal from '@/components/auth/VerificationModal'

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

const defaultNewChargerState = {
  title: '',
  address: 'Kundrathur, Chennai',
  latitude: 12.9972,
  longitude: 80.0965,
  connectorType: 'TYPE_2',
  powerOutputKw: 7.4,
  pricingModel: 'PER_KWH',
  pricePerKwh: 12.50,
  pricePerHour: 150.00,
  accessInstructions: 'Driveway parking, ring bell on arrival',
  checkinPasscode: '2026',
  operatingMode: 'CUSTOM', // 'ALL_DAY' or 'CUSTOM'
  operatingStart: '06:00',
  operatingEnd: '22:00',
  enableQuietHours: true,
  quietStart: '22:00',
  quietEnd: '06:00',
  quietDaysMode: 'ALL', // 'ALL', 'WEEKDAYS', 'WEEKENDS', 'CUSTOM'
  quietDays: [1, 2, 3, 4, 5, 6, 7],
  quietReason: 'Residential quiet hours',
}

/**
 * Reusable Quiet Hours and Operating Schedule Editor
 * Host can update quiet hours to their own convenience anytime.
 */
function AvailabilityAndQuietHoursEditor({ form, setForm }) {
  const quickPresets = [
    { label: 'Standard (10 PM - 6 AM)', start: '22:00', end: '06:00' },
    { label: 'Late Night (11 PM - 7 AM)', start: '23:00', end: '07:00' },
    { label: 'Early Rest (9 PM - 5 AM)', start: '21:00', end: '05:00' },
    { label: 'Extended (10 PM - 8 AM)', start: '22:00', end: '08:00' },
  ]

  const reasonPresets = [
    'Residential quiet hours',
    'Gated community gate closure',
    'Host family rest window',
    'Apartment association rules',
  ]

  const daysOfWeek = [
    { day: 1, label: 'Mon' },
    { day: 2, label: 'Tue' },
    { day: 3, label: 'Wed' },
    { day: 4, label: 'Thu' },
    { day: 5, label: 'Fri' },
    { day: 6, label: 'Sat' },
    { day: 7, label: 'Sun' },
  ]

  const toggleDay = (dayNum) => {
    const current = form.quietDays || []
    const updated = current.includes(dayNum)
      ? current.filter((d) => d !== dayNum)
      : [...current, dayNum].sort((a, b) => a - b)
    setForm((f) => ({ ...f, quietDaysMode: 'CUSTOM', quietDays: updated }))
  }

  return (
    <div
      style={{
        background: '#f8fafc',
        border: '1.5px solid #e2e8f0',
        borderRadius: '12px',
        padding: '16px',
        marginTop: '6px',
        marginBottom: '6px',
      }}
    >
      {/* Operating Schedule Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Clock size={16} color="#0d9488" />
          <span style={{ fontSize: '13px', fontWeight: '800', color: '#1e293b' }}>
            Daily Operating Schedule
          </span>
        </div>
        <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '600' }}>
          {form.operatingMode === 'ALL_DAY' ? '24/7 All-Day' : `${form.operatingStart || '06:00'} - ${form.operatingEnd || '22:00'}`}
        </span>
      </div>

      {/* Operating Mode Buttons */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
        <button
          type="button"
          onClick={() => setForm((f) => ({ ...f, operatingMode: 'ALL_DAY' }))}
          style={{
            padding: '8px 12px',
            borderRadius: '8px',
            border: form.operatingMode === 'ALL_DAY' ? '2px solid #0d9488' : '1px solid #cbd5e1',
            background: form.operatingMode === 'ALL_DAY' ? '#f0fdf4' : '#ffffff',
            color: form.operatingMode === 'ALL_DAY' ? '#0f766e' : '#475569',
            fontSize: '12px',
            fontWeight: '700',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            transition: 'all 0.15s ease',
          }}
        >
          <Sun size={14} />
          <span>24 / 7 All-Day Access</span>
        </button>
        <button
          type="button"
          onClick={() => setForm((f) => ({ ...f, operatingMode: 'CUSTOM' }))}
          style={{
            padding: '8px 12px',
            borderRadius: '8px',
            border: form.operatingMode === 'CUSTOM' ? '2px solid #0d9488' : '1px solid #cbd5e1',
            background: form.operatingMode === 'CUSTOM' ? '#f0fdf4' : '#ffffff',
            color: form.operatingMode === 'CUSTOM' ? '#0f766e' : '#475569',
            fontSize: '12px',
            fontWeight: '700',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            transition: 'all 0.15s ease',
          }}
        >
          <Clock size={14} />
          <span>Custom Daily Window</span>
        </button>
      </div>

      {form.operatingMode === 'CUSTOM' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '10px',
            marginBottom: '14px',
            background: '#ffffff',
            padding: '12px',
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
          }}
        >
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
              Daily Opens At
            </label>
            <input
              type="time"
              required={form.operatingMode === 'CUSTOM'}
              value={form.operatingStart || '06:00'}
              onChange={(e) => setForm((f) => ({ ...f, operatingStart: e.target.value }))}
              style={{
                width: '100%',
                padding: '7px 10px',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                fontSize: '12px',
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
              Daily Closes At
            </label>
            <input
              type="time"
              required={form.operatingMode === 'CUSTOM'}
              value={form.operatingEnd || '22:00'}
              onChange={(e) => setForm((f) => ({ ...f, operatingEnd: e.target.value }))}
              style={{
                width: '100%',
                padding: '7px 10px',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                fontSize: '12px',
              }}
            />
          </div>
        </div>
      )}

      {/* Quiet Hours Section */}
      <div
        style={{
          borderTop: '1px solid #e2e8f0',
          paddingTop: '14px',
          marginTop: '6px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Moon size={16} color="#6366f1" />
            <div>
              <span style={{ fontSize: '12.5px', fontWeight: '800', color: '#1e293b' }}>
                Residential Quiet Hours
              </span>
              <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>
                Prevents noise and vehicle ingress during neighborhood rest windows
              </p>
            </div>
          </div>
          <label style={{ position: 'relative', display: 'inline-block', width: '42px', height: '22px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={form.enableQuietHours}
              onChange={(e) => setForm((f) => ({ ...f, enableQuietHours: e.target.checked }))}
              style={{ opacity: 0, width: 0, height: 0 }}
            />
            <span
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: form.enableQuietHours ? '#0d9488' : '#cbd5e1',
                borderRadius: '24px',
                transition: 'background-color 0.2s',
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  height: '16px',
                  width: '16px',
                  left: form.enableQuietHours ? '22px' : '4px',
                  bottom: '3px',
                  backgroundColor: 'white',
                  borderRadius: '50%',
                  transition: 'left 0.2s',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                }}
              />
            </span>
          </label>
        </div>

        {form.enableQuietHours && (
          <div
            style={{
              background: '#ffffff',
              padding: '14px',
              borderRadius: '10px',
              border: '1px solid #cbd5e1',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            {/* Quick Presets */}
            <div>
              <span style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>
                Quick Presets (Click to apply)
              </span>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {quickPresets.map((p) => {
                  const active = form.quietStart === p.start && form.quietEnd === p.end
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, quietStart: p.start, quietEnd: p.end }))}
                      style={{
                        fontSize: '11px',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        border: active ? '1.5px solid #0d9488' : '1px solid #e2e8f0',
                        background: active ? '#f0fdf4' : '#f8fafc',
                        color: active ? '#0f766e' : '#475569',
                        fontWeight: active ? '700' : '500',
                        cursor: 'pointer',
                      }}
                    >
                      {p.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Custom Times */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
                  Quiet Starts At
                </label>
                <input
                  type="time"
                  required={form.enableQuietHours}
                  value={form.quietStart || '22:00'}
                  onChange={(e) => setForm((f) => ({ ...f, quietStart: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '7px 10px',
                    borderRadius: '6px',
                    border: '1.5px solid #cbd5e1',
                    fontSize: '12px',
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
                  Quiet Ends At
                </label>
                <input
                  type="time"
                  required={form.enableQuietHours}
                  value={form.quietEnd || '06:00'}
                  onChange={(e) => setForm((f) => ({ ...f, quietEnd: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '7px 10px',
                    borderRadius: '6px',
                    border: '1.5px solid #cbd5e1',
                    fontSize: '12px',
                  }}
                />
              </div>
            </div>

            {/* Days of Week */}
            <div>
              <span style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>
                Enforce Quiet Hours On Days
              </span>
              <div style={{ display: 'flex', gap: '6px', marginBottom: '8px', flexWrap: 'wrap' }}>
                {[
                  { id: 'ALL', label: 'All 7 Days' },
                  { id: 'WEEKDAYS', label: 'Mon - Fri (Weekdays)' },
                  { id: 'WEEKENDS', label: 'Sat - Sun (Weekends)' },
                  { id: 'CUSTOM', label: 'Custom Days' },
                ].map((m) => {
                  const active = form.quietDaysMode === m.id
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        let nextDays = form.quietDays || [1, 2, 3, 4, 5, 6, 7]
                        if (m.id === 'ALL') nextDays = [1, 2, 3, 4, 5, 6, 7]
                        else if (m.id === 'WEEKDAYS') nextDays = [1, 2, 3, 4, 5]
                        else if (m.id === 'WEEKENDS') nextDays = [6, 7]
                        setForm((f) => ({ ...f, quietDaysMode: m.id, quietDays: nextDays }))
                      }}
                      style={{
                        fontSize: '11px',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        border: active ? '1.5px solid #0d9488' : '1px solid #e2e8f0',
                        background: active ? '#0d9488' : '#f8fafc',
                        color: active ? '#ffffff' : '#475569',
                        fontWeight: active ? '700' : '500',
                        cursor: 'pointer',
                      }}
                    >
                      {m.label}
                    </button>
                  )
                })}
              </div>

              {/* Day Chips */}
              <div style={{ display: 'flex', gap: '6px' }}>
                {daysOfWeek.map((d) => {
                  const isSelected = form.quietDays?.includes(d.day)
                  return (
                    <button
                      key={d.day}
                      type="button"
                      onClick={() => toggleDay(d.day)}
                      style={{
                        flex: 1,
                        padding: '6px 2px',
                        borderRadius: '6px',
                        border: isSelected ? '1.5px solid #0d9488' : '1px solid #e2e8f0',
                        background: isSelected ? '#f0fdf4' : '#f8fafc',
                        color: isSelected ? '#0f766e' : '#94a3b8',
                        fontSize: '11px',
                        fontWeight: isSelected ? '800' : '500',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {d.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Custom Reason */}
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
                Policy Reason / Driver Guidance Note
              </label>
              <input
                type="text"
                placeholder="e.g. Residential neighborhood quiet hours, please arrive quietly"
                value={form.quietReason || ''}
                onChange={(e) => setForm((f) => ({ ...f, quietReason: e.target.value }))}
                style={{
                  width: '100%',
                  padding: '7px 10px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  fontSize: '12px',
                  marginBottom: '6px',
                }}
              />
              <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                {reasonPresets.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, quietReason: r }))}
                    style={{
                      fontSize: '10.5px',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      border: '1px dashed #cbd5e1',
                      background: form.quietReason === r ? '#e0f2fe' : '#f8fafc',
                      color: form.quietReason === r ? '#0284c7' : '#64748b',
                      cursor: 'pointer',
                    }}
                  >
                    + {r}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * Builds backend request payload from state
 */
function buildChargerPayload(formData) {
  // Operating slots
  const slots = [1, 2, 3, 4, 5, 6, 7].map((day) => ({
    dayOfWeek: day,
    startTime: formData.operatingMode === 'ALL_DAY' ? '00:00' : (formData.operatingStart || '06:00'),
    endTime: formData.operatingMode === 'ALL_DAY' ? '23:59' : (formData.operatingEnd || '22:00'),
  }))

  // Quiet hours
  let quietHours = []
  if (formData.enableQuietHours) {
    let days = formData.quietDays || [1, 2, 3, 4, 5, 6, 7]
    if (formData.quietDaysMode === 'WEEKDAYS') days = [1, 2, 3, 4, 5]
    else if (formData.quietDaysMode === 'WEEKENDS') days = [6, 7]
    else if (formData.quietDaysMode === 'ALL') days = [1, 2, 3, 4, 5, 6, 7]

    quietHours = days.map((day) => ({
      dayOfWeek: day,
      quietStart: formData.quietStart || '22:00',
      quietEnd: formData.quietEnd || '06:00',
      reason: formData.quietReason || 'Residential quiet hours',
    }))
  }

  return {
    title: formData.title.trim(),
    address: formData.address.trim(),
    latitude: parseFloat(formData.latitude),
    longitude: parseFloat(formData.longitude),
    connectorType: formData.connectorType,
    powerOutputKw: parseFloat(formData.powerOutputKw),
    pricingModel: formData.pricingModel,
    pricePerKwh: parseFloat(formData.pricePerKwh),
    pricePerHour: parseFloat(formData.pricePerHour || 150),
    accessInstructions: formData.accessInstructions || '',
    checkinPasscode: formData.checkinPasscode || '2026',
    slots,
    quietHours,
  }
}

export default function HostView({ section = 'kyc' }) {
  const router = useRouter()
  const { user } = useAuth()
  const data = hostSections[section] || hostSections.kyc
  const [inputPin, setInputPin] = useState('')
  const [pinValidationResult, setPinValidationResult] = useState(null)

  // Live host chargers
  const [liveChargers, setLiveChargers] = useState([])
  const [loadingChargers, setLoadingChargers] = useState(false)
  const [showVerifyModal, setShowVerifyModal] = useState(false)

  // Add Charger Modal state
  const [showAddModal, setShowAddModal] = useState(false)
  const [submittingCharger, setSubmittingCharger] = useState(false)
  const [addChargerError, setAddChargerError] = useState('')
  const [addChargerSuccess, setAddChargerSuccess] = useState('')
  const [newCharger, setNewCharger] = useState(defaultNewChargerState)

  // Edit Charger Modal state
  const [showEditModal, setShowEditModal] = useState(false)
  const [submittingEdit, setSubmittingEdit] = useState(false)
  const [editChargerError, setEditChargerError] = useState('')
  const [editChargerSuccess, setEditChargerSuccess] = useState('')
  const [editCharger, setEditCharger] = useState(null)

  // Load host chargers from backend
  const loadHostChargers = async () => {
    try {
      setLoadingChargers(true)
      const res = await apiGet('/chargers/my-listings')
      if (res && res.data && Array.isArray(res.data)) {
        const mapped = res.data.map((c) => ({
          id: c.id,
          name: c.title,
          type: `${c.connectorType === 'CCS_2' ? 'CCS2 Fast DC' : c.connectorType === 'TYPE_2' ? 'Type 2 AC' : c.connectorType} (${c.powerOutputKw} kW)`,
          access: c.accessInstructions || c.address,
          status: c.status === 'AVAILABLE' ? 'Online & Available' : c.status,
          rate: c.pricePerKwh ? `₹${c.pricePerKwh} / kWh` : `₹${c.pricePerHour} / hr`,
          raw: c,
        }))
        setLiveChargers(mapped)
      }
    } catch (err) {
      console.warn('Host chargers endpoint unreachable:', err.message)
    } finally {
      setLoadingChargers(false)
    }
  }

  useEffect(() => {
    if (section === 'add-charger' || section === 'slots') {
      loadHostChargers()
    }
  }, [section])

  // Open Edit Modal with pre-filled charger details and quiet hours (Creator only)
  const handleOpenEditModal = (chargerRaw) => {
    if (!chargerRaw) return

    // Strict ownership verification: only the host who created the charger can update it
    const isCreator = Boolean(
      user && chargerRaw.hostEmail &&
      (chargerRaw.hostEmail.toLowerCase() === user.email?.toLowerCase() || (user.id && chargerRaw.hostId === user.id))
    )
    if (!isCreator) {
      alert('Forbidden: Only the host who created this charger can update it.')
      return
    }

    // Determine operating mode from slots
    const slots = chargerRaw.availabilitySlots || []
    let operatingMode = 'ALL_DAY'
    let operatingStart = '06:00'
    let operatingEnd = '22:00'
    if (slots.length > 0) {
      const first = slots[0]
      if (first.startTime === '00:00' && (first.endTime === '23:59' || first.endTime === '24:00')) {
        operatingMode = 'ALL_DAY'
      } else {
        operatingMode = 'CUSTOM'
        operatingStart = first.startTime || '06:00'
        operatingEnd = first.endTime || '22:00'
      }
    }

    // Determine quiet hours
    const qh = chargerRaw.quietHours || []
    const hasQuiet = qh.length > 0
    const quietStart = hasQuiet ? (qh[0].quietStart || '22:00') : '22:00'
    const quietEnd = hasQuiet ? (qh[0].quietEnd || '06:00') : '06:00'
    const quietReason = hasQuiet ? (qh[0].reason || 'Residential quiet hours') : 'Residential quiet hours'
    const quietDays = hasQuiet ? qh.map((q) => q.dayOfWeek) : [1, 2, 3, 4, 5, 6, 7]

    let quietDaysMode = 'ALL'
    if (quietDays.length === 5 && [1, 2, 3, 4, 5].every((d) => quietDays.includes(d))) {
      quietDaysMode = 'WEEKDAYS'
    } else if (quietDays.length === 2 && [6, 7].every((d) => quietDays.includes(d))) {
      quietDaysMode = 'WEEKENDS'
    } else if (quietDays.length === 7) {
      quietDaysMode = 'ALL'
    } else {
      quietDaysMode = 'CUSTOM'
    }

    setEditCharger({
      id: chargerRaw.id,
      hostEmail: chargerRaw.hostEmail,
      hostId: chargerRaw.hostId,
      title: chargerRaw.title || '',
      address: chargerRaw.address || '',
      latitude: chargerRaw.latitude || 12.9972,
      longitude: chargerRaw.longitude || 80.0965,
      connectorType: chargerRaw.connectorType || 'TYPE_2',
      powerOutputKw: chargerRaw.powerOutputKw || 7.4,
      pricingModel: chargerRaw.pricingModel || 'PER_KWH',
      pricePerKwh: chargerRaw.pricePerKwh != null ? chargerRaw.pricePerKwh : 12.50,
      pricePerHour: chargerRaw.pricePerHour != null ? chargerRaw.pricePerHour : 150.00,
      accessInstructions: chargerRaw.accessInstructions || '',
      checkinPasscode: chargerRaw.checkinPasscode || '2026',
      operatingMode,
      operatingStart,
      operatingEnd,
      enableQuietHours: hasQuiet,
      quietStart,
      quietEnd,
      quietDaysMode,
      quietDays,
      quietReason,
    })
    setEditChargerError('')
    setEditChargerSuccess('')
    setShowEditModal(true)
  }

  // Handle Add Charger submit
  const handleCreateCharger = async (e) => {
    e.preventDefault()
    setSubmittingCharger(true)
    setAddChargerError('')
    setAddChargerSuccess('')

    if (user && user.isVerified === false) {
      setAddChargerError('Account Verification Required: Please verify your Email and Phone Number before registering a charger.')
      setShowVerifyModal(true)
      setSubmittingCharger(false)
      return
    }

    try {
      const payload = buildChargerPayload(newCharger)
      await apiPost('/chargers', payload)
      setAddChargerSuccess('Charger registered successfully on the ChargeBuddy network!')
      setTimeout(() => {
        setShowAddModal(false)
        setAddChargerSuccess('')
        setNewCharger(defaultNewChargerState)
        loadHostChargers()
      }, 1200)
    } catch (err) {
      setAddChargerError(err.message || 'Failed to register charger.')
    } finally {
      setSubmittingCharger(false)
    }
  }

  // Handle Edit Charger submit (Strict Creator Authorization)
  const handleUpdateCharger = async (e) => {
    e.preventDefault()
    if (!editCharger || !editCharger.id) return

    // Strict ownership verification: only creator can update
    const isCreator = Boolean(
      user && editCharger.hostEmail &&
      (editCharger.hostEmail.toLowerCase() === user.email?.toLowerCase() || (user.id && editCharger.hostId === user.id))
    )
    if (!isCreator) {
      setEditChargerError('Forbidden: Only the host who created this charger can update it.')
      return
    }

    setSubmittingEdit(true)
    setEditChargerError('')
    setEditChargerSuccess('')

    try {
      const payload = buildChargerPayload(editCharger)
      await apiPut(`/chargers/${editCharger.id}`, payload)
      setEditChargerSuccess('Charger details and quiet hours updated successfully!')
      setTimeout(() => {
        setShowEditModal(false)
        setEditChargerSuccess('')
        setEditCharger(null)
        loadHostChargers()
      }, 1200)
    } catch (err) {
      setEditChargerError(err.message || 'Failed to update charger.')
    } finally {
      setSubmittingEdit(false)
    }
  }

  // Handle Delete Charger (Strict Creator Authorization)
  const handleDeleteCharger = async (chargerRaw) => {
    if (!chargerRaw || !chargerRaw.id) return

    // Strict ownership verification: only creator can delete
    const isCreator = Boolean(
      user && chargerRaw.hostEmail &&
      (chargerRaw.hostEmail.toLowerCase() === user.email?.toLowerCase() || (user.id && chargerRaw.hostId === user.id))
    )
    if (!isCreator) {
      alert('Forbidden: Only the host who created this charger can delete it.')
      return
    }

    const confirmed = window.confirm(
      `Are you sure you want to remove "${chargerRaw.title}" from your listings? This action cannot be undone.`
    )
    if (!confirmed) return

    try {
      await apiDelete(`/chargers/${chargerRaw.id}`)
      loadHostChargers()
    } catch (err) {
      alert(err.message || 'Failed to delete charger.')
    }
  }

  // Helper to format quiet hours on charger card
  const formatQuietHoursSummary = (raw) => {
    if (!raw || !raw.quietHours || raw.quietHours.length === 0) {
      return {
        active: false,
        label: 'No Quiet Hours (24/7 charging)',
      }
    }
    const qh = raw.quietHours
    const start = qh[0].quietStart || '22:00'
    const end = qh[0].quietEnd || '06:00'
    const dayCount = qh.length
    let dayLabel = 'All Days'
    if (dayCount === 5 && [1, 2, 3, 4, 5].every((d) => qh.some((q) => q.dayOfWeek === d))) {
      dayLabel = 'Mon - Fri'
    } else if (dayCount === 2 && [6, 7].every((d) => qh.some((q) => q.dayOfWeek === d))) {
      dayLabel = 'Weekends'
    } else if (dayCount < 7) {
      dayLabel = `${dayCount} days`
    }
    return {
      active: true,
      label: `Quiet: ${start} - ${end} (${dayLabel})`,
      reason: qh[0].reason || 'Residential quiet hours',
    }
  }

  // Helper to format operating window
  const formatOperatingSummary = (raw) => {
    if (!raw || !raw.availabilitySlots || raw.availabilitySlots.length === 0) {
      return '24/7 All Day'
    }
    const s = raw.availabilitySlots[0]
    if (s.startTime === '00:00' && (s.endTime === '23:59' || s.endTime === '24:00')) {
      return '24/7 All Day'
    }
    return `${s.startTime} - ${s.endTime}`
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
      {/* Verification Alert Banner */}
      {user && user.isVerified === false && (
        <div
          style={{
            background: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: '12px',
            padding: '12px 18px',
            marginBottom: '18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertTriangle size={20} color="#d97706" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: '13px', color: '#92400e' }}>
              <strong>Host Account Verification Required:</strong> Please verify your Email and Mobile Phone Number to list chargers and receive booking requests on ChargeBuddy.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowVerifyModal(true)}
            style={{
              background: '#ffb500',
              color: '#241a00',
              border: 'none',
              padding: '7px 16px',
              borderRadius: '8px',
              fontSize: '12.5px',
              fontWeight: '700',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              boxShadow: '0 2px 6px rgba(255, 181, 0, 0.3)',
            }}
          >
            Verify Host Account
          </button>
        </div>
      )}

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
                onClick={() => {
                  if (user && user.isVerified === false) {
                    setShowVerifyModal(true)
                    return
                  }
                  setShowAddModal(true)
                }}
              >
                <PlusCircle size={14} />
                <span>+ Add New Charger</span>
              </button>
            </div>

            <div className="chargers-list">
              {liveChargers.length === 0 && !loadingChargers && (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '36px 20px',
                    background: '#faf7f2',
                    border: '1.5px dashed #ded9d3',
                    borderRadius: '12px',
                    color: '#8c827a',
                  }}
                >
                  <Zap size={32} color="#0d9488" style={{ marginBottom: '8px' }} />
                  <h4 style={{ margin: '0 0 6px', color: '#1f1b18', fontSize: '15px' }}>No Chargers Listed Yet</h4>
                  <p style={{ margin: '0 0 16px', fontSize: '12.5px' }}>
                    You have not registered any chargers under this host account ({user?.email || 'Host'}). Click below to list your first charger.
                  </p>
                  <button
                    type="button"
                    className="btn-primary-action host"
                    onClick={() => {
                      if (user && user.isVerified === false) {
                        setShowVerifyModal(true)
                        return
                      }
                      setShowAddModal(true)
                    }}
                    style={{ display: 'inline-flex', margin: '0 auto' }}
                  >
                    <PlusCircle size={14} />
                    <span>+ Add Your First Charger</span>
                  </button>
                </div>
              )}

              {liveChargers.map((ch, idx) => {
                const quietInfo = formatQuietHoursSummary(ch.raw)
                const operatingInfo = formatOperatingSummary(ch.raw)
                const isCreator = Boolean(
                  user && ch.raw && ch.raw.hostEmail &&
                  (ch.raw.hostEmail.toLowerCase() === user.email?.toLowerCase() || (user.id && ch.raw.hostId === user.id))
                )

                return (
                  <div
                    key={ch.id || ch.name + idx}
                    className="charger-list-item"
                    style={{
                      flexDirection: 'column',
                      alignItems: 'stretch',
                      gap: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
                      <div className="charger-icon-badge" style={{ marginTop: '2px' }}>
                        <Zap size={20} />
                      </div>
                      <div className="charger-content" style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                          <h4 style={{ margin: 0, fontSize: '15px' }}>{ch.name}</h4>
                          <span className="status-pill active">{ch.status}</span>
                        </div>
                        <p className="text-muted" style={{ margin: '4px 0 6px' }}>
                          {ch.type} · {ch.access}
                        </p>

                        {/* Badges: Tariff, Operating Hours & Quiet Hours */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span className="rate-text" style={{ fontSize: '12px' }}>{ch.rate}</span>

                          <span
                            style={{
                              fontSize: '11px',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              background: '#f1f5f9',
                              color: '#475569',
                              fontWeight: '600',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <Sun size={12} color="#eab308" />
                            <span>{operatingInfo}</span>
                          </span>

                          <span
                            style={{
                              fontSize: '11px',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              background: quietInfo.active ? '#ede9fe' : '#f1f5f9',
                              color: quietInfo.active ? '#5b21b6' : '#64748b',
                              fontWeight: '600',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                            title={quietInfo.reason || ''}
                          >
                            <Moon size={12} color={quietInfo.active ? '#7c3aed' : '#94a3b8'} />
                            <span>{quietInfo.label}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Action Bar: Strict Creator Verification */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        borderTop: '1px solid #eee7df',
                        paddingTop: '10px',
                        marginTop: '2px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span
                          style={{
                            fontSize: '11.5px',
                            color: isCreator ? '#0f766e' : '#8c827a',
                            fontWeight: '600',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          {isCreator ? (
                            <>
                              <CheckCircle2 size={13} color="#0d9488" />
                              <span>Your Listing ({user?.email})</span>
                            </>
                          ) : (
                            <>
                              <ShieldCheck size={13} color="#8c827a" />
                              <span>Host: {ch.raw?.hostEmail || 'Other Host'} (Read-only)</span>
                            </>
                          )}
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {isCreator ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(ch.raw)}
                              style={{
                                background: '#faf7f2',
                                border: '1.5px solid #ded9d3',
                                color: '#574d46',
                                borderRadius: '8px',
                                padding: '6px 14px',
                                fontSize: '12px',
                                fontWeight: '700',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                transition: 'all 0.15s ease',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.borderColor = '#0d9488'
                                e.currentTarget.style.color = '#0d9488'
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.borderColor = '#ded9d3'
                                e.currentTarget.style.color = '#574d46'
                              }}
                            >
                              <Edit3 size={13} />
                              <span>Edit Details & Quiet Hours</span>
                            </button>

                            {ch.raw && ch.raw.id && (
                              <button
                                type="button"
                                onClick={() => handleDeleteCharger(ch.raw)}
                                style={{
                                  background: '#fef2f2',
                                  border: '1px solid #fecaca',
                                  color: '#b91c1c',
                                  borderRadius: '8px',
                                  padding: '6px 12px',
                                  fontSize: '12px',
                                  fontWeight: '600',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                }}
                              >
                                <Trash2 size={13} />
                                <span>Delete</span>
                              </button>
                            )}
                          </>
                        ) : (
                          <span
                            style={{
                              fontSize: '11px',
                              color: '#64748b',
                              background: '#f1f5f9',
                              padding: '4px 10px',
                              borderRadius: '6px',
                              fontStyle: 'italic',
                            }}
                          >
                            Only creator host can edit
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* --- ADD CHARGER MODAL --- */}
      {showAddModal && (
        <div className="cb-modal-backdrop" onClick={() => !submittingCharger && setShowAddModal(false)}>
          <div
            className="cb-modal-card"
            style={{ maxWidth: '640px', maxHeight: '92vh', overflowY: 'auto' }}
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
              <div
                style={{
                  background: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  color: '#15803d',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  marginBottom: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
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
                      fontSize: '13px',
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

                {/* Lat & Lng Inputs */}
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
                        fontSize: '13px',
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
                        fontSize: '13px',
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
                      fontSize: '13px',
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
                        background: '#fff',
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
                        fontSize: '13px',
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
                        fontSize: '13px',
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
                        background: '#fff',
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
                      fontSize: '13px',
                    }}
                  />
                </div>

                {/* 🌙 Customizable Operating Schedule & Quiet Hours */}
                <AvailabilityAndQuietHoursEditor form={newCharger} setForm={setNewCharger} />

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
                      color: '#574d46',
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
                      gap: '6px',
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

      {/* --- EDIT CHARGER & QUIET HOURS MODAL --- */}
      {showEditModal && editCharger && (
        <div className="cb-modal-backdrop" onClick={() => !submittingEdit && setShowEditModal(false)}>
          <div
            className="cb-modal-card"
            style={{ maxWidth: '640px', maxHeight: '92vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex-between" style={{ marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="cb-brand-badge" style={{ background: '#0d9488' }}>
                  <Edit3 size={16} color="#fff" />
                </span>
                <h2 style={{ fontSize: '18px', fontWeight: '800', color: '#1f1b18' }}>
                  Edit Charger & Quiet Hours
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                disabled={submittingEdit}
                style={{ background: 'none', border: 0, cursor: 'pointer', color: '#8c827a' }}
              >
                <X size={20} />
              </button>
            </div>

            {editChargerError && (
              <div className="cb-auth-error-banner">
                <AlertTriangle size={15} />
                <span>{editChargerError}</span>
              </div>
            )}

            {editChargerSuccess && (
              <div
                style={{
                  background: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  color: '#15803d',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  marginBottom: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <CheckCircle2 size={16} />
                <span>{editChargerSuccess}</span>
              </div>
            )}

            <form onSubmit={handleUpdateCharger}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px', color: '#574d46' }}>
                    Charger Title / Node Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kundrathur Fast Wallbox"
                    value={editCharger.title}
                    onChange={(e) => setEditCharger({ ...editCharger, title: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1.5px solid #ded9d3',
                      fontSize: '13px',
                    }}
                  />
                </div>

                {/* 📍 Interactive Map Location Picker (Leaflet / OpenStreetMap) */}
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '6px', color: '#574d46' }}>
                    Update Pin Location on Map or Use Live GPS
                  </label>
                  <DynamicLocationPicker
                    initialLat={editCharger.latitude}
                    initialLng={editCharger.longitude}
                    onLocationChange={({ lat, lng, address }) => {
                      setEditCharger((prev) => ({
                        ...prev,
                        latitude: lat,
                        longitude: lng,
                        ...(address ? { address } : {}),
                      }))
                    }}
                  />
                </div>

                {/* Lat & Lng Inputs */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px', color: '#574d46' }}>
                      Latitude (°N)
                    </label>
                    <input
                      type="number"
                      step="0.000001"
                      required
                      value={editCharger.latitude}
                      onChange={(e) => setEditCharger({ ...editCharger, latitude: parseFloat(e.target.value) || 0 })}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1.5px solid #ded9d3',
                        fontSize: '13px',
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
                      value={editCharger.longitude}
                      onChange={(e) => setEditCharger({ ...editCharger, longitude: parseFloat(e.target.value) || 0 })}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1.5px solid #ded9d3',
                        fontSize: '13px',
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px', color: '#574d46' }}>
                    Physical Address
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 15 Main Road, Kundrathur, Chennai"
                    value={editCharger.address}
                    onChange={(e) => setEditCharger({ ...editCharger, address: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1.5px solid #ded9d3',
                      fontSize: '13px',
                    }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px', color: '#574d46' }}>
                      Socket Connector
                    </label>
                    <select
                      value={editCharger.connectorType}
                      onChange={(e) => setEditCharger({ ...editCharger, connectorType: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1.5px solid #ded9d3',
                        fontSize: '13px',
                        background: '#fff',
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
                      value={editCharger.powerOutputKw}
                      onChange={(e) => setEditCharger({ ...editCharger, powerOutputKw: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1.5px solid #ded9d3',
                        fontSize: '13px',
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
                      value={editCharger.pricePerKwh}
                      onChange={(e) => setEditCharger({ ...editCharger, pricePerKwh: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1.5px solid #ded9d3',
                        fontSize: '13px',
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px', color: '#574d46' }}>
                      Pricing Model
                    </label>
                    <select
                      value={editCharger.pricingModel}
                      onChange={(e) => setEditCharger({ ...editCharger, pricingModel: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1.5px solid #ded9d3',
                        fontSize: '13px',
                        background: '#fff',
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
                    value={editCharger.accessInstructions}
                    onChange={(e) => setEditCharger({ ...editCharger, accessInstructions: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1.5px solid #ded9d3',
                      fontSize: '13px',
                    }}
                  />
                </div>

                {/* 🌙 Customizable Operating Schedule & Quiet Hours */}
                <AvailabilityAndQuietHoursEditor form={editCharger} setForm={setEditCharger} />

                <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    style={{
                      flex: 1,
                      padding: '10px',
                      borderRadius: '8px',
                      border: '1.5px solid #ded9d3',
                      background: '#faf7f2',
                      fontSize: '13px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      color: '#574d46',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingEdit}
                    style={{
                      flex: 1,
                      padding: '10px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#0d9488',
                      color: '#ffffff',
                      fontSize: '13px',
                      fontWeight: '700',
                      cursor: submittingEdit ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                    }}
                  >
                    {submittingEdit ? (
                      <>
                        <Loader2 size={14} className="cb-spin" />
                        <span>Updating Charger…</span>
                      </>
                    ) : (
                      <span>Save Changes</span>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- SLOTS & QUIET HOURS TAB --- */}
      {section === 'slots' && (
        <div className="section-cards-grid">
          {/* Live Charger Quiet Hours Management Card */}
          <div className="detail-card">
            <div className="flex-between" style={{ marginBottom: '16px' }}>
              <div>
                <h3>Your Chargers & Quiet Hours Configuration</h3>
                <p className="text-muted" style={{ margin: 0, fontSize: '12px' }}>
                  Customize operating windows and neighborhood quiet hours for each of your hardware nodes.
                </p>
              </div>
              <button
                type="button"
                className="btn-primary-action host"
                onClick={() => setShowAddModal(true)}
              >
                <PlusCircle size={14} />
                <span>+ Add Charger</span>
              </button>
            </div>

            <div className="chargers-list">
              {liveChargers.length === 0 && !loadingChargers && (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '36px 20px',
                    background: '#faf7f2',
                    border: '1.5px dashed #ded9d3',
                    borderRadius: '12px',
                    color: '#8c827a',
                  }}
                >
                  <Zap size={32} color="#0d9488" style={{ marginBottom: '8px' }} />
                  <h4 style={{ margin: '0 0 6px', color: '#1f1b18', fontSize: '15px' }}>No Active Operating Schedules</h4>
                  <p style={{ margin: '0 0 16px', fontSize: '12.5px' }}>
                    You have not registered any chargers under this account ({user?.email || 'Host'}). Add a charger to configure its quiet hours.
                  </p>
                  <button
                    type="button"
                    className="btn-primary-action host"
                    onClick={() => setShowAddModal(true)}
                    style={{ display: 'inline-flex', margin: '0 auto' }}
                  >
                    <PlusCircle size={14} />
                    <span>+ Add Your First Charger</span>
                  </button>
                </div>
              )}

              {liveChargers.map((ch, idx) => {
                const quietInfo = formatQuietHoursSummary(ch.raw)
                const operatingInfo = formatOperatingSummary(ch.raw)
                const isCreator = Boolean(
                  user && ch.raw && ch.raw.hostEmail &&
                  (ch.raw.hostEmail.toLowerCase() === user.email?.toLowerCase() || (user.id && ch.raw.hostId === user.id))
                )

                return (
                  <div
                    key={ch.id || ch.name + idx}
                    className="charger-list-item"
                    style={{
                      flexDirection: 'column',
                      alignItems: 'stretch',
                      gap: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div className="charger-icon-badge">
                          <Zap size={18} />
                        </div>
                        <div>
                          <strong style={{ fontSize: '14px', color: '#1f1b18' }}>{ch.name}</strong>
                          <span className="text-muted block-val" style={{ fontSize: '11.5px' }}>
                            {ch.type} · {isCreator ? `Your Listing` : `Host: ${ch.raw?.hostEmail || 'Other Host'}`}
                          </span>
                        </div>
                      </div>

                      {isCreator ? (
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(ch.raw)}
                          style={{
                            background: '#0d9488',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '6px',
                            padding: '6px 14px',
                            fontSize: '11.5px',
                            fontWeight: '700',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                          }}
                        >
                          <Sliders size={13} />
                          <span>Edit Schedule & Quiet Hours</span>
                        </button>
                      ) : (
                        <span
                          style={{
                            fontSize: '11px',
                            color: '#64748b',
                            background: '#f1f5f9',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            fontStyle: 'italic',
                          }}
                        >
                          Only creator can edit ({ch.raw?.hostEmail || 'Other host'})
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', background: '#ffffff', padding: '10px 14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <div>
                        <span style={{ display: 'block', fontSize: '10.5px', fontWeight: '700', color: '#64748b' }}>
                          Operating Window
                        </span>
                        <span style={{ fontSize: '12px', fontWeight: '700', color: '#0f766e', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Sun size={13} color="#eab308" />
                          {operatingInfo}
                        </span>
                      </div>
                      <div>
                        <span style={{ display: 'block', fontSize: '10.5px', fontWeight: '700', color: '#64748b' }}>
                          Quiet Hours Protection
                        </span>
                        <span style={{ fontSize: '12px', fontWeight: '700', color: quietInfo.active ? '#6b21a8' : '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Moon size={13} color={quietInfo.active ? '#7c3aed' : '#94a3b8'} />
                          {quietInfo.label}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Platform Standards Reference Card */}
          <div className="detail-card">
            <h3>Community Rules & Quiet Hours Guidelines</h3>
            <p className="text-muted" style={{ marginBottom: '16px' }}>
              Standard neighborhood noise abatement standards enforced across Chennai residential clusters.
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

      <VerificationModal
        isOpen={showVerifyModal}
        onClose={() => setShowVerifyModal(false)}
        onVerified={() => {
          setShowVerifyModal(false)
          loadHostChargers()
        }}
      />
    </div>
  )
}
