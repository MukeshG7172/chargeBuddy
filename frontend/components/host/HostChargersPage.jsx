'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Zap,
  Search,
  Plus,
  MoreVertical,
  Pause,
  Play,
  Settings,
  Calendar,
  Trash2,
  Star,
  AlertTriangle,
  X,
  Loader2,
} from 'lucide-react'
import { mockHostChargers, mockHostBookings } from '@/src/mocks/host'

export default function HostChargersPage({ onShowToast }) {
  const router = useRouter()
  const [chargers, setChargers] = useState(mockHostChargers)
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
      // Resume
      setChargers((list) =>
        list.map((c) => (c.id === charger.id ? { ...c, status: 'ACTIVE' } : c))
      )
      if (onShowToast) {
        onShowToast(`Charger "${charger.name}" is now active and visible to drivers.`, 'success')
      }
    }
  }

  const handleConfirmPause = () => {
    if (!pauseTarget) return
    setChargers((list) =>
      list.map((c) => (c.id === pauseTarget.id ? { ...c, status: 'PAUSED' } : c))
    )
    setPauseTarget(null)
    if (onShowToast) {
      onShowToast(`Charger "${pauseTarget.name}" has been paused.`, 'info')
    }
  }

  const handleStartDelete = (charger) => {
    setOpenMenuId(null)
    setDeleteTarget(charger)
    setDeleteConfirmInput('')
  }

  const handleConfirmDelete = () => {
    if (!deleteTarget || deleteConfirmInput !== deleteTarget.name) return
    setIsDeleting(true)
    setTimeout(() => {
      setIsDeleting(false)
      setChargers((list) => list.filter((c) => c.id !== deleteTarget.id))
      setDeleteTarget(null)
      if (onShowToast) {
        onShowToast(`Charger "${deleteTarget.name}" was permanently deleted.`, 'success')
      }
    }, 600)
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
                src={ch.coverPhoto}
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
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '11.5px', color: '#6F665D' }}>
                  <span>Socket: <strong>{ch.connectorType}</strong></span>
                  <span>Power: <strong>{ch.powerOutputKw} kW</strong></span>
                  <span>Rate: <strong>₹{ch.pricePerKwh.toFixed(2)}/kWh</strong></span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <Star size={13} fill="#F0A500" color="#F0A500" />
                    <strong>{ch.rating}</strong>
                    <span>({ch.reviewCount})</span>
                  </div>
                  <span>Bookings: <strong>{ch.bookingsThisMonth} this month</strong></span>
                </div>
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
                  <Settings size={14} />
                  <span>Settings</span>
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

