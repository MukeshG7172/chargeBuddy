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
} from 'lucide-react'
import { mockHostChargers } from '@/src/mocks/host'

const DynamicLocationPicker = dynamic(() => import('@/components/map/LocationPickerMap'), {
  ssr: false,
  loading: () => (
    <div style={{ height: '240px', background: '#F6F3EE', borderRadius: '6px', display: 'grid', placeItems: 'center', fontSize: '12px', color: '#6F665D' }}>
      Loading map pin selector…
    </div>
  ),
})

export default function HostAddChargerPage({ onShowToast }) {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(1) // 1 to 4
  const [isPublishing, setIsPublishing] = useState(false)
  const [isLocating, setIsLocating] = useState(false)
  const [suggestingPrice, setSuggestingPrice] = useState(false)
  const [priceSuggestionNote, setPriceSuggestionNote] = useState('')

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

  // Final Publish Charger
  const handlePublish = async () => {
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return

    setIsPublishing(true)
    setTimeout(() => {
      setIsPublishing(false)
      if (onShowToast) {
        onShowToast(`Charger "${form.name || 'Home Wallbox'}" published successfully!`, 'success')
      }
      router.push('/host/chargers')
    }, 800)
  }

  // Save as Draft
  const handleSaveDraft = () => {
    if (onShowToast) {
      onShowToast('Charger saved as draft with status PAUSED.', 'info')
    }
    router.push('/host/chargers')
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
            4. Schedule & Listing Summary
          </h2>
          <p style={{ fontSize: '12.5px', color: '#6F665D', margin: '0 0 18px' }}>
            Define weekly operating hours and enforce neighborhood quiet time.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Operating Windows */}
            <div style={{ padding: '14px', background: '#F6F3EE', borderRadius: '6px', border: '1px solid #E4DED5' }}>
              <strong style={{ fontSize: '13px', color: '#1E1915', display: 'block', marginBottom: '8px' }}>
                Weekly Operating Window
              </strong>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12.5px' }}>
                <span>Daily from:</span>
                <input
                  type="time"
                  value={form.operatingStart}
                  onChange={(e) => setForm({ ...form, operatingStart: e.target.value })}
                  style={{ padding: '4px 8px', borderRadius: '4px', border: '1px solid #E4DED5' }}
                />
                <span>to</span>
                <input
                  type="time"
                  value={form.operatingEnd}
                  onChange={(e) => setForm({ ...form, operatingEnd: e.target.value })}
                  style={{ padding: '4px 8px', borderRadius: '4px', border: '1px solid #E4DED5' }}
                />
              </div>
            </div>

            {/* Quiet Hours */}
            <div style={{ padding: '14px', background: '#FFFFFF', borderRadius: '6px', border: '1px solid #E4DED5' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <div>
                  <strong style={{ fontSize: '13px', color: '#1E1915' }}>Residential Quiet Hours</strong>
                  <span style={{ display: 'block', fontSize: '11.5px', color: '#6F665D' }}>
                    Blocks noise and ingress during overnight rest hours
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={form.enableQuietHours}
                  onChange={(e) => setForm({ ...form, enableQuietHours: e.target.checked })}
                />
              </div>

              {form.enableQuietHours && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12.5px', marginTop: '10px' }}>
                  <span>Blackout:</span>
                  <input
                    type="time"
                    value={form.quietStart}
                    onChange={(e) => setForm({ ...form, quietStart: e.target.value })}
                    style={{ padding: '4px 8px', borderRadius: '4px', border: '1px solid #E4DED5' }}
                  />
                  <span>to</span>
                  <input
                    type="time"
                    value={form.quietEnd}
                    onChange={(e) => setForm({ ...form, quietEnd: e.target.value })}
                    style={{ padding: '4px 8px', borderRadius: '4px', border: '1px solid #E4DED5' }}
                  />
                  <span style={{ fontSize: '11px', color: '#6F665D' }}>({form.quietReason})</span>
                </div>
              )}
            </div>

            {/* Final Listing Summary Box */}
            <div style={{ border: '1px solid #E4DED5', borderRadius: '6px', padding: '16px' }}>
              <strong style={{ fontSize: '13px', color: '#1E1915', display: 'block', marginBottom: '8px' }}>
                Listing Summary
              </strong>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', fontSize: '12px', color: '#6F665D' }}>
                <div>Name: <strong style={{ color: '#1E1915' }}>{form.name || 'Anna Nagar Charger'}</strong></div>
                <div>Socket: <strong style={{ color: '#1E1915' }}>{form.connectorType} ({form.powerOutputKw} kW)</strong></div>
                <div>Tariff: <strong style={{ color: '#2E7D4F' }}>₹{form.pricePerKwh.toFixed(2)}/kWh</strong></div>
                <div>Address: <strong style={{ color: '#1E1915' }}>{form.pincode}, Chennai</strong></div>
                <div>Photos: <strong style={{ color: '#1E1915' }}>{form.photos.length} uploaded</strong></div>
                <div>Facilities: <strong style={{ color: '#1E1915' }}>{form.facilities.join(', ')}</strong></div>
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

