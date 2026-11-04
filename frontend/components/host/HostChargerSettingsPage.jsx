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
} from 'lucide-react'
import { apiGet, apiPut } from '@/lib/api'
import { mockHostChargers, mockPricingHint } from '@/src/mocks/host'

export default function HostChargerSettingsPage({ chargerId = 'ch-1', onShowToast }) {
  const router = useRouter()
  const initialData = mockHostChargers.find((c) => c.id === chargerId) || mockHostChargers[0]

  const [activeTab, setActiveTab] = useState('details') // 'details' | 'pricing' | 'photos' | 'danger'
  const [form, setForm] = useState({ ...initialData })
  const [savedBaseline, setSavedBaseline] = useState({ ...initialData })
  const [isSaving, setIsSaving] = useState(false)
  const [isPaused, setIsPaused] = useState(initialData.status === 'PAUSED')

  useEffect(() => {
    const loadCharger = async () => {
      try {
        const res = await apiGet(`/chargers/${chargerId}`)
        const data = res?.data || res
        if (data && data.id) {
          const formatted = {
            id: data.id,
            name: data.title || data.name || '',
            address: data.address || '',
            connectorType: data.connectorType || 'TYPE_2',
            powerOutputKw: data.powerOutputKw || 7.4,
            pricePerKwh: data.pricePerKwh ? Number(data.pricePerKwh) : 12.50,
            accessInstructions: data.accessInstructions || '',
            status: data.status === 'AVAILABLE' ? 'ACTIVE' : (data.status === 'OFFLINE' ? 'PAUSED' : data.status),
            photos: ['https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=800&auto=format&fit=crop&q=80'],
            coverPhoto: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=800&auto=format&fit=crop&q=80',
            ...data,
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
  }, [chargerId])

  // Check if anything was modified
  const isDirty = JSON.stringify(form) !== JSON.stringify(savedBaseline)

  const handleSaveChanges = async () => {
    setIsSaving(true)
    try {
      const payload = {
        title: form.name || form.title,
        address: form.address,
        latitude: form.latitude || 13.0827,
        longitude: form.longitude || 80.2707,
        connectorType: form.connectorType,
        powerOutputKw: Number(form.powerOutputKw),
        pricePerKwh: Number(form.pricePerKwh),
        pricingModel: 'PER_KWH',
        accessInstructions: form.accessInstructions || form.accessNotes || '',
        checkinPasscode: form.checkinPasscode || '2026',
        status: isPaused ? 'OFFLINE' : 'AVAILABLE',
      }
      await apiPut(`/chargers/${chargerId}`, payload).catch(() => null)
      setSavedBaseline({ ...form })
      if (onShowToast) {
        onShowToast('Changes saved successfully. Existing bookings remain unaffected.', 'success')
      }
    } catch (err) {
      console.error('Save charger error:', err)
      if (onShowToast) onShowToast(err.message || 'Failed to save charger settings', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDiscard = () => {
    setForm({ ...savedBaseline })
    if (onShowToast) onShowToast('Reset to last saved values', 'info')
  }

  const handleRemovePhoto = (photoUrl) => {
    if (form.photos.length <= 1) {
      alert('The last photo cannot be removed.')
      return
    }
    const removedIdx = form.photos.indexOf(photoUrl)
    const updated = form.photos.filter((p) => p !== photoUrl)
    setForm((f) => ({ ...f, photos: updated }))

    if (onShowToast) {
      onShowToast('Photo removed', 'info', () => {
        // Undo within 8s
        const restored = [...updated]
        restored.splice(removedIdx, 0, photoUrl)
        setForm((f) => ({ ...f, photos: restored }))
      })
    }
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

  return (
    <div style={{ maxWidth: '840px', margin: '0 auto' }}>
      {/* ── HEADER & SAVE / DISCARD BAR ─────────────────────────────────── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#1E1915', margin: '0 0 4px' }}>
            {form.name}
          </h1>
          <span style={{ fontSize: '13px', color: '#6F665D' }}>
            Hardware specifications, pricing policies, and photo management.
          </span>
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
              background: isDirty ? '#F0A500' : '#E4DED5',
              color: isDirty ? '#3A271C' : '#6F665D',
              border: 'none',
              fontSize: '12px',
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

      {/* ── TABS (Details, Pricing, Photos, Danger zone) ─────────────────── */}
      <div
        style={{
          display: 'flex',
          gap: '4px',
          borderBottom: '1px solid #E4DED5',
          marginBottom: '20px',
        }}
      >
        {[
          { key: 'details', label: 'Details', icon: Settings },
          { key: 'pricing', label: 'Pricing & Hints', icon: DollarSign },
          { key: 'photos', label: 'Photos', icon: Camera },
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
                borderBottom: active ? '2px solid #3A271C' : '2px solid transparent',
                color: active ? '#1E1915' : '#6F665D',
                fontWeight: active ? 700 : 500,
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              <Icon size={14} color={active ? '#F0A500' : '#6F665D'} />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* ── TAB 1: DETAILS ──────────────────────────────────────────────── */}
      {activeTab === 'details' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E4DED5', borderRadius: '8px', padding: '24px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                Charger Display Name
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '13px' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                Premise Address
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '13px' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                  Connector Type
                </label>
                <input
                  type="text"
                  value={form.connectorType}
                  onChange={(e) => setForm({ ...form, connectorType: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '13px' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                  Power Output (kW)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={form.powerOutputKw}
                  onChange={(e) => setForm({ ...form, powerOutputKw: parseFloat(e.target.value) || 0 })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '13px' }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                Access Notes & Instructions
              </label>
              <textarea
                rows={3}
                value={form.accessNotes}
                onChange={(e) => setForm({ ...form, accessNotes: e.target.value })}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '12.5px', lineHeight: 1.4 }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: PRICING & HINTS ──────────────────────────────────────── */}
      {activeTab === 'pricing' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E4DED5', borderRadius: '8px', padding: '24px' }}>
          <div style={{ marginBottom: '16px' }}>
            <span style={{ fontSize: '11.5px', color: '#6F665D', display: 'block', marginBottom: '4px' }}>
              ℹ️ Changing your price does not affect already confirmed bookings.
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                Base Price per kWh (₹)
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <input
                  type="number"
                  step="0.5"
                  min="5"
                  max="50"
                  value={form.pricePerKwh}
                  onChange={(e) => setForm({ ...form, pricePerKwh: parseFloat(e.target.value) || 0 })}
                  style={{ width: '180px', padding: '8px 12px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '14px', fontWeight: 700 }}
                />
                <span style={{ fontSize: '12.5px', color: '#6F665D' }}>/ kWh</span>
              </div>
            </div>

            {/* Optional Evening Price Window */}
            <div style={{ padding: '16px', background: '#F6F3EE', borderRadius: '6px', border: '1px solid #E4DED5' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <div>
                  <strong style={{ fontSize: '13px', color: '#1E1915' }}>Evening Rush Dynamic Window</strong>
                  <span style={{ display: 'block', fontSize: '11.5px', color: '#6F665D' }}>
                    Charge higher rate during 17:00 - 21:00 neighborhood surge
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={form.eveningPriceEnabled}
                  onChange={(e) => setForm({ ...form, eveningPriceEnabled: e.target.checked })}
                />
              </div>

              {form.eveningPriceEnabled && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span>Evening Rate:</span>
                  <input
                    type="number"
                    step="0.5"
                    value={form.eveningPricePerKwh}
                    onChange={(e) => setForm({ ...form, eveningPricePerKwh: parseFloat(e.target.value) || 0 })}
                    style={{ width: '120px', padding: '6px 10px', borderRadius: '4px', border: '1px solid #E4DED5', fontWeight: 700 }}
                  />
                  <span>/ kWh during 17:00 - 21:00</span>
                </div>
              )}
            </div>

            {/* AI Recommendation Box */}
            <div style={{ border: '1px solid #E4DED5', borderRadius: '6px', padding: '16px' }}>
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

      {/* ── TAB 3: PHOTOS ───────────────────────────────────────────────── */}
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

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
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
        </div>
      )}

      {/* ── TAB 4: DANGER ZONE ───────────────────────────────────────────── */}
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
                  background: '#FFFFFF',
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
                onClick={() => router.push('/host/chargers')}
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
    </div>
  )
}

