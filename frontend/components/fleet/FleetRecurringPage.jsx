'use client'

import { useState } from 'react'
import {
  Repeat,
  Plus,
  Calendar,
  Clock,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Pause,
  Play,
  X,
} from 'lucide-react'
import {
  mockRecurringPatterns,
  mockFleetVehicles,
  mockFleetDepotChargers,
  USE_MOCKS,
} from '@/src/mocks/fleet'

export default function FleetRecurringPage({ onShowToast }) {
  const [patterns, setPatterns] = useState(mockRecurringPatterns)
  const [showAddModal, setShowAddModal] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  // New pattern form
  const [newVehicleReg, setNewVehicleReg] = useState('TN-09 EV-2041')
  const [newChargerId, setNewChargerId] = useState('depot-ch-2')
  const [newDays, setNewDays] = useState(['Mon', 'Tue', 'Wed', 'Thu', 'Fri'])
  const [newStartTime, setNewStartTime] = useState('05:30')
  const [newEndTime, setNewEndTime] = useState('06:30')

  // Toggle day
  const handleToggleDay = (day) => {
    if (newDays.includes(day)) {
      setNewDays(newDays.filter((d) => d !== day))
    } else {
      setNewDays([...newDays, day])
    }
  }

  // Save new pattern
  const handleSavePattern = (e) => {
    e.preventDefault()
    setSubmitting(true)
    setTimeout(() => {
      setSubmitting(false)
      const ch = mockFleetDepotChargers.find((c) => c.id === newChargerId)
      const created = {
        id: `REC-${Math.floor(100 + Math.random() * 900)}`,
        vehicleReg: newVehicleReg,
        chargerId: newChargerId,
        chargerName: ch ? ch.name : 'Depot Charger',
        days: newDays,
        timeSlot: `${newStartTime} - ${newEndTime}`,
        status: 'Active',
        nextBookingDate: 'Tomorrow, ' + newStartTime,
      }

      setPatterns([...patterns, created])
      setShowAddModal(false)

      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: 'Recurring charging pattern saved. Automatic overnight reservations active.',
        })
      }
    }, 500)
  }

  // Toggle pause/resume
  const handleTogglePause = (patId) => {
    setPatterns((prev) =>
      prev.map((p) => {
        if (p.id === patId) {
          const nextStatus = p.status === 'Active' ? 'Paused' : 'Active'
          if (onShowToast) {
            onShowToast({
              type: 'info',
              message: `Recurring pattern #${p.id} ${nextStatus.toLowerCase()}.`,
            })
          }
          return { ...p, status: nextStatus }
        }
        return p
      })
    )
  }

  // Confirm delete pattern
  const handleConfirmDelete = () => {
    if (!deleteTarget) return
    const id = deleteTarget.id
    setPatterns(patterns.filter((p) => p.id !== id))
    setDeleteTarget(null)

    if (onShowToast) {
      onShowToast({
        type: 'info',
        message: `Recurring pattern #${id} deleted and future unfulfilled bookings cancelled.`,
      })
    }
  }

  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
            Recurring Depot Slots
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
            Automated scheduled daily and weekly charging windows for delivery vans.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          style={{
            height: '38px',
            padding: '0 18px',
            background: '#F0A500',
            border: 'none',
            borderRadius: '6px',
            color: '#1E1915',
            fontSize: '13px',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            cursor: 'pointer',
          }}
        >
          <Plus size={16} /> Add recurring slot
        </button>
      </div>

      {/* Weekly Visual Calendar Blocks */}
      <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '20px' }}>
        <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: '0 0 16px 0' }}>
          Weekly Recurring Reservation Schedule
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '10px' }}>
          {daysOfWeek.map((day) => (
            <div key={day} style={{ background: '#F6F3EE', borderRadius: '6px', padding: '12px', border: '1px solid #E4DED5', minHeight: '130px' }}>
              <div style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '8px' }}>
                {day}
              </div>

              {patterns
                .filter((p) => p.status === 'Active' && p.days.includes(day))
                .map((p) => (
                  <div
                    key={p.id}
                    style={{
                      background: '#3A271C',
                      color: '#ffffff',
                      borderRadius: '4px',
                      padding: '6px 8px',
                      fontSize: '11px',
                      marginBottom: '6px',
                    }}
                  >
                    <div style={{ fontWeight: 600, color: '#F0A500' }}>{p.vehicleReg}</div>
                    <div style={{ color: '#ded9d3', fontSize: '10px' }}>{p.timeSlot}</div>
                  </div>
                ))}
            </div>
          ))}
        </div>
      </div>

      {/* Active Patterns Table */}
      <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #E4DED5' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
            Configured Patterns ({patterns.length})
          </h3>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#FBF9F6', borderBottom: '1px solid #E4DED5', color: '#6F665D', fontSize: '12px' }}>
              <th style={{ padding: '12px 16px' }}>Vehicle</th>
              <th style={{ padding: '12px 16px' }}>Charger</th>
              <th style={{ padding: '12px 16px' }}>Active Days</th>
              <th style={{ padding: '12px 16px' }}>Time Slot</th>
              <th style={{ padding: '12px 16px' }}>Next Booking</th>
              <th style={{ padding: '12px 16px' }}>Status</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {patterns.map((p) => (
              <tr key={p.id} style={{ borderBottom: '1px solid #E4DED5' }}>
                <td style={{ padding: '14px 16px', fontWeight: 600, color: '#1E1915' }}>{p.vehicleReg}</td>
                <td style={{ padding: '14px 16px' }}>{p.chargerName}</td>
                <td style={{ padding: '14px 16px', color: '#6F665D' }}>{p.days.join(', ')}</td>
                <td style={{ padding: '14px 16px', fontVariantNumeric: 'tabular-nums' }}>{p.timeSlot}</td>
                <td style={{ padding: '14px 16px', color: '#1E1915' }}>{p.nextBookingDate}</td>
                <td style={{ padding: '14px 16px' }}>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: p.status === 'Active' ? '#eaf5ee' : '#f3efea',
                      color: p.status === 'Active' ? '#2E7D4F' : '#6F665D',
                    }}
                  >
                    {p.status}
                  </span>
                </td>
                <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                    <button
                      onClick={() => handleTogglePause(p.id)}
                      style={{
                        padding: '4px 10px',
                        background: '#ffffff',
                        border: '1px solid #E4DED5',
                        borderRadius: '4px',
                        color: '#1E1915',
                        fontSize: '11px',
                        cursor: 'pointer',
                      }}
                    >
                      {p.status === 'Active' ? 'Pause' : 'Resume'}
                    </button>
                    <button
                      onClick={() => setDeleteTarget(p)}
                      style={{
                        padding: '4px 8px',
                        background: '#ffffff',
                        border: '1px solid #E4DED5',
                        borderRadius: '4px',
                        color: '#9B2C1F',
                        fontSize: '11px',
                        cursor: 'pointer',
                      }}
                      title="Delete pattern"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Recurring Slot Modal */}
      {showAddModal && (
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
              maxWidth: '480px',
              width: '100%',
              border: '1px solid #E4DED5',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                Configure Recurring Charging Slot
              </h3>
              <button onClick={() => setShowAddModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSavePattern} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '4px' }}>
                  Assign Vehicle
                </label>
                <select
                  value={newVehicleReg}
                  onChange={(e) => setNewVehicleReg(e.target.value)}
                  style={{ width: '100%', height: '36px', padding: '0 10px', background: '#F6F3EE', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '12px' }}
                >
                  {mockFleetVehicles.map((v) => (
                    <option key={v.id} value={v.reg}>
                      {v.reg} ({v.makeModel})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '4px' }}>
                  Select Depot Charger
                </label>
                <select
                  value={newChargerId}
                  onChange={(e) => setNewChargerId(e.target.value)}
                  style={{ width: '100%', height: '36px', padding: '0 10px', background: '#F6F3EE', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '12px' }}
                >
                  {mockFleetDepotChargers.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.name} ({ch.powerKw} kW - ₹{ch.tariffPerKwh}/kWh)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                  Recurring Days of Week
                </label>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {daysOfWeek.map((day) => {
                    const active = newDays.includes(day)
                    return (
                      <button
                        type="button"
                        key={day}
                        onClick={() => handleToggleDay(day)}
                        style={{
                          flex: 1,
                          height: '32px',
                          borderRadius: '4px',
                          border: active ? '1px solid #3A271C' : '1px solid #E4DED5',
                          background: active ? '#3A271C' : '#ffffff',
                          color: active ? '#ffffff' : '#1E1915',
                          fontSize: '11px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {day}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '11px', color: '#6F665D', display: 'block', marginBottom: '4px' }}>Start Time</label>
                  <input
                    type="time"
                    value={newStartTime}
                    onChange={(e) => setNewStartTime(e.target.value)}
                    style={{ width: '100%', height: '36px', padding: '0 8px', background: '#F6F3EE', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '12px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#6F665D', display: 'block', marginBottom: '4px' }}>End Time</label>
                  <input
                    type="time"
                    value={newEndTime}
                    onChange={(e) => setNewEndTime(e.target.value)}
                    style={{ width: '100%', height: '36px', padding: '0 8px', background: '#F6F3EE', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '12px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  style={{ height: '36px', padding: '0 14px', background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '12px', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || newDays.length === 0}
                  style={{
                    height: '36px',
                    padding: '0 18px',
                    background: '#F0A500',
                    border: 'none',
                    borderRadius: '6px',
                    color: '#1E1915',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: submitting || newDays.length === 0 ? 'not-allowed' : 'pointer',
                  }}
                >
                  {submitting ? 'Saving…' : 'Save Pattern'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Pattern Dialog */}
      {deleteTarget && (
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#9B2C1F' }}>
              <AlertTriangle size={20} />
              <h3 style={{ fontSize: '16px', fontWeight: 600, margin: 0 }}>
                Delete Recurring Slot #{deleteTarget.id}?
              </h3>
            </div>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '12px 0 20px 0', lineHeight: 1.5 }}>
              This will remove the pattern and cancel future recurring reservations generated for <strong>{deleteTarget.vehicleReg}</strong>.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                style={{ height: '36px', padding: '0 14px', background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '13px', cursor: 'pointer' }}
              >
                Keep pattern
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                style={{ height: '36px', padding: '0 16px', background: '#9B2C1F', border: 'none', borderRadius: '6px', color: '#ffffff', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

