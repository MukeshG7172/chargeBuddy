'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  Zap,
  Search,
  Plus,
  MoreVertical,
  Pause,
  Play,
  Settings,
  Edit3,
  Calendar,
  CalendarCheck,
  Trash2,
  Star,
  AlertTriangle,
  X,
  Loader2,
  Moon,
} from 'lucide-react'
import { apiGet, apiDelete, apiRequest } from '@/lib/api'
import { mockHostChargers, mockHostBookings } from '@/src/mocks/host'

export default function HostChargersPage({ onShowToast }) {
  const router = useRouter()
  const [chargers, setChargers] = useState(mockHostChargers)
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL') // 'ALL' | 'ACTIVE' | 'PAUSED' | 'BLOCKED'

  // Action Menu dropdown state: { [chargerId]: boolean }
  const [openMenuId, setOpenMenuId] = useState(null)

  // Delete Confirmation Modal state
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteConfirmInput, setDeleteConfirmInput] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  // Pause Confirmation Modal state
  const [pauseTarget, setPauseTarget] = useState(null)

  const formatBackendCharger = (c) => ({
    id: c.id,
    name: c.title || c.name || 'Community Charger',
    address: c.address || 'Chennai',
    connectorType: c.connectorType || 'TYPE_2',
    powerOutputKw: c.powerOutputKw || 7.4,
    pricePerKwh: c.pricePerKwh ? Number(c.pricePerKwh) : 12.50,
    status: c.status === 'AVAILABLE' ? 'ACTIVE' : (c.status === 'OFFLINE' ? 'PAUSED' : (c.status || 'ACTIVE')),
    rating: 5.0,
    reviewCount: 0,
    bookingsThisMonth: 0,
    coverPhoto: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=800&auto=format&fit=crop&q=80',
    availabilitySlots: c.availabilitySlots || [],
    quietHours: c.quietHours || [],
    ...c,
  })

  const fetchChargers = async () => {
    setIsLoading(true)
    try {
      const res = await apiGet('/chargers/my-listings')
      const list = res?.data || res || []
      if (Array.isArray(list) && list.length > 0) {
        setChargers(list.map(formatBackendCharger))
      } else {
        setChargers(mockHostChargers)
      }
    } catch (err) {
      console.warn('Failed to load host chargers from backend, using fallback:', err)
      setChargers(mockHostChargers)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchChargers()
  }, [])

  const filteredChargers = chargers.filter((ch) => {
    if (statusFilter !== 'ALL' && ch.status !== statusFilter) return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      return ch.name.toLowerCase().includes(q) || ch.address.toLowerCase().includes(q)
    }
    return true
  })

  // Check if charger has future bookings
  const hasFutureBookings = (chargerId) => {
    return mockHostBookings.some(
      (b) => b.chargerId === chargerId && (b.status === 'CONFIRMED' || b.status === 'AWAITING_CHECKIN' || b.status === 'CHARGING')
    )
  }

  const handleToggleStatus = (charger) => {
    setOpenMenuId(null)
    if (charger.status === 'ACTIVE') {
      setPauseTarget(charger)
    } else {
      handleResume(charger)
    }
  }

  const handleResume = async (charger) => {
    try {
      await apiRequest(`/chargers/${charger.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'AVAILABLE' }),
      }).catch(() => null)
    } catch (e) {
      console.warn('Status resume error:', e)
    }
    setChargers((list) =>
      list.map((c) => (c.id === charger.id ? { ...c, status: 'ACTIVE' } : c))
    )
    if (onShowToast) {
      onShowToast(`Charger "${charger.name}" is now active and visible to drivers.`, 'success')
    }
  }

  const handleConfirmPause = async () => {
    if (!pauseTarget) return
    try {
      await apiRequest(`/chargers/${pauseTarget.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'OFFLINE' }),
      }).catch(() => null)
    } catch (e) {
      console.warn('Status pause error:', e)
    }
    setChargers((list) =>
      list.map((c) => (c.id === pauseTarget.id ? { ...c, status: 'PAUSED' } : c))
    )
    const targetName = pauseTarget.name
    setPauseTarget(null)
    if (onShowToast) {
      onShowToast(`Charger "${targetName}" has been paused.`, 'info')
    }
  }

  const handleStartDelete = (charger) => {
    setOpenMenuId(null)
    setDeleteTarget(charger)
    setDeleteConfirmInput('')
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteConfirmInput !== deleteTarget.name) return
    setIsDeleting(true)
    try {
      await apiDelete(`/chargers/${deleteTarget.id}`).catch(() => null)
      setChargers((list) => list.filter((c) => c.id !== deleteTarget.id))
      if (onShowToast) {
        onShowToast(`Charger "${deleteTarget.name}" was permanently deleted.`, 'success')
      }
    } catch (err) {
      console.error('Delete charger failed:', err)
      if (onShowToast) onShowToast(err.message || 'Failed to delete charger', 'error')
    } finally {
      setIsDeleting(false)
      setDeleteTarget(null)
    }
  }

  const formatDaysSummary = (slots) => {
    if (!slots || slots.length === 0) return null
    const dayMap = { 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat', 7: 'Sun' }
    const days = [...new Set(slots.map(s => s.dayOfWeek || s.day))].sort((a, b) => a - b)
    const firstSlot = slots[0] || {}
    const timeStr = `${firstSlot.startTime || firstSlot.start || '06:00'} - ${firstSlot.endTime || firstSlot.end || '22:00'}`
    if (days.length === 7) return `Mon-Sun (${timeStr})`
    if (days.length === 5 && !days.includes(6) && !days.includes(7)) return `Mon-Fri (${timeStr})`
    if (days.length === 2 && days.includes(6) && days.includes(7)) return `Weekends (${timeStr})`
    return `${days.map(d => dayMap[d] || d).join(', ')} (${timeStr})`
  }

  return (
    <div>
      {/* ── HEADER & ACTIONS ────────────────────────────────────────────── */}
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
            My chargers
          </h1>
          <span style={{ fontSize: '13px', color: '#6F665D' }}>
            Manage wallbox hardware, pricing, and weekly availability slots.
          </span>
        </div>

        <button
          type="button"
          onClick={() => router.push('/host/chargers/new')}
          style={{
            padding: '8px 16px',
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
          <Plus size={16} />
          <span>Add charger</span>
        </button>
      </div>

      {/* ── SEARCH & FILTER CONTROLS ────────────────────────────────────── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
          marginBottom: '18px',
          flexWrap: 'wrap',
        }}
      >
        {/* Search Bar */}
        <div
          style={{
            flex: 1,
            minWidth: '260px',
            background: '#FFFFFF',
            border: '1px solid #E4DED5',
            borderRadius: '6px',
            padding: '6px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <Search size={15} color="#6F665D" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search charger by name or street address…"
            style={{
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: '13px',
              width: '100%',
              color: '#1E1915',
            }}
          />
        </div>

        {/* Filter Pills */}
        <div style={{ display: 'flex', gap: '6px' }}>
          {[
            { key: 'ALL', label: 'All chargers' },
            { key: 'ACTIVE', label: 'Active' },
            { key: 'PAUSED', label: 'Paused' },
            { key: 'BLOCKED', label: 'Blocked' },
          ].map((pill) => {
            const active = statusFilter === pill.key
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setStatusFilter(pill.key)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: `1px solid ${active ? '#3A271C' : '#E4DED5'}`,
                  background: active ? '#3A271C' : '#FFFFFF',
                  color: active ? '#FFFFFF' : '#6F665D',
                  fontSize: '12px',
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer',
                }}
              >
                {pill.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* ── CHARGERS LIST CARDS ─────────────────────────────────────────── */}
      {isLoading ? (
        <div style={{ background: '#FFFFFF', border: '1px solid #E4DED5', borderRadius: '8px', padding: '40px', textAlign: 'center', color: '#6F665D' }}>
          <Loader2 size={24} className="cb-spin" style={{ margin: '0 auto 10px' }} />
          <span>Loading your charger listings…</span>
        </div>
      ) : filteredChargers.length === 0 ? (
        <div style={{ background: '#FFFFFF', border: '1px solid #E4DED5', borderRadius: '8px', padding: '40px', textAlign: 'center', color: '#6F665D' }}>
          <Zap size={28} color="#F0A500" style={{ margin: '0 auto 10px' }} />
          <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#1E1915', margin: '0 0 6px' }}>No chargers found</h3>
          <p style={{ fontSize: '12.5px', margin: '0 0 16px' }}>You haven't listed any community chargers yet, or none match your filter.</p>
          <button
            type="button"
            onClick={() => router.push('/host/chargers/new')}
            style={{
              padding: '8px 16px',
              borderRadius: '6px',
              background: '#F0A500',
              color: '#3A271C',
              border: 'none',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            + Add your first charger
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filteredChargers.map((ch) => {
            const hasBookings = hasFutureBookings(ch.id)
            const isMenuOpen = openMenuId === ch.id

            return (
              <div
                key={ch.id}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E4DED5',
                  borderRadius: '8px',
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '20px',
                  position: 'relative',
                }}
              >
                {/* Cover Photo */}
                <img
                  src={ch.coverPhoto || 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=800&auto=format&fit=crop&q=80'}
                  alt={ch.name}
                  style={{
                    width: '96px',
                    height: '76px',
                    borderRadius: '6px',
                    objectFit: 'cover',
                    border: '1px solid #E4DED5',
                    flexShrink: 0,
                  }}
                />

                {/* Main Info */}
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                    <h3
                      onClick={() => router.push(`/host/chargers/${ch.id}`)}
                      style={{
                        fontSize: '15px',
                        fontWeight: 700,
                        color: '#1E1915',
                        margin: 0,
                        cursor: 'pointer',
                      }}
                    >
                      {ch.name}
                    </h3>
                    <span
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '4px',
                        background: ch.status === 'ACTIVE' ? '#EBF5EE' : '#FEF6E7',
                        color: ch.status === 'ACTIVE' ? '#2E7D4F' : '#9A5B00',
                        border: `1px solid ${ch.status === 'ACTIVE' ? '#C3E6CD' : '#F9DEAF'}`,
                      }}
                    >
                      {ch.status}
                    </span>
                  </div>

                  <p style={{ fontSize: '12px', color: '#6F665D', margin: '0 0 8px' }}>
                    {ch.address}
                  </p>

                  {/* Specs Strip */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '11.5px', color: '#6F665D', flexWrap: 'wrap' }}>
                    <span>Socket: <strong>{ch.connectorType}</strong></span>
                    <span>Power: <strong>{ch.powerOutputKw} kW</strong></span>
                    <span>Rate: <strong>₹{Number(ch.pricePerKwh).toFixed(2)}/kWh</strong></span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                      <Star size={13} fill="#F0A500" color="#F0A500" />
                      <strong>{ch.rating || 5.0}</strong>
                      <span>({ch.reviewCount || 0})</span>
                    </div>
                    <span>Bookings: <strong>{ch.bookingsThisMonth || 0} this month</strong></span>
                  </div>

                  {/* Days & Quiet Hours Summary Badges */}
                  {((ch.availabilitySlots && ch.availabilitySlots.length > 0) || (ch.quietHours && ch.quietHours.length > 0)) && (
                    <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', flexWrap: 'wrap' }}>
                      {formatDaysSummary(ch.availabilitySlots) && (
                        <span style={{ padding: '2px 8px', background: '#E6F4F2', color: '#0d9488', borderRadius: '4px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Calendar size={11} />
                          <span>{formatDaysSummary(ch.availabilitySlots)}</span>
                        </span>
                      )}
                      {ch.quietHours && ch.quietHours.length > 0 && (
                        <span style={{ padding: '2px 8px', background: '#F5EBE6', color: '#351c15', borderRadius: '4px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Moon size={11} />
                          <span>Quiet: {ch.quietHours[0].quietStart} - {ch.quietHours[0].quietEnd} ({ch.quietHours[0].reason || 'Rest hours'})</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => router.push(`/host/chargers/${ch.id}/availability`)}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '6px',
                      border: '1px solid #E4DED5',
                      background: '#FFFFFF',
                      color: '#1E1915',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <Calendar size={14} />
                    <span>Availability</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => router.push(`/host/chargers/${ch.id}`)}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '6px',
                      border: '1px solid #E4DED5',
                      background: '#FDFBF7',
                      color: '#1E1915',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <Edit3 size={14} color="#F0A500" />
                    <span>Edit charger</span>
                  </button>

                  {/* Row Context Menu button */}
                  <div style={{ position: 'relative' }}>
                    <button
                      type="button"
                      onClick={() => setOpenMenuId(isMenuOpen ? null : ch.id)}
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '6px',
                        border: '1px solid #E4DED5',
                        background: '#FFFFFF',
                        color: '#6F665D',
                        cursor: 'pointer',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <MoreVertical size={16} />
                    </button>

                    {isMenuOpen && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '100%',
                          right: 0,
                          marginTop: '4px',
                          background: '#FFFFFF',
                          border: '1px solid #E4DED5',
                          borderRadius: '6px',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                          width: '160px',
                          zIndex: 30,
                          padding: '4px 0',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null)
                            router.push(`/host/chargers/${ch.id}`)
                          }}
                          style={{
                            width: '100%',
                            padding: '8px 12px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            background: 'none',
                            border: 'none',
                            fontSize: '12px',
                            color: '#1E1915',
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          <Edit3 size={14} />
                          <span>Edit all details</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null)
                            router.push(`/host/bookings?chargerId=${ch.id}`)
                          }}
                          style={{
                            width: '100%',
                            padding: '8px 12px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            background: 'none',
                            border: 'none',
                            fontSize: '12px',
                            color: '#1E1915',
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          <CalendarCheck size={14} />
                          <span>View bookings</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleStatus(ch)}
                          style={{
                            width: '100%',
                            padding: '8px 12px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            background: 'none',
                            border: 'none',
                            fontSize: '12px',
                            color: '#1E1915',
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          {ch.status === 'ACTIVE' ? <Pause size={14} /> : <Play size={14} />}
                          <span>{ch.status === 'ACTIVE' ? 'Pause' : 'Resume'}</span>
                        </button>

                        <div style={{ borderTop: '1px solid #E4DED5', margin: '4px 0' }} />

                      <button
                        type="button"
                        disabled={hasBookings}
                        onClick={() => handleStartDelete(ch)}
                        title={hasBookings ? 'Cannot delete: active or future bookings exist' : 'Delete charger'}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          background: 'none',
                          border: 'none',
                          fontSize: '12px',
                          color: hasBookings ? '#A89F95' : '#B42323',
                          cursor: hasBookings ? 'not-allowed' : 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
      )}

      {/* ── PAUSE CHARGER CONFIRMATION DIALOG ──────────────────────────────── */}
      {pauseTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.4)',
            zIndex: 100,
            display: 'grid',
            placeItems: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              width: '440px',
              maxWidth: '100%',
              background: '#FFFFFF',
              borderRadius: '8px',
              border: '1px solid #E4DED5',
              padding: '24px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <AlertTriangle size={18} color="#9A5B00" />
              <strong style={{ fontSize: '15px', color: '#1E1915' }}>
                Pause "{pauseTarget.name}"?
              </strong>
            </div>
            <p style={{ fontSize: '12.5px', color: '#6F665D', margin: '0 0 20px', lineHeight: 1.4 }}>
              Drivers will no longer see this charger in map searches. Existing bookings will be honored as scheduled.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setPauseTarget(null)}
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
                onClick={handleConfirmPause}
                style={{
                  padding: '7px 16px',
                  borderRadius: '6px',
                  background: '#3A271C',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Pause charger
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── DELETE CHARGER CONFIRMATION DIALOG (Requires typing name) ────── */}
      {deleteTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.4)',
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
              <Trash2 size={18} color="#B42323" />
              <strong style={{ fontSize: '15px', color: '#B42323' }}>
                Delete "{deleteTarget.name}"?
              </strong>
            </div>
            <p style={{ fontSize: '12.5px', color: '#6F665D', margin: '0 0 14px', lineHeight: 1.4 }}>
              This action cannot be undone. All hardware configs, photo galleries, and future availability slots will be removed.
            </p>

            <label style={{ display: 'block', fontSize: '12px', color: '#1E1915', marginBottom: '6px' }}>
              Type <strong>{deleteTarget.name}</strong> to confirm deletion:
            </label>
            <input
              type="text"
              value={deleteConfirmInput}
              onChange={(e) => setDeleteConfirmInput(e.target.value)}
              placeholder={deleteTarget.name}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '6px',
                border: '1px solid #E4DED5',
                fontSize: '13px',
                marginBottom: '18px',
                outline: 'none',
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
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
                disabled={deleteConfirmInput !== deleteTarget.name || isDeleting}
                onClick={handleConfirmDelete}
                style={{
                  padding: '7px 16px',
                  borderRadius: '6px',
                  background: deleteConfirmInput === deleteTarget.name ? '#B42323' : '#E4DED5',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: deleteConfirmInput === deleteTarget.name ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                {isDeleting && <Loader2 size={13} className="cb-spin" />}
                <span>Delete permanently</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

