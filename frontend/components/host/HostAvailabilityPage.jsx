'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Calendar,
  Clock,
  Copy,
  RotateCcw,
  Plus,
  AlertTriangle,
  Check,
  Moon,
  Sun,
  Loader2,
} from 'lucide-react'
import { mockHostChargers } from '@/src/mocks/host'

export default function HostAvailabilityPage({ chargerId = 'ch-1', onShowToast }) {
  const router = useRouter()
  const charger = mockHostChargers.find((c) => c.id === chargerId) || mockHostChargers[0]

  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

  // 30-min time intervals from 06:00 to 22:00 (32 intervals)
  const timeSlots = []
  for (let h = 6; h < 22; h++) {
    const hh = String(h).padStart(2, '0')
    timeSlots.push(`${hh}:00`)
    timeSlots.push(`${hh}:30`)
  }

  // Initial grid state: default free slots between 06:00 and 22:00
  const buildInitialGrid = () => {
    const grid = {}
    daysOfWeek.forEach((day) => {
      grid[day] = timeSlots.map((time) => {
        // Quiet hours: after 22:00 or before 06:00
        return true // free
      })
    })
    return grid
  }

  const [grid, setGrid] = useState(buildInitialGrid())
  const [quietHours, setQuietHours] = useState({
    start: '22:00',
    end: '06:00',
    reason: 'Residential quiet hours',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  })
  const [isSaving, setIsSaving] = useState(false)

  // Toggle single 30-min slot
  const toggleSlot = (day, slotIdx) => {
    setGrid((prev) => {
      const nextDaySlots = [...prev[day]]
      nextDaySlots[slotIdx] = !nextDaySlots[slotIdx]
      return { ...prev, [day]: nextDaySlots }
    })
  }

  // Copy Monday schedule to all days
  const handleCopyMonday = () => {
    const mondaySlots = [...grid.Mon]
    setGrid((prev) => {
      const next = {}
      daysOfWeek.forEach((d) => {
        next[d] = [...mondaySlots]
      })
      return next
    })
    if (onShowToast) onShowToast('Monday schedule copied to all days.', 'success')
  }

  // Clear a day's schedule
  const handleClearDay = (day) => {
    setGrid((prev) => ({
      ...prev,
      [day]: timeSlots.map(() => false),
    }))
    if (onShowToast) onShowToast(`Cleared schedule for ${day}.`, 'info')
  }

  // Reset to initial
  const handleReset = () => {
    setGrid(buildInitialGrid())
    if (onShowToast) onShowToast('Schedule reset to default.', 'info')
  }

  // Save Schedule
  const handleSaveSchedule = () => {
    setIsSaving(true)
    setTimeout(() => {
      setIsSaving(false)
      if (onShowToast) onShowToast('Weekly availability & quiet hours saved.', 'success')
    }, 600)
  }

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto' }}>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#1E1915', margin: 0 }}>
              Availability and quiet hours
            </h1>
            <span style={{ fontSize: '12px', color: '#6F665D' }}>({charger.name})</span>
          </div>
          <span style={{ fontSize: '13px', color: '#6F665D' }}>
            Click cells to mark free charging windows. Gray hashed slots are residential quiet hours.
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            onClick={handleReset}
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
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleCopyMonday}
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
            <Copy size={13} />
            <span>Copy Monday to all</span>
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSaveSchedule}
            style={{
              padding: '7px 18px',
              borderRadius: '6px',
              background: '#F0A500',
              color: '#3A271C',
              border: 'none',
              fontSize: '12px',
              fontWeight: 700,
              cursor: isSaving ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {isSaving && <Loader2 size={13} className="cb-spin" />}
            <span>Save schedule</span>
          </button>
        </div>
      </div>

      {/* ── WEEKLY 30-MIN GRID (Mon - Sun, 6 AM to 10 PM) ────────────────── */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #E4DED5',
          borderRadius: '8px',
          padding: '20px',
          marginBottom: '24px',
          overflowX: 'auto',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '12px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '12px', height: '12px', background: '#2E7D4F', borderRadius: '3px' }} />
              <strong>Free / Bookable</strong>
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '12px', height: '12px', background: '#E4DED5', borderRadius: '3px' }} />
              <span>Blocked / Off</span>
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '12px', height: '12px', background: '#3A271C', borderRadius: '3px' }} />
              <span>Quiet hours</span>
            </span>
          </div>

          <span style={{ fontSize: '11px', color: '#6F665D' }}>
            Click cell to toggle 30-min window
          </span>
        </div>

        {/* Time Labels Bar */}
        <div style={{ display: 'grid', gridTemplateColumns: '50px repeat(32, 1fr)', gap: '2px', marginBottom: '4px' }}>
          <span />
          {timeSlots.map((t, idx) => (
            <span
              key={idx}
              style={{
                fontSize: '9px',
                color: idx % 2 === 0 ? '#1E1915' : 'transparent',
                fontWeight: 600,
                textAlign: 'center',
                fontFamily: 'monospace',
              }}
            >
              {idx % 2 === 0 ? t.slice(0, 2) : ''}
            </span>
          ))}
        </div>

        {/* 7 Days Rows */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {daysOfWeek.map((day) => (
            <div
              key={day}
              style={{
                display: 'grid',
                gridTemplateColumns: '50px repeat(32, 1fr)',
                gap: '2px',
                alignItems: 'center',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: '6px' }}>
                <strong style={{ fontSize: '12px', color: '#1E1915' }}>{day}</strong>
              </div>

              {timeSlots.map((time, sIdx) => {
                const isFree = grid[day]?.[sIdx]
                return (
                  <button
                    key={sIdx}
                    type="button"
                    onClick={() => toggleSlot(day, sIdx)}
                    title={`${day} ${time} - ${isFree ? 'Free (click to block)' : 'Blocked (click to enable)'}`}
                    style={{
                      height: '24px',
                      borderRadius: '2px',
                      border: 'none',
                      background: isFree ? '#2E7D4F' : '#E4DED5',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  />
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {/* ── 2-COLUMN BOTTOM: QUIET HOURS & DRIVER PREVIEW ─────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Quiet Hours Section */}
        <div style={{ background: '#FFFFFF', border: '1px solid #E4DED5', borderRadius: '8px', padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <Moon size={16} color="#3A271C" />
            <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#1E1915', margin: 0 }}>
              Residential Quiet Hours
            </h3>
          </div>
          <p style={{ fontSize: '12px', color: '#6F665D', margin: '0 0 14px' }}>
            Prevents vehicles from entering or running loud cooling fans during neighborhood rest hours.
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px', fontSize: '12.5px' }}>
            <span>Quiet blackout:</span>
            <input
              type="time"
              value={quietHours.start}
              onChange={(e) => setQuietHours({ ...quietHours, start: e.target.value })}
              style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '12px' }}
            />
            <span>to</span>
            <input
              type="time"
              value={quietHours.end}
              onChange={(e) => setQuietHours({ ...quietHours, end: e.target.value })}
              style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '12px' }}
            />
          </div>

          <div style={{ fontSize: '11.5px', color: '#6F665D' }}>
            Active on all 7 days. Bookings cannot start or overlap this window.
          </div>
        </div>

        {/* Preview Panel: "How drivers will see tomorrow" */}
        <div style={{ background: '#FFFFFF', border: '1px solid #E4DED5', borderRadius: '8px', padding: '20px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#1E1915', margin: '0 0 4px' }}>
            How drivers will see tomorrow
          </h3>
          <span style={{ fontSize: '12px', color: '#6F665D', display: 'block', marginBottom: '14px' }}>
            Preview of available slots on the driver booking screen.
          </span>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: '#EBF5EE', borderRadius: '4px', color: '#2E7D4F', fontWeight: 600 }}>
              <span>06:00 - 09:30</span>
              <span>Available · 7.4 kW</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: '#FEF6E7', borderRadius: '4px', color: '#9A5B00', fontWeight: 600 }}>
              <span>09:30 - 11:30</span>
              <span>Booked (Ravi Kumar - Tata Nexon)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: '#EBF5EE', borderRadius: '4px', color: '#2E7D4F', fontWeight: 600 }}>
              <span>11:30 - 17:00</span>
              <span>Available · 7.4 kW</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: '#F6F3EE', borderRadius: '4px', color: '#6F665D' }}>
              <span>22:00 - 06:00</span>
              <span>Quiet hours (No booking)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

