'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  Settings,
  DollarSign,
  Camera,
  AlertTriangle,
  Sparkles,
  Upload,
  Trash2,
  Check,
  Pause,
  Play,
  RotateCcw,
  Loader2,
  Calendar,
  Clock,
  Moon,
  MapPin,
  KeyRound,
  ArrowLeft,
  Navigation,
} from 'lucide-react'
import { apiGet, apiPut, apiDelete, apiRequest } from '@/lib/api'
import { mockHostChargers, mockPricingHint } from '@/src/mocks/host'

const ALL_DAYS = [
  { id: 1, short: 'Mon', full: 'Monday' },
  { id: 2, short: 'Tue', full: 'Tuesday' },
  { id: 3, short: 'Wed', full: 'Wednesday' },
  { id: 4, short: 'Thu', full: 'Thursday' },
  { id: 5, short: 'Fri', full: 'Friday' },
  { id: 6, short: 'Sat', full: 'Saturday' },
  { id: 7, short: 'Sun', full: 'Sunday' },
]

const FACILITY_OPTIONS = [
  'CCTV Monitored',
  'Covered Porch',
  'Wi-Fi Available',
  'Restroom Access',
  'Security Gate',
]

export default function HostChargerSettingsPage({ chargerId = 'ch-1', onShowToast }) {
  const router = useRouter()
  const initialData = mockHostChargers.find((c) => c.id === chargerId) || mockHostChargers[0]

  const [activeTab, setActiveTab] = useState('details') // 'details' | 'pricing' | 'schedule' | 'photos' | 'danger'
  const [form, setForm] = useState({
    id: chargerId,
    name: initialData.name || '',
    address: initialData.address || '',
    latitude: 13.08502,
    longitude: 80.21014,
    connectorType: 'TYPE_2',
    powerOutputKw: initialData.powerOutputKw || 7.4,
    pricePerKwh: initialData.pricePerKwh || 12.50,
    pricePerHour: initialData.pricePerHour || 0,
    pricingModel: 'PER_KWH',
    accessInstructions: initialData.accessInstructions || initialData.accessNotes || '',
    checkinPasscode: initialData.checkinPasscode || '2026',
    status: initialData.status || 'ACTIVE',
    availableDays: [1, 2, 3, 4, 5, 6, 7],
    operatingStart: '06:00',
    operatingEnd: '22:00',
    enableQuietHours: true,
    quietDays: [1, 2, 3, 4, 5, 6, 7],
    quietStart: '22:00',
    quietEnd: '06:00',
    quietReason: 'Residential quiet hours',
    photos: initialData.photos || ['https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=800&auto=format&fit=crop&q=80'],
    coverPhoto: initialData.coverPhoto || 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=800&auto=format&fit=crop&q=80',
    facilities: ['CCTV Monitored', 'Covered Porch', 'Wi-Fi Available'],
    eveningPriceEnabled: false,
    eveningPricePerKwh: 14.50,
  })

  const [savedBaseline, setSavedBaseline] = useState({ ...form })
  const [isSaving, setIsSaving] = useState(false)
  const [isLocating, setIsLocating] = useState(false)
  const [isPaused, setIsPaused] = useState(initialData.status === 'PAUSED')

  // Delete modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteInput, setDeleteInput] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  // Fetch real data from backend
  useEffect(() => {
    let isMounted = true
    const loadCharger = async () => {
      try {
        const res = await apiGet(`/chargers/${chargerId}`)
        const data = res?.data || res
        if (data && data.id && isMounted) {
          const slots = data.availabilitySlots || []
          const days = [...new Set(slots.map((s) => s.dayOfWeek || s.day))].sort((a, b) => a - b)
          const availDays = days.length > 0 ? days : [1, 2, 3, 4, 5, 6, 7]

          const firstSlot = slots[0] || {}
          const opStart = firstSlot.startTime || firstSlot.start || '06:00'
          const opEnd = firstSlot.endTime || firstSlot.end || '22:00'

          const qhList = data.quietHours || []
          const hasQuiet = qhList.length > 0
          const qhDays = hasQuiet
            ? [...new Set(qhList.map((q) => q.dayOfWeek || q.day))].sort((a, b) => a - b)
            : [1, 2, 3, 4, 5, 6, 7]
          const qhFirst = qhList[0] || {}

          // Normalize connector
          let conn = data.connectorType || 'TYPE_2'
          if (conn.includes('CCS2') || conn.includes('CCS_2')) conn = 'CCS_2'
          else if (conn.includes('CHADEMO')) conn = 'CHADEMO'
          else if (conn.includes('THREE_PIN') || conn.includes('3-Pin')) conn = 'THREE_PIN'
          else if (conn.includes('BHARAT')) conn = 'BHARAT_AC001'
          else if (conn.includes('TYPE_2') || conn.includes('Type 2')) conn = 'TYPE_2'

          const formatted = {
            id: data.id,
            name: data.title || data.name || '',
            address: data.address || '',
            latitude: data.latitude || 13.08502,
            longitude: data.longitude || 80.21014,
            connectorType: conn,
            powerOutputKw: data.powerOutputKw || 7.4,
            pricePerKwh: data.pricePerKwh ? Number(data.pricePerKwh) : 12.50,
            pricePerHour: data.pricePerHour ? Number(data.pricePerHour) : 0,
            pricingModel: data.pricingModel || 'PER_KWH',
            accessInstructions: data.accessInstructions || data.accessNotes || '',
            checkinPasscode: data.checkinPasscode || '2026',
            status: data.status === 'AVAILABLE' ? 'ACTIVE' : data.status === 'OFFLINE' ? 'PAUSED' : data.status || 'ACTIVE',
            availableDays: availDays,
            operatingStart: opStart,
            operatingEnd: opEnd,
            enableQuietHours: hasQuiet,
            quietDays: qhDays,
            quietStart: qhFirst.quietStart || '22:00',
            quietEnd: qhFirst.quietEnd || '06:00',
            quietReason: qhFirst.reason || 'Residential quiet hours',
            photos: data.photos && data.photos.length > 0 ? data.photos : ['https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=800&auto=format&fit=crop&q=80'],
            coverPhoto: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=800&auto=format&fit=crop&q=80',
            facilities: data.facilities || ['CCTV Monitored', 'Covered Porch', 'Wi-Fi Available'],
            eveningPriceEnabled: false,
            eveningPricePerKwh: 14.50,
          }
          setForm(formatted)
          setSavedBaseline(formatted)
          setIsPaused(formatted.status === 'PAUSED')
        }
      } catch (err) {
        console.warn('Could not fetch charger settings from backend:', err)
      }
    }
    if (chargerId && chargerId !== 'ch-1' && chargerId !== 'ch-2') {
      loadCharger()
    }
    return () => {
      isMounted = false
    }
  }, [chargerId])

  // Check if anything was modified
  const isDirty = JSON.stringify(form) !== JSON.stringify(savedBaseline) || (form.status === 'PAUSED') !== isPaused

  // Toggle available day
  const toggleAvailableDay = (dayId) => {
    setForm((prev) => {
      const current = prev.availableDays || []
      const next = current.includes(dayId) ? current.filter((d) => d !== dayId) : [...current, dayId].sort((a, b) => a - b)
      return { ...prev, availableDays: next }
    })
  }

  // Toggle quiet day
  const toggleQuietDay = (dayId) => {
    setForm((prev) => {
      const current = prev.quietDays || []
      const next = current.includes(dayId) ? current.filter((d) => d !== dayId) : [...current, dayId].sort((a, b) => a - b)
      return { ...prev, quietDays: next }
    })
  }

  // Toggle facility
  const toggleFacility = (facility) => {
    setForm((prev) => {
      const exists = prev.facilities?.includes(facility)
      const next = exists ? prev.facilities.filter((f) => f !== facility) : [...(prev.facilities || []), facility]
      return { ...prev, facilities: next }
    })
  }

  // Geolocation trigger
  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.')
      return
    }
    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false)
        setForm((prev) => ({
          ...prev,
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        }))
        if (onShowToast) onShowToast('Coordinates updated from device GPS.', 'success')
      },
      () => {
        setIsLocating(false)
        alert('Location access denied or unavailable.')
      },
      { timeout: 8000 }
    )
  }

  // Save changes
  const handleSaveChanges = async () => {
    setIsSaving(true)
    try {
      const slots = (form.availableDays || [1, 2, 3, 4, 5, 6, 7]).map((dayNum) => ({
        dayOfWeek: dayNum,
        startTime: form.operatingStart || '06:00',
        endTime: form.operatingEnd || '22:00',
      }))

      const quietHours =
        form.enableQuietHours && form.quietDays && form.quietDays.length > 0
          ? form.quietDays.map((dayNum) => ({
              dayOfWeek: dayNum,
              quietStart: form.quietStart || '22:00',
              quietEnd: form.quietEnd || '06:00',
              reason: form.quietReason?.trim() || 'Residential quiet hours',
            }))
          : []

      const payload = {
        title: form.name.trim(),
        address: form.address.trim(),
        latitude: Number(form.latitude) || 13.08502,
        longitude: Number(form.longitude) || 80.21014,
        connectorType: form.connectorType,
        powerOutputKw: Number(form.powerOutputKw),
        pricePerKwh: Number(form.pricePerKwh),
        pricePerHour: Number(form.pricePerHour) || 0,
        pricingModel: form.pricingModel || 'PER_KWH',
        accessInstructions: (form.accessInstructions || '').trim(),
        checkinPasscode: form.checkinPasscode || '2026',
        status: isPaused ? 'OFFLINE' : 'AVAILABLE',
        slots,
        quietHours,
      }

      await apiPut(`/chargers/${chargerId}`, payload)
      setSavedBaseline({ ...form, status: isPaused ? 'PAUSED' : 'ACTIVE' })
      if (onShowToast) {
        onShowToast(`Charger "${form.name}" updated successfully!`, 'success')
      }
    } catch (err) {
      console.error('Save charger error:', err)
      const errorMsg = err.message || 'Failed to save charger settings'
      if (onShowToast) onShowToast(errorMsg, 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDiscard = () => {
    setForm({ ...savedBaseline })
    setIsPaused(savedBaseline.status === 'PAUSED')
    if (onShowToast) onShowToast('Reset to last saved values', 'info')
  }

  const handleRemovePhoto = (photoUrl) => {
    if (form.photos.length <= 1) {
      alert('The last photo cannot be removed.')
      return
    }
    const updated = form.photos.filter((p) => p !== photoUrl)
    setForm((f) => ({ ...f, photos: updated }))
    if (onShowToast) onShowToast('Photo removed', 'info')
  }

  const handleSetCoverPhoto = (photoUrl) => {
    const remaining = form.photos.filter((p) => p !== photoUrl)
    setForm((f) => ({
      ...f,
      coverPhoto: photoUrl,
      photos: [photoUrl, ...remaining],
    }))
    if (onShowToast) onShowToast('Cover photo updated', 'success')
  }

  const handleApplySuggestedPrice = () => {
    setForm((f) => ({
      ...f,
      pricePerKwh: mockPricingHint.suggestedPrice,
      eveningPricePerKwh: mockPricingHint.suggestedPrice,
      eveningPriceEnabled: true,
    }))
    if (onShowToast) {
      onShowToast(`Price filled with ₹${mockPricingHint.suggestedPrice.toFixed(2)}/kWh. Press Save changes to apply.`, 'info')
    }
  }

  const handleConfirmDelete = async () => {
    if (deleteInput !== form.name) return
    setIsDeleting(true)
    try {
      await apiDelete(`/chargers/${chargerId}`)
      if (onShowToast) onShowToast(`Charger "${form.name}" was permanently deleted.`, 'success')
      router.push('/host/chargers')
    } catch (err) {
      console.error('Delete charger error:', err)
      if (onShowToast) onShowToast(err.message || 'Failed to delete charger', 'error')
    } finally {
      setIsDeleting(false)
      setShowDeleteModal(false)
    }
  }

  return (
    <div style={{ maxWidth: '860px', margin: '0 auto', paddingBottom: '60px' }}>
      {/* ── TOP HEADER & SAVE / DISCARD BAR ───────────────────────────── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            onClick={() => router.push('/host/chargers')}
            style={{
              padding: '6px 10px',
              borderRadius: '6px',
              border: '1px solid #E4DED5',
              background: '#FFFFFF',
              color: '#1E1915',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <ArrowLeft size={13} />
            <span>Chargers</span>
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h1 style={{ fontSize: '20px', fontWeight: 700, color: '#1E1915', margin: 0 }}>
                {form.name || 'Edit Charger'}
              </h1>
              <span
                style={{
                  fontSize: '10.5px',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '4px',
                  background: isPaused ? '#FEF6E7' : '#EBF5EE',
                  color: isPaused ? '#9A5B00' : '#2E7D4F',
                  border: `1px solid ${isPaused ? '#F9DEAF' : '#C3E6CD'}`,
                }}
              >
                {isPaused ? 'PAUSED' : 'ACTIVE'}
              </span>
            </div>
            <span style={{ fontSize: '12.5px', color: '#6F665D' }}>
              Edit hardware specifications, pricing tariffs, weekly schedule, and quiet hours.
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            disabled={!isDirty}
            onClick={handleDiscard}
            style={{
              padding: '7px 14px',
              borderRadius: '6px',
              border: '1px solid #E4DED5',
              background: '#FFFFFF',
              color: isDirty ? '#1E1915' : '#A89F95',
              fontSize: '12px',
              fontWeight: 600,
              cursor: isDirty ? 'pointer' : 'not-allowed',
            }}
          >
            Discard
          </button>
          <button
            type="button"
            disabled={!isDirty || isSaving}
            onClick={handleSaveChanges}
            style={{
              padding: '7px 18px',
              borderRadius: '6px',
              background: isDirty ? '#0d9488' : '#E4DED5',
              color: isDirty ? '#FFFFFF' : '#6F665D',
              border: 'none',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: isDirty ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {isSaving && <Loader2 size={13} className="cb-spin" />}
            <span>Save changes</span>
          </button>
        </div>
      </div>

      {/* ── TABS (Details, Pricing, Schedule, Photos, Danger zone) ─────── */}
      <div
        style={{
          display: 'flex',
          gap: '4px',
          borderBottom: '1px solid #E4DED5',
          marginBottom: '20px',
          overflowX: 'auto',
        }}
      >
        {[
          { key: 'details', label: 'Hardware & Location', icon: Settings },
          { key: 'pricing', label: 'Pricing & Tariffs', icon: DollarSign },
          { key: 'schedule', label: 'Schedule & Quiet Hours', icon: Calendar },
          { key: 'photos', label: 'Photos & Amenities', icon: Camera },
          { key: 'danger', label: 'Danger zone', icon: AlertTriangle },
        ].map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 16px',
                border: 'none',
                background: 'none',
                borderBottom: active ? '2px solid #0d9488' : '2px solid transparent',
                color: active ? '#0d9488' : '#6F665D',
                fontWeight: active ? 700 : 500,
                fontSize: '13px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <Icon size={14} color={active ? '#0d9488' : '#6F665D'} />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* ── TAB 1: HARDWARE & LOCATION ─────────────────────────────────── */}
      {activeTab === 'details' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E4DED5', borderRadius: '8px', padding: '24px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#1E1915', margin: '0 0 4px' }}>
            Hardware Specifications & Premise Location
          </h2>
          <p style={{ fontSize: '12.5px', color: '#6F665D', margin: '0 0 18px' }}>
            Ensure socket specifications and coordinates are up to date so drivers can locate and charge reliably.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                Charger Display Name
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Anna Nagar Home Wallbox #1"
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '13px' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                Premise Street Address
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Door No, Street Name, Area, City"
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '13px' }}
              />
            </div>

            {/* Coordinates Lat / Lng */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915' }}>
                  Geo-Coordinates (Latitude & Longitude)
                </label>
                <button
                  type="button"
                  onClick={handleUseLocation}
                  disabled={isLocating}
                  style={{
                    padding: '4px 8px',
                    borderRadius: '4px',
                    border: '1px solid #E4DED5',
                    background: '#F6F3EE',
                    color: '#3A271C',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: isLocating ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Navigation size={11} />
                  <span>{isLocating ? 'Locating…' : 'Use GPS'}</span>
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <input
                    type="number"
                    step="0.000001"
                    value={form.latitude}
                    onChange={(e) => setForm({ ...form, latitude: parseFloat(e.target.value) || 0 })}
                    placeholder="Latitude (e.g. 13.085020)"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '12.5px', fontFamily: 'monospace' }}
                  />
                </div>
                <div>
                  <input
                    type="number"
                    step="0.000001"
                    value={form.longitude}
                    onChange={(e) => setForm({ ...form, longitude: parseFloat(e.target.value) || 0 })}
                    placeholder="Longitude (e.g. 80.210140)"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '12.5px', fontFamily: 'monospace' }}
                  />
                </div>
              </div>
            </div>

            {/* Connector Type & Power kW */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                  Connector Socket
                </label>
                <select
                  value={form.connectorType}
                  onChange={(e) => setForm({ ...form, connectorType: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid #E4DED5',
                    fontSize: '13px',
                    background: '#FFFFFF',
                  }}
                >
                  <option value="TYPE_2">Type 2 AC (Mennekes - 4-Wheelers)</option>
                  <option value="CCS_2">CCS2 Fast DC (Combined Charging)</option>
                  <option value="CHADEMO">CHAdeMO</option>
                  <option value="THREE_PIN">3-Pin 15A Standard EV Plug (2W / 4W)</option>
                  <option value="BHARAT_AC001">Bharat AC001</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                  Power Output (kW)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  max="350"
                  value={form.powerOutputKw}
                  onChange={(e) => setForm({ ...form, powerOutputKw: parseFloat(e.target.value) || 0 })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '13px' }}
                />
              </div>
            </div>

            {/* Check-in Passcode & Gate Instructions */}
            <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                  Check-in Passcode
                </label>
                <input
                  type="text"
                  maxLength={8}
                  value={form.checkinPasscode}
                  onChange={(e) => setForm({ ...form, checkinPasscode: e.target.value })}
                  placeholder="2026"
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '13px', fontFamily: 'monospace' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                  Access Notes & Ingress Instructions
                </label>
                <textarea
                  rows={2}
                  value={form.accessInstructions}
                  onChange={(e) => setForm({ ...form, accessInstructions: e.target.value })}
                  placeholder="Driveway gate code, which bell to ring, screen passcode instructions…"
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '12.5px', lineHeight: 1.4 }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: PRICING & TARIFFS ───────────────────────────────────── */}
      {activeTab === 'pricing' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E4DED5', borderRadius: '8px', padding: '24px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#1E1915', margin: '0 0 4px' }}>
            Tariff Structure & Billing Model
          </h2>
          <p style={{ fontSize: '12.5px', color: '#6F665D', margin: '0 0 18px' }}>
            Set competitive pricing. Note: Existing confirmed bookings will be charged their originally booked rate.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                  Base Rate per kWh (₹)
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="number"
                    step="0.5"
                    min="5"
                    max="50"
                    value={form.pricePerKwh}
                    onChange={(e) => setForm({ ...form, pricePerKwh: parseFloat(e.target.value) || 0 })}
                    style={{ width: '160px', padding: '8px 12px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '14px', fontWeight: 700 }}
                  />
                  <span style={{ fontSize: '12.5px', color: '#6F665D' }}>/ kWh</span>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                  Base Rate per Hour (₹) (Optional)
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={form.pricePerHour}
                    onChange={(e) => setForm({ ...form, pricePerHour: parseFloat(e.target.value) || 0 })}
                    style={{ width: '160px', padding: '8px 12px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '14px', fontWeight: 700 }}
                  />
                  <span style={{ fontSize: '12.5px', color: '#6F665D' }}>/ hour</span>
                </div>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                Primary Pricing Model
              </label>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, pricingModel: 'PER_KWH' })}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '6px',
                    border: `1.5px solid ${form.pricingModel === 'PER_KWH' ? '#0d9488' : '#E4DED5'}`,
                    background: form.pricingModel === 'PER_KWH' ? '#E6F4F2' : '#FFFFFF',
                    color: form.pricingModel === 'PER_KWH' ? '#0d9488' : '#6F665D',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Per kWh (Energy Consumed)
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, pricingModel: 'PER_HOUR' })}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '6px',
                    border: `1.5px solid ${form.pricingModel === 'PER_HOUR' ? '#0d9488' : '#E4DED5'}`,
                    background: form.pricingModel === 'PER_HOUR' ? '#E6F4F2' : '#FFFFFF',
                    color: form.pricingModel === 'PER_HOUR' ? '#0d9488' : '#6F665D',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Per Hour (Duration Based)
                </button>
              </div>
            </div>

            {/* AI Recommendation Box */}
            <div style={{ border: '1px solid #E4DED5', borderRadius: '6px', padding: '16px', background: '#FAFAF8' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Sparkles size={14} color="#F0A500" />
                  <strong style={{ fontSize: '13px', color: '#1E1915' }}>AI Pricing Recommendation</strong>
                </div>
                <button
                  type="button"
                  onClick={handleApplySuggestedPrice}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '4px',
                    background: '#F0A500',
                    color: '#3A271C',
                    border: 'none',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Apply suggested ₹{mockPricingHint.suggestedPrice.toFixed(2)}
                </button>
              </div>
              <p style={{ fontSize: '12px', color: '#6F665D', margin: 0, lineHeight: 1.4 }}>
                {mockPricingHint.reason}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 3: SCHEDULE & QUIET HOURS ─────────────────────────────── */}
      {activeTab === 'schedule' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E4DED5', borderRadius: '8px', padding: '24px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#1E1915', margin: '0 0 4px' }}>
            Weekly Operating Schedule & Quiet Hours
          </h2>
          <p style={{ fontSize: '12.5px', color: '#6F665D', margin: '0 0 18px' }}>
            Customize which days and hours drivers can book this charger, and set residential blackout hours.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Available Days */}
            <div style={{ padding: '16px', background: '#FDFBF9', borderRadius: '8px', border: '1px solid #E4DED5' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                <div>
                  <strong style={{ fontSize: '13.5px', color: '#1E1915', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Calendar size={15} color="#0d9488" />
                    Available Days
                  </strong>
                  <span style={{ fontSize: '12px', color: '#6F665D' }}>
                    Select which days drivers can book this charger
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, availableDays: [1, 2, 3, 4, 5, 6, 7] })}
                    style={{
                      padding: '4px 9px',
                      fontSize: '11px',
                      fontWeight: 600,
                      borderRadius: '4px',
                      border: '1px solid #E4DED5',
                      background: form.availableDays?.length === 7 ? '#0d9488' : '#FFFFFF',
                      color: form.availableDays?.length === 7 ? '#FFFFFF' : '#3A271C',
                      cursor: 'pointer',
                    }}
                  >
                    All Days
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, availableDays: [1, 2, 3, 4, 5] })}
                    style={{
                      padding: '4px 9px',
                      fontSize: '11px',
                      fontWeight: 600,
                      borderRadius: '4px',
                      border: '1px solid #E4DED5',
                      background: form.availableDays?.length === 5 && !form.availableDays?.includes(6) ? '#0d9488' : '#FFFFFF',
                      color: form.availableDays?.length === 5 && !form.availableDays?.includes(6) ? '#FFFFFF' : '#3A271C',
                      cursor: 'pointer',
                    }}
                  >
                    Weekdays
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, availableDays: [6, 7] })}
                    style={{
                      padding: '4px 9px',
                      fontSize: '11px',
                      fontWeight: 600,
                      borderRadius: '4px',
                      border: '1px solid #E4DED5',
                      background: form.availableDays?.length === 2 && form.availableDays?.includes(6) ? '#0d9488' : '#FFFFFF',
                      color: form.availableDays?.length === 2 && form.availableDays?.includes(6) ? '#FFFFFF' : '#3A271C',
                      cursor: 'pointer',
                    }}
                  >
                    Weekends
                  </button>
                </div>
              </div>

              {/* 7 Day Chips */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '8px', marginBottom: '14px' }}>
                {ALL_DAYS.map((d) => {
                  const isSelected = form.availableDays?.includes(d.id)
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => toggleAvailableDay(d.id)}
                      style={{
                        padding: '10px 4px',
                        borderRadius: '6px',
                        border: `1.5px solid ${isSelected ? '#0d9488' : '#E4DED5'}`,
                        background: isSelected ? '#E6F4F2' : '#FFFFFF',
                        color: isSelected ? '#0d9488' : '#6F665D',
                        fontWeight: isSelected ? 700 : 500,
                        fontSize: '12px',
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ fontSize: '13px', fontWeight: 700 }}>{d.short}</div>
                      <div style={{ fontSize: '10px', marginTop: '2px', opacity: 0.8 }}>
                        {isSelected ? 'Open' : 'Off'}
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* Operating Hours */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', fontSize: '12.5px', background: '#FFFFFF', padding: '10px 14px', borderRadius: '6px', border: '1px solid #E4DED5' }}>
                <span>Operating hours:</span>
                <input
                  type="time"
                  value={form.operatingStart}
                  onChange={(e) => setForm({ ...form, operatingStart: e.target.value })}
                  style={{ padding: '5px 8px', borderRadius: '4px', border: '1px solid #E4DED5', fontSize: '12.5px', fontWeight: 600 }}
                />
                <span>to</span>
                <input
                  type="time"
                  value={form.operatingEnd}
                  onChange={(e) => setForm({ ...form, operatingEnd: e.target.value })}
                  style={{ padding: '5px 8px', borderRadius: '4px', border: '1px solid #E4DED5', fontSize: '12.5px', fontWeight: 600 }}
                />
                <div style={{ marginLeft: 'auto', display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, operatingStart: '00:00', operatingEnd: '23:59' })}
                    style={{ padding: '3px 8px', borderRadius: '4px', border: '1px solid #E4DED5', background: '#F6F3EE', fontSize: '11px', cursor: 'pointer', fontWeight: 600 }}
                  >
                    24h
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, operatingStart: '06:00', operatingEnd: '22:00' })}
                    style={{ padding: '3px 8px', borderRadius: '4px', border: '1px solid #E4DED5', background: '#F6F3EE', fontSize: '11px', cursor: 'pointer', fontWeight: 600 }}
                  >
                    06:00 - 22:00
                  </button>
                </div>
              </div>
            </div>

            {/* Residential Quiet Hours */}
            <div style={{ padding: '16px', background: '#FFFFFF', borderRadius: '8px', border: '1px solid #E4DED5' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <div>
                  <strong style={{ fontSize: '13.5px', color: '#1E1915', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Moon size={15} color="#351c15" />
                    Residential Quiet Hours
                  </strong>
                  <span style={{ display: 'block', fontSize: '12px', color: '#6F665D' }}>
                    Overnight blackout to stop vehicle ingress, headlight sweep, and cooling fan noise
                  </span>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '12.5px', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={form.enableQuietHours}
                    onChange={(e) => setForm({ ...form, enableQuietHours: e.target.checked })}
                    style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                  />
                  <span>Enable</span>
                </label>
              </div>

              {form.enableQuietHours && (
                <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px dashed #E4DED5', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {/* Quiet Days */}
                  <div>
                    <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#3A271C', display: 'block', marginBottom: '6px' }}>
                      Apply Quiet Hours on these nights:
                    </span>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {ALL_DAYS.map((d) => {
                        const isQuiet = form.quietDays?.includes(d.id)
                        return (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => toggleQuietDay(d.id)}
                            style={{
                              padding: '5px 10px',
                              borderRadius: '4px',
                              border: `1px solid ${isQuiet ? '#351c15' : '#E4DED5'}`,
                              background: isQuiet ? '#351c15' : '#FFFFFF',
                              color: isQuiet ? '#FFFFFF' : '#6F665D',
                              fontSize: '11px',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            {d.short}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Blackout Timings */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '12.5px', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600 }}>Blackout window:</span>
                    <input
                      type="time"
                      value={form.quietStart}
                      onChange={(e) => setForm({ ...form, quietStart: e.target.value })}
                      style={{ padding: '4px 8px', borderRadius: '4px', border: '1px solid #E4DED5', fontSize: '12px' }}
                    />
                    <span>to</span>
                    <input
                      type="time"
                      value={form.quietEnd}
                      onChange={(e) => setForm({ ...form, quietEnd: e.target.value })}
                      style={{ padding: '4px 8px', borderRadius: '4px', border: '1px solid #E4DED5', fontSize: '12px' }}
                    />
                  </div>

                  {/* Quiet Reason */}
                  <div>
                    <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, color: '#3A271C', marginBottom: '4px' }}>
                      Reason displayed to drivers:
                    </label>
                    <input
                      type="text"
                      value={form.quietReason}
                      onChange={(e) => setForm({ ...form, quietReason: e.target.value })}
                      placeholder="e.g. Residential quiet hours, Gate locked overnight"
                      style={{ width: '100%', padding: '6px 10px', borderRadius: '4px', border: '1px solid #E4DED5', fontSize: '12px', marginBottom: '6px' }}
                    />
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {['Residential quiet hours', 'Apartment complex policy', 'Gate locked overnight', 'Host family sleeping hours'].map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setForm({ ...form, quietReason: r })}
                          style={{
                            padding: '3px 8px',
                            borderRadius: '12px',
                            border: '1px solid #E4DED5',
                            background: form.quietReason === r ? '#FEF3C7' : '#F6F3EE',
                            color: '#3A271C',
                            fontSize: '10.5px',
                            cursor: 'pointer',
                          }}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 4: PHOTOS & AMENITIES ──────────────────────────────────── */}
      {activeTab === 'photos' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E4DED5', borderRadius: '8px', padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#1E1915', margin: '0 0 2px' }}>
                Hardware & Parking Bay Photos
              </h3>
              <span style={{ fontSize: '12px', color: '#6F665D' }}>
                Click "Set cover" to choose the thumbnail drivers see in map searches.
              </span>
            </div>
            <label
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: '1px solid #E4DED5',
                background: '#F6F3EE',
                color: '#1E1915',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Upload size={14} />
              <span>Upload photo</span>
              <input
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) {
                    const sample = URL.createObjectURL(f)
                    setForm((prev) => ({ ...prev, photos: [...prev.photos, sample] }))
                  }
                }}
              />
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px', marginBottom: '20px' }}>
            {form.photos.map((photo, pIdx) => {
              const isCover = pIdx === 0
              return (
                <div
                  key={pIdx}
                  style={{
                    position: 'relative',
                    height: '140px',
                    borderRadius: '6px',
                    overflow: 'hidden',
                    border: '1px solid #E4DED5',
                  }}
                >
                  <img src={photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  {isCover && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '8px',
                        left: '8px',
                        background: '#3A271C',
                        color: '#F0A500',
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: '4px',
                      }}
                    >
                      Cover Photo
                    </span>
                  )}

                  <div
                    style={{
                      position: 'absolute',
                      bottom: '8px',
                      left: '8px',
                      right: '8px',
                      display: 'flex',
                      gap: '6px',
                    }}
                  >
                    {!isCover && (
                      <button
                        type="button"
                        onClick={() => handleSetCoverPhoto(photo)}
                        style={{
                          flex: 1,
                          padding: '4px',
                          borderRadius: '4px',
                          background: 'rgba(30, 25, 21, 0.85)',
                          color: '#FFFFFF',
                          border: 'none',
                          fontSize: '10.5px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Set cover
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(photo)}
                      style={{
                        padding: '4px 8px',
                        borderRadius: '4px',
                        background: 'rgba(180, 35, 35, 0.85)',
                        color: '#FFFFFF',
                        border: 'none',
                        fontSize: '10.5px',
                        cursor: 'pointer',
                      }}
                      title="Remove photo"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Premise Amenities */}
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '8px' }}>
              Premise Amenities
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
              {FACILITY_OPTIONS.map((fac) => {
                const checked = form.facilities?.includes(fac)
                return (
                  <label
                    key={fac}
                    onClick={() => toggleFacility(fac)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 12px',
                      border: `1px solid ${checked ? '#0d9488' : '#E4DED5'}`,
                      borderRadius: '6px',
                      background: checked ? '#E6F4F2' : '#FFFFFF',
                      fontSize: '12.5px',
                      cursor: 'pointer',
                    }}
                  >
                    <input type="checkbox" checked={checked} readOnly />
                    <span>{fac}</span>
                  </label>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 5: DANGER ZONE ─────────────────────────────────────────── */}
      {activeTab === 'danger' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #F4BDBA', borderRadius: '8px', padding: '24px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#B42323', margin: '0 0 4px' }}>
            Danger zone
          </h3>
          <p style={{ fontSize: '12.5px', color: '#6F665D', margin: '0 0 20px' }}>
            Actions here affect driver availability and your listing visibility immediately.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '16px', borderBottom: '1px solid #E4DED5' }}>
              <div>
                <strong style={{ fontSize: '13px', color: '#1E1915' }}>
                  {isPaused ? 'Resume this charger' : 'Pause this charger'}
                </strong>
                <span style={{ display: 'block', fontSize: '11.5px', color: '#6F665D' }}>
                  {isPaused ? 'Make charger visible again to nearby drivers.' : 'Temporarily hides charger from discovery while honoring existing bookings.'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsPaused(!isPaused)}
                style={{
                  padding: '7px 14px',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  background: isPaused ? '#EBF5EE' : '#FFFFFF',
                  color: isPaused ? '#2E7D4F' : '#3A271C',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {isPaused ? 'Resume' : 'Pause'}
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <strong style={{ fontSize: '13px', color: '#B42323' }}>
                  Delete charger permanently
                </strong>
                <span style={{ display: 'block', fontSize: '11.5px', color: '#6F665D' }}>
                  Removes all slot schedules, pricing policies, and telematics logs.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeleteInput('')
                  setShowDeleteModal(true)
                }}
                style={{
                  padding: '7px 14px',
                  borderRadius: '6px',
                  background: '#FBEAE9',
                  color: '#B42323',
                  border: '1px solid #F4BDBA',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Delete charger
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── DELETE MODAL ────────────────────────────────────────────────── */}
      {showDeleteModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.5)',
            zIndex: 100,
            display: 'grid',
            placeItems: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              width: '460px',
              maxWidth: '100%',
              background: '#FFFFFF',
              borderRadius: '8px',
              border: '1px solid #E4DED5',
              padding: '24px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <AlertTriangle size={18} color="#B42323" />
              <strong style={{ fontSize: '15px', color: '#B42323' }}>
                Permanently delete "{form.name}"?
              </strong>
            </div>
            <p style={{ fontSize: '12.5px', color: '#6F665D', margin: '0 0 16px', lineHeight: 1.4 }}>
              This action cannot be undone. To confirm, type the exact charger name <strong>"{form.name}"</strong> below:
            </p>
            <input
              type="text"
              value={deleteInput}
              onChange={(e) => setDeleteInput(e.target.value)}
              placeholder={form.name}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '6px',
                border: '1px solid #E4DED5',
                fontSize: '13px',
                marginBottom: '16px',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                style={{
                  padding: '7px 14px',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  background: '#FFFFFF',
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteInput !== form.name || isDeleting}
                onClick={handleConfirmDelete}
                style={{
                  padding: '7px 16px',
                  borderRadius: '6px',
                  background: deleteInput === form.name ? '#B42323' : '#E4DED5',
                  color: deleteInput === form.name ? '#FFFFFF' : '#6F665D',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: deleteInput === form.name ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                {isDeleting && <Loader2 size={13} className="cb-spin" />}
                <span>Permanently delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
