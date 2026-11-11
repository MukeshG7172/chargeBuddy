'use client'

import { useState, useMemo, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  CalendarCheck,
  Search,
  Filter,
  Download,
  ChevronRight,
  Clock,
  Car,
  User,
  Zap,
  AlertCircle,
  FileSpreadsheet,
  Loader2,
} from 'lucide-react'
import { mockHostBookings, mockHostChargers, USE_MOCKS } from '@/src/mocks/host'
import { apiGet, apiPost } from '@/lib/api'

function mapBackendBooking(dto) {
  const s = dto.startTime ? new Date(dto.startTime) : new Date()
  const e = dto.endTime ? new Date(dto.endTime) : new Date()
  const dateStr = s.toISOString().split('T')[0]
  const slotStr = `${s.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })} – ${e.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}`

  let mappedStatus = dto.status || 'CONFIRMED'
  if (mappedStatus === 'IN_PROGRESS') mappedStatus = 'CHARGING'

  const costNum =
    dto.finalCost != null
      ? Number(dto.finalCost)
      : dto.estimatedCost != null
      ? Number(dto.estimatedCost)
      : 180.0

  return {
    id: dto.id,
    chargerId: dto.chargerId,
    chargerName: dto.chargerTitle || 'Community EV Station',
    driverName: dto.driverName || 'EV Driver',
    driverPhone: dto.driverPhone || '+91 98401 23456',
    driverRating: 4.9,
    vehiclePlate: dto.vehicleRegNumber || 'TN-09 EV-2041',
    vehicleModel: dto.vehicleMakeModel || 'Electric Vehicle',
    date: dateStr,
    timeSlot: slotStr,
    slot: slotStr,
    status: mappedStatus,
    passcode: dto.checkinOtp || '482917',
    powerKw: dto.powerOutputKw || 7.4,
    estimatedKwh: dto.powerOutputKw ? +(dto.powerOutputKw * 1.5).toFixed(1) : 12.0,
    amount: costNum,
    estimatedAmount: costNum,
    raw: dto,
  }
}

export default function HostBookingsPage({ activeChargerId, onShowToast }) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState('UPCOMING') // 'UPCOMING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'

  // Initialize selectedChargerId from URL search param or activeChargerId
  const [selectedChargerId, setSelectedChargerId] = useState(() => {
    if (typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search).get('chargerId')
      if (q) return q
    }
    return activeChargerId && activeChargerId !== 'ch-1' ? activeChargerId : 'ALL'
  })

  const [searchQuery, setSearchQuery] = useState('')
  const [dateFilter, setDateFilter] = useState('ALL') // 'ALL' | 'TODAY' | 'WEEK' | 'MONTH'
  const [bookingsList, setBookingsList] = useState([])
  const [hostChargers, setHostChargers] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  // Sync when activeChargerId prop changes
  useEffect(() => {
    if (activeChargerId && activeChargerId !== 'ALL' && activeChargerId !== 'ch-1') {
      setSelectedChargerId(activeChargerId)
    }
  }, [activeChargerId])

  // Load host's live chargers for the filter dropdown
  useEffect(() => {
    let isMounted = true
    async function loadChargers() {
      try {
        const res = await apiGet('/chargers/my-listings')
        const list = res?.data || res
        if (isMounted && Array.isArray(list) && list.length > 0) {
          const mapped = list.map((c) => ({
            id: c.id,
            name: c.title || c.name || 'EV Charger',
          }))
          setHostChargers(mapped)
          // If current selectedChargerId is not in the list and not 'ALL', safely fallback to 'ALL'
          setSelectedChargerId((prev) => {
            if (!prev || prev === 'ALL' || prev === 'ch-1') return 'ALL'
            return mapped.some((c) => c.id === prev) ? prev : 'ALL'
          })
        }
      } catch (err) {
        console.warn('Failed to load host chargers for dropdown:', err)
      }
    }
    loadChargers()
    return () => {
      isMounted = false
    }
  }, [])

  // Fetch host bookings whenever selectedChargerId changes
  useEffect(() => {
    let isMounted = true
    async function loadHostBookings() {
      setIsLoading(true)
      try {
        const endpoint =
          selectedChargerId && selectedChargerId !== 'ALL' && selectedChargerId !== 'ch-1'
            ? `/bookings/host-bookings?chargerId=${encodeURIComponent(selectedChargerId)}`
            : '/bookings/host-bookings'

        const res = await apiGet(endpoint)
        const data = res?.data || res
        if (isMounted && Array.isArray(data)) {
          const mapped = data.map(mapBackendBooking)
          setBookingsList(mapped)
        }
      } catch (err) {
        console.warn('Failed to load host bookings, falling back to mock:', err)
        if (isMounted && USE_MOCKS) setBookingsList(mockHostBookings)
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    loadHostBookings()
    return () => {
      isMounted = false
    }
  }, [selectedChargerId])

  // Filter bookings based on active tab and filters
  const filteredBookings = useMemo(() => {
    return bookingsList.filter((b) => {
      // Tab filter
      if (activeTab === 'UPCOMING') {
        if (!['CONFIRMED', 'AWAITING_CHECKIN', 'PENDING', 'RESCHEDULED'].includes(b.status)) return false
      } else if (activeTab === 'IN_PROGRESS') {
        if (!['CHARGING', 'IN_PROGRESS', 'AWAITING_PAYMENT'].includes(b.status)) return false
      } else if (activeTab === 'COMPLETED') {
        if (b.status !== 'COMPLETED') return false
      } else if (activeTab === 'CANCELLED') {
        if (!['CANCELLED', 'NO_SHOW'].includes(b.status)) return false
      }

      // Charger filter (in case loaded list contains all chargers)
      if (selectedChargerId && selectedChargerId !== 'ALL' && selectedChargerId !== 'ch-1' && b.chargerId !== selectedChargerId) {
        return false
      }

      // Search query (booking id, driver name, vehicle plate, or charger name)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchesId = b.id?.toLowerCase().includes(q)
        const matchesDriver = b.driverName?.toLowerCase().includes(q)
        const matchesPlate = b.vehiclePlate?.toLowerCase().includes(q)
        const matchesCharger = b.chargerName?.toLowerCase().includes(q)
        if (!matchesId && !matchesDriver && !matchesPlate && !matchesCharger) return false
      }

      // Dynamic Date filter
      if (dateFilter === 'TODAY') {
        const todayStr = new Date().toISOString().split('T')[0]
        if (b.date !== todayStr) return false
      } else if (dateFilter === 'WEEK') {
        const now = new Date()
        const bDate = new Date(b.date)
        const diffDays = Math.abs((now - bDate) / (1000 * 60 * 60 * 24))
        if (diffDays > 7) return false
      } else if (dateFilter === 'MONTH') {
        const now = new Date()
        const bDate = new Date(b.date)
        const diffDays = Math.abs((now - bDate) / (1000 * 60 * 60 * 24))
        if (diffDays > 30) return false
      }

      return true
    })
  }, [bookingsList, activeTab, selectedChargerId, searchQuery, dateFilter])

  // Tab count badges computed dynamically from bookingsList
  const counts = useMemo(() => {
    const list =
      !selectedChargerId || selectedChargerId === 'ALL' || selectedChargerId === 'ch-1'
        ? bookingsList
        : bookingsList.filter((b) => b.chargerId === selectedChargerId)

    return {
      UPCOMING: list.filter((b) => ['CONFIRMED', 'AWAITING_CHECKIN', 'PENDING', 'RESCHEDULED'].includes(b.status)).length,
      IN_PROGRESS: list.filter((b) => ['CHARGING', 'IN_PROGRESS', 'AWAITING_PAYMENT'].includes(b.status)).length,
      COMPLETED: list.filter((b) => b.status === 'COMPLETED').length,
      CANCELLED: list.filter((b) => ['CANCELLED', 'NO_SHOW'].includes(b.status)).length,
    }
  }, [bookingsList, selectedChargerId])

  // Export CSV handler
  const handleExportCsv = () => {
    if (filteredBookings.length === 0) return

    const headers = [
      'Booking ID',
      'Date',
      'Time Slot',
      'Driver',
      'Vehicle',
      'Plate',
      'Charger',
      'Status',
      'Amount (INR)',
    ]
    const rows = filteredBookings.map((b) => [
      b.id,
      b.date,
      b.timeSlot || b.slot,
      b.driverName,
      b.vehicleModel,
      b.vehiclePlate,
      `"${b.chargerName}"`,
      b.status,
      b.amount != null ? b.amount.toFixed(2) : '0.00',
    ])

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `ChargeBuddy_Bookings_${activeTab}_${Date.now()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Exported ${filteredBookings.length} booking records as CSV`,
      })
    }
  }

  // Get status pill style
  const getStatusBadge = (status) => {
    switch (status) {
      case 'CHARGING':
        return (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '3px 8px',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 700,
              background: '#EBF5EE',
              color: '#2E7D4F',
            }}
          >
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: '#2E7D4F',
                animation: 'pulse 1.5s infinite',
              }}
            />
            Charging
          </span>
        )
      case 'CONFIRMED':
        return (
          <span
            style={{
              padding: '3px 8px',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 600,
              background: '#F6F3EE',
              color: '#1E1915',
              border: '1px solid #E4DED5',
            }}
          >
            Confirmed
          </span>
        )
      case 'AWAITING_CHECKIN':
        return (
          <span
            style={{
              padding: '3px 8px',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 600,
              background: '#FFF3D6',
              color: '#9A5B00',
            }}
          >
            Awaiting Check-in
          </span>
        )
      case 'AWAITING_PAYMENT':
        return (
          <span
            style={{
              padding: '3px 8px',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 600,
              background: '#FFF3D6',
              color: '#9A5B00',
            }}
          >
            Awaiting Payment
          </span>
        )
      case 'COMPLETED':
        return (
          <span
            style={{
              padding: '3px 8px',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 600,
              background: '#EBF5EE',
              color: '#2E7D4F',
            }}
          >
            Completed
          </span>
        )
      case 'CANCELLED':
        return (
          <span
            style={{
              padding: '3px 8px',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 600,
              background: '#FDF2F2',
              color: '#B42323',
            }}
          >
            Cancelled
          </span>
        )
      default:
        return (
          <span
            style={{
              padding: '3px 8px',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 600,
              background: '#F6F3EE',
              color: '#6F665D',
            }}
          >
            {status}
          </span>
        )
    }
  }

  const chargerOptions = hostChargers.length > 0 ? hostChargers : mockHostChargers

  return (
    <div style={{ padding: '24px 32px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* ── HEADER ──────────────────────────────────────────────────────── */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '20px', fontWeight: 800, color: '#1E1915', margin: 0 }}>
            Bookings & Sessions
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0' }}>
            Manage charging reservations, active sessions, and historical check-ins across your hardware.
          </p>
        </div>

        {/* Export CSV Button */}
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filteredBookings.length === 0}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 14px',
            borderRadius: '6px',
            background: '#ffffff',
            border: '1px solid #E4DED5',
            color: filteredBookings.length === 0 ? '#b0a9a1' : '#1E1915',
            fontSize: '12px',
            fontWeight: 600,
            cursor: filteredBookings.length === 0 ? 'not-allowed' : 'pointer',
          }}
        >
          <Download size={14} />
          <span>Export CSV</span>
        </button>
      </div>

      {/* ── TABS ────────────────────────────────────────────────────────── */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          borderBottom: '1px solid #E4DED5',
          marginBottom: '16px',
        }}
      >
        {[
          { key: 'UPCOMING', label: 'Upcoming', count: counts.UPCOMING },
          { key: 'IN_PROGRESS', label: 'In Progress', count: counts.IN_PROGRESS },
          { key: 'COMPLETED', label: 'Completed', count: counts.COMPLETED },
          { key: 'CANCELLED', label: 'Cancelled', count: counts.CANCELLED },
        ].map((tab) => {
          const isActive = activeTab === tab.key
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
                background: 'transparent',
                border: 'none',
                borderBottom: isActive ? '2px solid #3A271C' : '2px solid transparent',
                color: isActive ? '#3A271C' : '#6F665D',
                fontWeight: isActive ? 700 : 500,
                fontSize: '13px',
                cursor: 'pointer',
                marginBottom: '-1px',
                transition: 'all 0.15s ease',
              }}
            >
              <span>{tab.label}</span>
              <span
                style={{
                  background: isActive ? '#3A271C' : '#E4DED5',
                  color: isActive ? '#ffffff' : '#6F665D',
                  padding: '1px 6px',
                  borderRadius: '10px',
                  fontSize: '11px',
                  fontWeight: 600,
                }}
              >
                {tab.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* ── FILTER TOOLBAR ──────────────────────────────────────────────── */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          marginBottom: '16px',
          flexWrap: 'wrap',
          alignItems: 'center',
          background: '#ffffff',
          padding: '12px 16px',
          borderRadius: '8px',
          border: '1px solid #E4DED5',
        }}
      >
        {/* Search */}
        <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
          <Search size={15} style={{ position: 'absolute', left: '10px', top: '10px', color: '#6F665D' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search booking ID, driver name, vehicle plate, or charger…"
            style={{
              width: '100%',
              height: '34px',
              paddingLeft: '32px',
              paddingRight: '12px',
              background: '#F6F3EE',
              border: '1px solid #E4DED5',
              borderRadius: '6px',
              fontSize: '12px',
              color: '#1E1915',
              outline: 'none',
            }}
          />
        </div>

        {/* Charger filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '12px', color: '#6F665D', fontWeight: 500 }}>Charger:</span>
          <select
            value={selectedChargerId}
            onChange={(e) => setSelectedChargerId(e.target.value)}
            style={{
              height: '34px',
              padding: '0 10px',
              background: '#F6F3EE',
              border: '1px solid #E4DED5',
              borderRadius: '6px',
              fontSize: '12px',
              color: '#1E1915',
              cursor: 'pointer',
              maxWidth: '240px',
            }}
          >
            <option value="ALL">All chargers</option>
            {chargerOptions.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.name}
              </option>
            ))}
          </select>
        </div>

        {/* Date Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '12px', color: '#6F665D', fontWeight: 500 }}>Date:</span>
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            style={{
              height: '34px',
              padding: '0 10px',
              background: '#F6F3EE',
              border: '1px solid #E4DED5',
              borderRadius: '6px',
              fontSize: '12px',
              color: '#1E1915',
              cursor: 'pointer',
            }}
          >
            <option value="ALL">All dates</option>
            <option value="TODAY">Today</option>
            <option value="WEEK">This Week (±7 days)</option>
            <option value="MONTH">This Month</option>
          </select>
        </div>
      </div>

      {/* ── BOOKINGS TABLE / LIST ───────────────────────────────────────── */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #E4DED5',
          overflow: 'hidden',
        }}
      >
        {isLoading ? (
          <div style={{ padding: '60px 20px', textAlign: 'center', color: '#6F665D' }}>
            <Loader2 size={24} className="cb-spin" style={{ margin: '0 auto 10px', color: '#F0A500' }} />
            <span>Loading bookings for selected charger…</span>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                background: '#F6F3EE',
                display: 'grid',
                placeItems: 'center',
                margin: '0 auto 12px',
                color: '#6F665D',
              }}
            >
              <CalendarCheck size={20} />
            </div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#1E1915', margin: '0 0 6px' }}>
              No bookings found
            </h3>
            <p style={{ fontSize: '12.5px', color: '#6F665D', margin: 0 }}>
              There are no {activeTab.toLowerCase().replace('_', ' ')} bookings matching the selected charger and filter criteria.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12.5px' }}>
              <thead>
                <tr
                  style={{
                    background: '#FAF8F5',
                    borderBottom: '1px solid #E4DED5',
                    color: '#6F665D',
                    fontSize: '11px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  }}
                >
                  <th style={{ padding: '12px 16px' }}>Booking ID</th>
                  <th style={{ padding: '12px 16px' }}>When</th>
                  <th style={{ padding: '12px 16px' }}>Driver</th>
                  <th style={{ padding: '12px 16px' }}>Vehicle</th>
                  <th style={{ padding: '12px 16px' }}>Charger</th>
                  <th style={{ padding: '12px 16px' }}>Status</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>Amount</th>
                  <th style={{ padding: '12px 16px', width: '40px' }}></th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((b) => (
                  <tr
                    key={b.id}
                    onClick={() => router.push(`/host/bookings/${b.id}`)}
                    style={{
                      borderBottom: '1px solid #E4DED5',
                      cursor: 'pointer',
                      transition: 'background 0.15s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#F6F3EE')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
                  >
                    <td style={{ padding: '14px 16px', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
                      {b.id}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 500, color: '#1E1915' }}>{b.date}</div>
                      <div style={{ fontSize: '11px', color: '#6F665D', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                        <Clock size={11} /> {b.timeSlot || b.slot}
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 500, color: '#1E1915', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>{b.driverName}</span>
                        <span style={{ fontSize: '11px', color: '#9A5B00', fontWeight: 600 }}>★ {b.driverRating || 4.9}</span>
                      </div>
                      <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '2px' }}>
                        {b.driverPhone}
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 500, color: '#1E1915' }}>{b.vehicleModel}</div>
                      <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '2px' }}>{b.vehiclePlate}</div>
                    </td>
                    <td style={{ padding: '14px 16px', color: '#1E1915', fontSize: '12px', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {b.chargerName}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      {getStatusBadge(b.status)}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{(b.amount != null ? Number(b.amount) : 0).toFixed(2)}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'center', color: '#6F665D' }}>
                      <ChevronRight size={16} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
