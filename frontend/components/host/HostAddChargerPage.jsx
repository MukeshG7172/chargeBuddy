'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import {
  MapPin,
  Zap,
  Camera,
  Calendar,
  Check,
  ArrowRight,
  ArrowLeft,
  Navigation,
  Sparkles,
  Upload,
  Trash2,
  AlertTriangle,
  Loader2,
  X,
  Clock,
  Moon,
  Info,
} from 'lucide-react'
import { apiPost } from '@/lib/api'
import { mockHostChargers } from '@/src/mocks/host'

const DynamicLocationPicker = dynamic(() => import('@/components/map/LocationPickerMap'), {
  ssr: false,
  loading: () => (
    <div style={{ height: '240px', background: '#F6F3EE', borderRadius: '6px', display: 'grid', placeItems: 'center', fontSize: '12px', color: '#6F665D' }}>
      Loading map pin selector…
    </div>
  ),
})

const ALL_DAYS = [
  { id: 1, short: 'Mon', full: 'Monday' },
  { id: 2, short: 'Tue', full: 'Tuesday' },
  { id: 3, short: 'Wed', full: 'Wednesday' },
  { id: 4, short: 'Thu', full: 'Thursday' },
  { id: 5, short: 'Fri', full: 'Friday' },
  { id: 6, short: 'Sat', full: 'Saturday' },
  { id: 7, short: 'Sun', full: 'Sunday' },
]

export default function HostAddChargerPage({ onShowToast }) {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(1) // 1 to 4
  const [isPublishing, setIsPublishing] = useState(false)
  const [isLocating, setIsLocating] = useState(false)
  const [suggestingPrice, setSuggestingPrice] = useState(false)
  const [priceSuggestionNote, setPriceSuggestionNote] = useState('')
  const [publishError, setPublishError] = useState('')

  // Day Availability & Timings Customization
  const [availableDays, setAvailableDays] = useState([1, 2, 3, 4, 5, 6, 7])
  const [timingMode, setTimingMode] = useState('SAME') // 'SAME' | 'CUSTOM'
  const [customTimings, setCustomTimings] = useState({
    1: { start: '06:00', end: '22:00' },
    2: { start: '06:00', end: '22:00' },
    3: { start: '06:00', end: '22:00' },
    4: { start: '06:00', end: '22:00' },
    5: { start: '06:00', end: '22:00' },
    6: { start: '06:00', end: '22:00' },
    7: { start: '06:00', end: '22:00' },
  })

  // Quiet Hours Customization
  const [quietDays, setQuietDays] = useState([1, 2, 3, 4, 5, 6, 7])

  // Form State across the 4 steps
  const [form, setForm] = useState({
    // Step 1: Location
    address: 'Plot 42, 2nd Avenue, Anna Nagar East, Chennai',
    pincode: '600040',
    lat: 13.085020,
    lng: 80.210140,
    gridArea: 'Chennai West - Anna Nagar East (Zone 8)',

    // Step 2: Charger Hardware & Pricing
    name: '',
    connectorType: 'Type 2 AC',
    powerOutputKw: 7.4,
    pricePerKwh: 12.50,
    accessNotes: 'Enter 6-digit PIN on wallbox screen. Driveway gate open 06:00 to 22:00.',

    // Step 3: Photos & Facilities
    photos: [
      'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=800&auto=format&fit=crop&q=80',
    ],
    facilities: ['CCTV Monitored', 'Covered Porch', 'Wi-Fi Available'],

    // Step 4: Schedule & Quiet Hours
    operatingStart: '06:00',
    operatingEnd: '22:00',
    enableQuietHours: true,
    quietStart: '22:00',
    quietEnd: '06:00',
    quietReason: 'Residential quiet hours',
  })

  const [stepErrors, setStepErrors] = useState({})

  // Step Validation logic
  const validateStep = (step) => {
    const errs = {}
    if (step === 1) {
      if (!form.address.trim()) errs.address = 'Street address is required.'
      if (!/^\d{6}$/.test(form.pincode.trim())) errs.pincode = 'Valid 6-digit postal PIN is required.'
    } else if (step === 2) {
      if (!form.name.trim()) errs.name = 'Charger name or title is required.'
      if (form.pricePerKwh < 5 || form.pricePerKwh > 50) {
        errs.pricePerKwh = 'Price must be between ₹5 and ₹50 per kWh.'
      }
      if (form.powerOutputKw < 1 || form.powerOutputKw > 350) {
        errs.powerOutputKw = 'Power output must be between 1 and 350 kW.'
      }
      if (!form.accessNotes.trim()) errs.accessNotes = 'Gate access and start instructions are required.'
    } else if (step === 3) {
      if (form.photos.length === 0) {
        errs.photos = 'Please provide at least one photo of the charger.'
      }
    }
    setStepErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((s) => Math.min(s + 1, 4))
    }
  }

  const handleBack = () => {
    setCurrentStep((s) => Math.max(s - 1, 1))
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
        const { latitude, longitude } = pos.coords
        setForm((f) => ({
          ...f,
          lat: Number(latitude.toFixed(6)),
          lng: Number(longitude.toFixed(6)),
          gridArea: 'Detected via GPS (Anna Nagar Sector)',
        }))
        if (onShowToast) onShowToast('Location pinned from your device GPS', 'success')
      },
      (err) => {
        setIsLocating(false)
        alert('Location blocked or unavailable. Please search the address instead.')
      },
      { timeout: 8000 }
    )
  }

  // Suggest Price AI trigger
  const handleSuggestPrice = () => {
    setSuggestingPrice(true)
    setTimeout(() => {
      setSuggestingPrice(false)
      setForm((f) => ({ ...f, pricePerKwh: 13.00 }))
      setPriceSuggestionNote('Nearby residential AC chargers in Anna Nagar charge ₹12 to ₹15/kWh.')
    }, 400)
  }

  // Handle Photo addition (simulate upload)
  const handleAddPhoto = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (form.photos.length >= 5) {
      alert('Maximum 5 photos allowed.')
      return
    }
    const sampleUrl = URL.createObjectURL(file)
    setForm((f) => ({ ...f, photos: [...f.photos, sampleUrl] }))
  }

  const handleRemovePhoto = (index) => {
    if (form.photos.length <= 1) {
      alert('You must keep at least one photo for driver discovery.')
      return
    }
    setForm((f) => ({ ...f, photos: f.photos.filter((_, idx) => idx !== index) }))
  }

  // Toggle Facility checkbox
  const toggleFacility = (facility) => {
    const exists = form.facilities.includes(facility)
    setForm((f) => ({
      ...f,
      facilities: exists ? f.facilities.filter((item) => item !== facility) : [...f.facilities, facility],
    }))
  }

  // Toggle available day
  const toggleAvailableDay = (dayId) => {
    setAvailableDays((prev) =>
      prev.includes(dayId) ? prev.filter((d) => d !== dayId) : [...prev, dayId].sort((a, b) => a - b)
    )
  }

  // Toggle quiet day
  const toggleQuietDay = (dayId) => {
    setQuietDays((prev) =>
      prev.includes(dayId) ? prev.filter((d) => d !== dayId) : [...prev, dayId].sort((a, b) => a - b)
    )
  }

  // Map connector string to backend enum
  const mapConnector = (str) => {
    if (!str) return 'TYPE_2'
    if (str.includes('CCS2')) return 'CCS_2'
    if (str.includes('CHAdeMO')) return 'CHADEMO'
    if (str.includes('3-Pin')) return 'THREE_PIN'
    if (str.includes('Bharat')) return 'BHARAT_AC001'
    return 'TYPE_2'
  }

  // Build slots array for payload
  const buildSlotsPayload = () => {
    return availableDays.map((dayNum) => {
      const start = timingMode === 'CUSTOM' ? (customTimings[dayNum]?.start || '06:00') : form.operatingStart
      const end = timingMode === 'CUSTOM' ? (customTimings[dayNum]?.end || '22:00') : form.operatingEnd
      return {
        dayOfWeek: dayNum,
        startTime: start,
        endTime: end,
      }
    })
  }

  // Build quiet hours array for payload
  const buildQuietHoursPayload = () => {
    if (!form.enableQuietHours || quietDays.length === 0) return []
    return quietDays.map((dayNum) => ({
      dayOfWeek: dayNum,
      quietStart: form.quietStart,
      quietEnd: form.quietEnd,
      reason: form.quietReason?.trim() || 'Residential quiet hours',
    }))
  }

  // Final Publish Charger
  const handlePublish = async () => {
    setPublishError('')
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return

    if (availableDays.length === 0) {
      setPublishError('Please select at least one day when your charger is available.')
      return
    }

    setIsPublishing(true)
    try {
      const slots = buildSlotsPayload()
      const quietHours = buildQuietHoursPayload()

      const payload = {
        title: form.name.trim(),
        address: form.address.trim(),
        latitude: Number(form.lat),
        longitude: Number(form.lng),
        connectorType: mapConnector(form.connectorType),
        powerOutputKw: Number(form.powerOutputKw),
        pricePerKwh: Number(form.pricePerKwh),
        pricingModel: 'PER_KWH',
        accessInstructions: form.accessNotes?.trim() || 'Driveway charger, ring bell or use PIN.',
        checkinPasscode: '2026',
        status: 'AVAILABLE',
        slots,
        quietHours,
      }

      const res = await apiPost('/chargers', payload)
      if (onShowToast) {
        onShowToast(`Charger "${form.name || 'Community Wallbox'}" published successfully!`, 'success')
      }
      router.push('/host/chargers')
    } catch (err) {
      console.error('Publish charger error:', err)
      const msg = err.message || 'Failed to publish charger. Please check your inputs and try again.'
      setPublishError(msg)
      if (onShowToast) {
        onShowToast(msg, 'error')
      }
    } finally {
      setIsPublishing(false)
    }
  }

  // Save as Draft
  const handleSaveDraft = async () => {
    setPublishError('')
    if (!form.name.trim() || !form.address.trim()) {
      if (onShowToast) onShowToast('Please provide at least a name and address to save draft.', 'error')
      return
    }

    try {
      const slots = buildSlotsPayload()
      const quietHours = buildQuietHoursPayload()

      const payload = {
        title: form.name.trim(),
        address: form.address.trim(),
        latitude: Number(form.lat) || 13.08502,
        longitude: Number(form.lng) || 80.21014,
        connectorType: mapConnector(form.connectorType),
        powerOutputKw: Number(form.powerOutputKw) || 7.4,
        pricePerKwh: Number(form.pricePerKwh) || 12.50,
        pricingModel: 'PER_KWH',
        accessInstructions: form.accessNotes?.trim() || '',
        checkinPasscode: '2026',
        status: 'OFFLINE',
        slots,
        quietHours,
      }

      await apiPost('/chargers', payload)
      if (onShowToast) {
        onShowToast('Charger saved as draft (paused/offline).', 'info')
      }
      router.push('/host/chargers')
    } catch (err) {
      console.error('Save draft error:', err)
      if (onShowToast) onShowToast(err.message || 'Failed to save draft', 'error')
    }
  }

  const steps = [
    { num: 1, title: 'Location' },
    { num: 2, title: 'Charger specs' },
    { num: 3, title: 'Photos & facilities' },
    { num: 4, title: 'Schedule & publish' },
  ]

  const facilityOptions = [
    'CCTV Monitored',
    'Covered Porch',
    'Wi-Fi Available',
    'Restroom Access',
    'Security Gate',
  ]

  return (
    <div style={{ maxWidth: '820px', margin: '0 auto', paddingBottom: '90px' }}>
      {/* ── HEADER ──────────────────────────────────────────────────────── */}
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#1E1915', margin: '0 0 4px' }}>
          Add community charger
        </h1>
        <span style={{ fontSize: '13px', color: '#6F665D' }}>
          List your home wallbox or commercial plug on the neighborhood EV network.
        </span>
      </div>

      {/* ── SLIM STEPPER BAR ────────────────────────────────────────────── */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #E4DED5',
          borderRadius: '8px',
          padding: '14px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '24px',
        }}
      >
        {steps.map((st, sIdx) => {
          const isActive = currentStep === st.num
          const isDone = currentStep > st.num

          return (
            <div key={st.num} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div
                style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '50%',
                  background: isDone ? '#2E7D4F' : isActive ? '#F0A500' : '#E4DED5',
                  color: isDone || isActive ? (isDone ? '#FFFFFF' : '#3A271C') : '#6F665D',
                  fontSize: '11px',
                  fontWeight: 700,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                {isDone ? <Check size={13} /> : st.num}
              </div>
              <span
                style={{
                  fontSize: '12.5px',
                  fontWeight: isActive ? 700 : 500,
                  color: isActive ? '#1E1915' : '#6F665D',
                }}
              >
                {st.title}
              </span>
              {sIdx < steps.length - 1 && (
                <div style={{ width: '40px', height: '1px', background: '#E4DED5', marginLeft: '12px' }} />
              )}
            </div>
          )
        })}
      </div>

      {/* ── STEP 1: LOCATION ────────────────────────────────────────────── */}
      {currentStep === 1 && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E4DED5', borderRadius: '8px', padding: '24px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#1E1915', margin: '0 0 4px' }}>
            1. Installation Premise & Location
          </h2>
          <p style={{ fontSize: '12.5px', color: '#6F665D', margin: '0 0 18px' }}>
            Drivers in your designated neighborhood grid area will be matched to this coordinate.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Street Address */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                Address Line
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Door No, Street Name, Area"
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: `1px solid ${stepErrors.address ? '#B42323' : '#E4DED5'}`,
                  fontSize: '13px',
                }}
              />
              {stepErrors.address && (
                <span style={{ fontSize: '11px', color: '#B42323', marginTop: '4px', display: 'block' }}>
                  {stepErrors.address}
                </span>
              )}
            </div>

            {/* Postal PIN Code */}
            <div style={{ width: '200px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                PIN Code
              </label>
              <input
                type="text"
                maxLength={6}
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                placeholder="600040"
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: `1px solid ${stepErrors.pincode ? '#B42323' : '#E4DED5'}`,
                  fontSize: '13px',
                  fontFamily: 'monospace',
                }}
              />
              {stepErrors.pincode && (
                <span style={{ fontSize: '11px', color: '#B42323', marginTop: '4px', display: 'block' }}>
                  {stepErrors.pincode}
                </span>
              )}
            </div>

            {/* Map Pin Picker & Geolocation Button */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915' }}>
                  Drag Pin to Exact Parking / Gate Spot
                </label>
                <button
                  type="button"
                  onClick={handleUseLocation}
                  disabled={isLocating}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: '1px solid #E4DED5',
                    background: '#F6F3EE',
                    color: '#3A271C',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    cursor: isLocating ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  <Navigation size={12} />
                  <span>{isLocating ? 'Locating…' : 'Use my location'}</span>
                </button>
              </div>

              <div style={{ border: '1px solid #E4DED5', borderRadius: '6px', overflow: 'hidden' }}>
                <DynamicLocationPicker
                  initialLat={form.lat}
                  initialLng={form.lng}
                  onLocationChange={({ lat, lng, address }) => {
                    setForm((f) => ({
                      ...f,
                      lat,
                      lng,
                      ...(address ? { address } : {}),
                    }))
                  }}
                />
              </div>

              <div
                style={{
                  marginTop: '10px',
                  padding: '10px 14px',
                  background: '#F6F3EE',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  fontSize: '12px',
                  color: '#6F665D',
                }}
              >
                <strong>Detected Grid Area:</strong> {form.gridArea} (Coordinates: {form.lat.toFixed(4)}, {form.lng.toFixed(4)})
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── STEP 2: CHARGER SPECS ────────────────────────────────────────── */}
      {currentStep === 2 && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E4DED5', borderRadius: '8px', padding: '24px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#1E1915', margin: '0 0 4px' }}>
            2. Charger Hardware & Pricing
          </h2>
          <p style={{ fontSize: '12.5px', color: '#6F665D', margin: '0 0 18px' }}>
            Set accurate connector specifications so drivers only book compatible vehicles.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Charger Title */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                Charger Display Name
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Anna Nagar Home Wallbox #1"
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: `1px solid ${stepErrors.name ? '#B42323' : '#E4DED5'}`,
                  fontSize: '13px',
                }}
              />
              {stepErrors.name && (
                <span style={{ fontSize: '11px', color: '#B42323', marginTop: '4px', display: 'block' }}>
                  {stepErrors.name}
                </span>
              )}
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
                  <option value="Type 2 AC">Type 2 AC (Mennekes - 4-Wheelers)</option>
                  <option value="CCS2 Fast DC">CCS2 Fast DC (Combined Charging)</option>
                  <option value="CHAdeMO">CHAdeMO</option>
                  <option value="3-Pin 15A Socket">3-Pin 15A Standard EV Plug (2W / 4W)</option>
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
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: `1px solid ${stepErrors.powerOutputKw ? '#B42323' : '#E4DED5'}`,
                    fontSize: '13px',
                  }}
                />
              </div>
            </div>

            {/* Price per kWh & AI Suggestion Button */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915' }}>
                  Price per kWh (₹5 to ₹50)
                </label>
                <button
                  type="button"
                  onClick={handleSuggestPrice}
                  disabled={suggestingPrice}
                  style={{
                    padding: '4px 8px',
                    borderRadius: '6px',
                    border: 'none',
                    background: '#F6F3EE',
                    color: '#3A271C',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Sparkles size={12} color="#F0A500" />
                  <span>{suggestingPrice ? 'Calculating…' : 'Suggest a price'}</span>
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ position: 'relative', width: '200px' }}>
                  <span style={{ position: 'absolute', left: '10px', top: '8px', color: '#6F665D', fontWeight: 700 }}>₹</span>
                  <input
                    type="number"
                    step="0.50"
                    min="5"
                    max="50"
                    value={form.pricePerKwh}
                    onChange={(e) => setForm({ ...form, pricePerKwh: parseFloat(e.target.value) || 0 })}
                    style={{
                      width: '100%',
                      padding: '8px 12px 8px 24px',
                      borderRadius: '6px',
                      border: `1px solid ${stepErrors.pricePerKwh ? '#B42323' : '#E4DED5'}`,
                      fontSize: '13px',
                      fontWeight: 700,
                    }}
                  />
                </div>
                <span style={{ fontSize: '12px', color: '#6F665D' }}>per kWh (inclusive of grid cost + markup)</span>
              </div>
              {priceSuggestionNote && (
                <span style={{ fontSize: '11px', color: '#2E7D4F', marginTop: '4px', display: 'block', fontWeight: 600 }}>
                  💡 {priceSuggestionNote}
                </span>
              )}
              {stepErrors.pricePerKwh && (
                <span style={{ fontSize: '11px', color: '#B42323', marginTop: '4px', display: 'block' }}>
                  {stepErrors.pricePerKwh}
                </span>
              )}
            </div>

            {/* Access Notes */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                Access Notes & Gate Instructions
              </label>
              <textarea
                rows={3}
                value={form.accessNotes}
                onChange={(e) => setForm({ ...form, accessNotes: e.target.value })}
                placeholder="Gate timings, which bell to ring, wallbox touchscreen passcode instructions…"
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: `1px solid ${stepErrors.accessNotes ? '#B42323' : '#E4DED5'}`,
                  fontSize: '12.5px',
                  lineHeight: 1.4,
                  outline: 'none',
                }}
              />
              {stepErrors.accessNotes && (
                <span style={{ fontSize: '11px', color: '#B42323', marginTop: '4px', display: 'block' }}>
                  {stepErrors.accessNotes}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── STEP 3: PHOTOS & FACILITIES ──────────────────────────────────── */}
      {currentStep === 3 && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E4DED5', borderRadius: '8px', padding: '24px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#1E1915', margin: '0 0 4px' }}>
            3. Photos and Facilities
          </h2>
          <p style={{ fontSize: '12.5px', color: '#6F665D', margin: '0 0 18px' }}>
            Up to 5 photos (first photo will be used as the cover on driver search cards).
          </p>

          {/* Photo Grid */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '8px' }}>
              Charger Gallery (Max 5 photos)
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
              {form.photos.map((photo, pIdx) => (
                <div
                  key={pIdx}
                  style={{
                    position: 'relative',
                    height: '110px',
                    borderRadius: '6px',
                    overflow: 'hidden',
                    border: '1px solid #E4DED5',
                  }}
                >
                  <img src={photo} alt={`Photo ${pIdx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  {pIdx === 0 && (
                    <span
                      style={{
                        position: 'absolute',
                        bottom: '6px',
                        left: '6px',
                        background: '#3A271C',
                        color: '#F0A500',
                        fontSize: '9.5px',
                        fontWeight: 700,
                        padding: '2px 6px',
                        borderRadius: '4px',
                      }}
                    >
                      Cover Photo
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(pIdx)}
                    style={{
                      position: 'absolute',
                      top: '6px',
                      right: '6px',
                      background: 'rgba(30, 25, 21, 0.7)',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '4px',
                      width: '22px',
                      height: '22px',
                      display: 'grid',
                      placeItems: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}

              {form.photos.length < 5 && (
                <label
                  style={{
                    height: '110px',
                    borderRadius: '6px',
                    border: '1.5px dashed #E4DED5',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    background: '#F6F3EE',
                    fontSize: '11.5px',
                    color: '#6F665D',
                    gap: '4px',
                  }}
                >
                  <input type="file" accept="image/*" onChange={handleAddPhoto} style={{ display: 'none' }} />
                  <Upload size={18} />
                  <span>Upload photo</span>
                </label>
              )}
            </div>
            {stepErrors.photos && (
              <span style={{ fontSize: '11px', color: '#B42323', marginTop: '6px', display: 'block' }}>
                {stepErrors.photos}
              </span>
            )}
          </div>

          {/* Facility Checkboxes */}
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '8px' }}>
              Premise Amenities
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
              {facilityOptions.map((fac) => {
                const checked = form.facilities.includes(fac)
                return (
                  <label
                    key={fac}
                    onClick={() => toggleFacility(fac)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 12px',
                      border: `1px solid ${checked ? '#3A271C' : '#E4DED5'}`,
                      borderRadius: '6px',
                      background: checked ? '#F6F3EE' : '#FFFFFF',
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

      {/* ── STEP 4: SCHEDULE & SUMMARY ───────────────────────────────────── */}
      {currentStep === 4 && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E4DED5', borderRadius: '8px', padding: '24px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#1E1915', margin: '0 0 4px' }}>
            4. Weekly Schedule & Quiet Hours
          </h2>
          <p style={{ fontSize: '12.5px', color: '#6F665D', margin: '0 0 18px' }}>
            Fully customize the days and timings your charger is open for booking, plus set your household quiet hours.
          </p>

          {/* Error Banner */}
          {publishError && (
            <div
              style={{
                marginBottom: '18px',
                padding: '12px 16px',
                borderRadius: '6px',
                background: '#FEF2F2',
                border: '1px solid #FCA5A5',
                color: '#991B1B',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <AlertTriangle size={16} />
              <span>{publishError}</span>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* ── A) OPERATING DAYS & TIMINGS ─────────────────────────── */}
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

                {/* Day Preset Buttons */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => setAvailableDays([1, 2, 3, 4, 5, 6, 7])}
                    style={{
                      padding: '4px 9px',
                      fontSize: '11px',
                      fontWeight: 600,
                      borderRadius: '4px',
                      border: '1px solid #E4DED5',
                      background: availableDays.length === 7 ? '#0d9488' : '#FFFFFF',
                      color: availableDays.length === 7 ? '#FFFFFF' : '#3A271C',
                      cursor: 'pointer',
                    }}
                  >
                    All Days
                  </button>
                  <button
                    type="button"
                    onClick={() => setAvailableDays([1, 2, 3, 4, 5])}
                    style={{
                      padding: '4px 9px',
                      fontSize: '11px',
                      fontWeight: 600,
                      borderRadius: '4px',
                      border: '1px solid #E4DED5',
                      background: availableDays.length === 5 && !availableDays.includes(6) && !availableDays.includes(7) ? '#0d9488' : '#FFFFFF',
                      color: availableDays.length === 5 && !availableDays.includes(6) && !availableDays.includes(7) ? '#FFFFFF' : '#3A271C',
                      cursor: 'pointer',
                    }}
                  >
                    Weekdays
                  </button>
                  <button
                    type="button"
                    onClick={() => setAvailableDays([6, 7])}
                    style={{
                      padding: '4px 9px',
                      fontSize: '11px',
                      fontWeight: 600,
                      borderRadius: '4px',
                      border: '1px solid #E4DED5',
                      background: availableDays.length === 2 && availableDays.includes(6) && availableDays.includes(7) ? '#0d9488' : '#FFFFFF',
                      color: availableDays.length === 2 && availableDays.includes(6) && availableDays.includes(7) ? '#FFFFFF' : '#3A271C',
                      cursor: 'pointer',
                    }}
                  >
                    Weekends
                  </button>
                  <button
                    type="button"
                    onClick={() => setAvailableDays([])}
                    style={{
                      padding: '4px 9px',
                      fontSize: '11px',
                      fontWeight: 600,
                      borderRadius: '4px',
                      border: '1px solid #E4DED5',
                      background: '#FFFFFF',
                      color: '#6F665D',
                      cursor: 'pointer',
                    }}
                  >
                    Clear
                  </button>
                </div>
              </div>

              {/* 7 Day Chips */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '8px', marginBottom: '16px' }}>
                {ALL_DAYS.map((d) => {
                  const isSelected = availableDays.includes(d.id)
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
                        transition: 'all 0.15s ease',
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

              {availableDays.length === 0 && (
                <div style={{ fontSize: '12px', color: '#B42323', marginBottom: '12px', fontWeight: 600 }}>
                  ⚠️ Please select at least one available day.
                </div>
              )}

              {/* Timing Mode Toggle */}
              {availableDays.length > 0 && (
                <div style={{ borderTop: '1px solid #EFEAE4', paddingTop: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Clock size={13} color="#6F665D" />
                      Operating Hours Mode:
                    </span>
                    <div style={{ display: 'flex', background: '#EAE5DE', borderRadius: '6px', padding: '2px' }}>
                      <button
                        type="button"
                        onClick={() => setTimingMode('SAME')}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '4px',
                          border: 'none',
                          background: timingMode === 'SAME' ? '#FFFFFF' : 'transparent',
                          color: timingMode === 'SAME' ? '#1E1915' : '#6F665D',
                          fontWeight: timingMode === 'SAME' ? 700 : 500,
                          fontSize: '11px',
                          cursor: 'pointer',
                        }}
                      >
                        Same hours for all days
                      </button>
                      <button
                        type="button"
                        onClick={() => setTimingMode('CUSTOM')}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '4px',
                          border: 'none',
                          background: timingMode === 'CUSTOM' ? '#FFFFFF' : 'transparent',
                          color: timingMode === 'CUSTOM' ? '#1E1915' : '#6F665D',
                          fontWeight: timingMode === 'CUSTOM' ? 700 : 500,
                          fontSize: '11px',
                          cursor: 'pointer',
                        }}
                      >
                        Custom hours per day
                      </button>
                    </div>
                  </div>

                  {/* Mode 1: Same Hours */}
                  {timingMode === 'SAME' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', fontSize: '12.5px', background: '#FFFFFF', padding: '10px 14px', borderRadius: '6px', border: '1px solid #E4DED5' }}>
                      <span>Every selected day from:</span>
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
                          24 Hours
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
                  )}

                  {/* Mode 2: Custom Hours Per Day */}
                  {timingMode === 'CUSTOM' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
                      {availableDays.map((dayNum) => {
                        const dayMeta = ALL_DAYS.find((d) => d.id === dayNum)
                        const timing = customTimings[dayNum] || { start: '06:00', end: '22:00' }
                        return (
                          <div
                            key={dayNum}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              background: '#FFFFFF',
                              padding: '8px 12px',
                              borderRadius: '6px',
                              border: '1px solid #E4DED5',
                              fontSize: '12.5px',
                            }}
                          >
                            <span style={{ fontWeight: 700, width: '90px', color: '#1E1915' }}>{dayMeta?.full}</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span>From:</span>
                              <input
                                type="time"
                                value={timing.start}
                                onChange={(e) =>
                                  setCustomTimings({
                                    ...customTimings,
                                    [dayNum]: { ...timing, start: e.target.value },
                                  })
                                }
                                style={{ padding: '4px 6px', borderRadius: '4px', border: '1px solid #E4DED5', fontSize: '12px' }}
                              />
                              <span>to:</span>
                              <input
                                type="time"
                                value={timing.end}
                                onChange={(e) =>
                                  setCustomTimings({
                                    ...customTimings,
                                    [dayNum]: { ...timing, end: e.target.value },
                                  })
                                }
                                style={{ padding: '4px 6px', borderRadius: '4px', border: '1px solid #E4DED5', fontSize: '12px' }}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setCustomTimings({
                                    ...customTimings,
                                    [dayNum]: { start: '00:00', end: '23:59' },
                                  })
                                }
                                style={{ padding: '3px 7px', borderRadius: '4px', border: '1px solid #E4DED5', background: '#F6F3EE', fontSize: '10.5px', cursor: 'pointer' }}
                              >
                                24h
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ── B) RESIDENTIAL QUIET HOURS CUSTOMIZATION ────────────── */}
            <div style={{ padding: '16px', background: '#FFFFFF', borderRadius: '8px', border: '1px solid #E4DED5' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <div>
                  <strong style={{ fontSize: '13.5px', color: '#1E1915', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Moon size={15} color="#351c15" />
                    Residential Quiet Hours
                  </strong>
                  <span style={{ display: 'block', fontSize: '12px', color: '#6F665D' }}>
                    Blackout period to stop loud fans, lights, and vehicles during your home rest hours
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
                  {/* Quiet Days Selection */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#3A271C' }}>
                        Apply Quiet Hours on these nights:
                      </span>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button
                          type="button"
                          onClick={() => setQuietDays([1, 2, 3, 4, 5, 6, 7])}
                          style={{ padding: '2px 6px', fontSize: '10.5px', borderRadius: '3px', border: '1px solid #E4DED5', background: quietDays.length === 7 ? '#351c15' : '#FFFFFF', color: quietDays.length === 7 ? '#FFFFFF' : '#351c15', cursor: 'pointer' }}
                        >
                          All Nights
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuietDays([1, 2, 3, 4, 5])}
                          style={{ padding: '2px 6px', fontSize: '10.5px', borderRadius: '3px', border: '1px solid #E4DED5', background: quietDays.length === 5 && !quietDays.includes(6) ? '#351c15' : '#FFFFFF', color: quietDays.length === 5 && !quietDays.includes(6) ? '#FFFFFF' : '#351c15', cursor: 'pointer' }}
                        >
                          Weeknights
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuietDays([6, 7])}
                          style={{ padding: '2px 6px', fontSize: '10.5px', borderRadius: '3px', border: '1px solid #E4DED5', background: quietDays.length === 2 && quietDays.includes(6) ? '#351c15' : '#FFFFFF', color: quietDays.length === 2 && quietDays.includes(6) ? '#FFFFFF' : '#351c15', cursor: 'pointer' }}
                        >
                          Weekends only
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '6px' }}>
                      {ALL_DAYS.map((d) => {
                        const isQuiet = quietDays.includes(d.id)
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

                  {/* Quiet Timings */}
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
                    <span style={{ fontSize: '11px', color: '#6F665D' }}>
                      (Overnight rest period)
                    </span>
                  </div>

                  {/* Quiet Reason Customization */}
                  <div>
                    <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, color: '#3A271C', marginBottom: '4px' }}>
                      Custom Reason displayed to drivers:
                    </label>
                    <input
                      type="text"
                      value={form.quietReason}
                      onChange={(e) => setForm({ ...form, quietReason: e.target.value })}
                      placeholder="e.g. Residential quiet hours, Driveway gate locked, Family resting hours"
                      style={{
                        width: '100%',
                        padding: '6px 10px',
                        borderRadius: '4px',
                        border: '1px solid #E4DED5',
                        fontSize: '12px',
                        marginBottom: '6px',
                      }}
                    />
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {['Residential quiet hours', 'Apartment complex policy', 'Gate locked overnight', 'Host family sleeping hours'].map((reasonPreset) => (
                        <button
                          key={reasonPreset}
                          type="button"
                          onClick={() => setForm({ ...form, quietReason: reasonPreset })}
                          style={{
                            padding: '3px 8px',
                            borderRadius: '12px',
                            border: '1px solid #E4DED5',
                            background: form.quietReason === reasonPreset ? '#FEF3C7' : '#F6F3EE',
                            color: '#3A271C',
                            fontSize: '10.5px',
                            cursor: 'pointer',
                          }}
                        >
                          {reasonPreset}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* ── C) FINAL LISTING SUMMARY BOX ───────────────────────── */}
            <div style={{ border: '1px solid #E4DED5', borderRadius: '6px', padding: '16px', background: '#FAFAF8' }}>
              <strong style={{ fontSize: '13px', color: '#1E1915', display: 'block', marginBottom: '10px' }}>
                Listing Summary
              </strong>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', fontSize: '12px', color: '#6F665D' }}>
                <div>Name: <strong style={{ color: '#1E1915' }}>{form.name || 'Community Charger'}</strong></div>
                <div>Socket: <strong style={{ color: '#1E1915' }}>{form.connectorType} ({form.powerOutputKw} kW)</strong></div>
                <div>Tariff: <strong style={{ color: '#2E7D4F' }}>₹{Number(form.pricePerKwh).toFixed(2)}/kWh</strong></div>
                <div>Address: <strong style={{ color: '#1E1915' }}>{form.address}</strong></div>
                <div>
                  Available Days: <strong style={{ color: '#0d9488' }}>
                    {availableDays.length === 7 ? 'All 7 Days' : availableDays.map(d => ALL_DAYS.find(x => x.id === d)?.short).join(', ') || 'None selected'}
                  </strong>
                </div>
                <div>
                  Operating Timings: <strong style={{ color: '#1E1915' }}>
                    {timingMode === 'SAME' ? `${form.operatingStart} - ${form.operatingEnd}` : 'Custom per day'}
                  </strong>
                </div>
                <div>
                  Quiet Hours: <strong style={{ color: form.enableQuietHours ? '#351c15' : '#888' }}>
                    {form.enableQuietHours ? `${form.quietStart} - ${form.quietEnd} (${quietDays.length === 7 ? 'Daily' : `${quietDays.length} days`})` : 'Disabled'}
                  </strong>
                </div>
                <div>Amenities: <strong style={{ color: '#1E1915' }}>{form.facilities.join(', ') || 'Standard'}</strong></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── STICKY FOOTER (Back, Next, Publish, Save Draft) ──────────────── */}
      <div
        style={{
          position: 'fixed',
          bottom: 0,
          left: '240px',
          right: 0,
          height: '64px',
          background: '#FFFFFF',
          borderTop: '1px solid #E4DED5',
          padding: '0 36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 35,
        }}
      >
        <div>
          <button
            type="button"
            onClick={handleSaveDraft}
            style={{
              padding: '8px 14px',
              borderRadius: '6px',
              border: '1px solid #E4DED5',
              background: '#FFFFFF',
              color: '#6F665D',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Save as draft
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {currentStep > 1 && (
            <button
              type="button"
              onClick={handleBack}
              style={{
                padding: '8px 16px',
                borderRadius: '6px',
                border: '1px solid #E4DED5',
                background: '#FFFFFF',
                color: '#1E1915',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <ArrowLeft size={14} />
              <span>Back</span>
            </button>
          )}

          {currentStep < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              style={{
                padding: '8px 20px',
                borderRadius: '6px',
                background: '#F0A500',
                color: '#3A271C',
                border: 'none',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <span>Next</span>
              <ArrowRight size={14} />
            </button>
          ) : (
            <button
              type="button"
              disabled={isPublishing}
              onClick={handlePublish}
              style={{
                padding: '8px 22px',
                borderRadius: '6px',
                background: '#2E7D4F',
                color: '#FFFFFF',
                border: 'none',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: isPublishing ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              {isPublishing && <Loader2 size={14} className="cb-spin" />}
              <span>Publish charger</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

