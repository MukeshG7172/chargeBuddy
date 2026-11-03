'use client'

import { useState, useMemo } from 'react'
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
} from 'lucide-react'
import { mockHostBookings, mockHostChargers, USE_MOCKS } from '@/src/mocks/host'

export default function HostBookingsPage({ onShowToast }) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState('UPCOMING') // 'UPCOMING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
  const [selectedChargerId, setSelectedChargerId] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [dateFilter, setDateFilter] = useState('ALL') // 'ALL' | 'TODAY' | 'WEEK' | 'MONTH'

  // Filter bookings based on active tab and filters
  const filteredBookings = useMemo(() => {
    return mockHostBookings.filter((b) => {
      // Tab filter
      if (activeTab === 'UPCOMING') {
        if (!['CONFIRMED', 'AWAITING_CHECKIN'].includes(b.status)) return false
      } else if (activeTab === 'IN_PROGRESS') {
        if (!['CHARGING', 'AWAITING_PAYMENT'].includes(b.status)) return false
      } else if (activeTab === 'COMPLETED') {
        if (b.status !== 'COMPLETED') return false
      } else if (activeTab === 'CANCELLED') {
        if (!['CANCELLED', 'NO_SHOW'].includes(b.status)) return false
      }

      // Charger filter
      if (selectedChargerId !== 'ALL' && b.chargerId !== selectedChargerId) {
        return false
      }

      // Search query (booking id or driver name)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchesId = b.id.toLowerCase().includes(q)
        const matchesDriver = b.driverName.toLowerCase().includes(q)
        const matchesPlate = b.vehiclePlate.toLowerCase().includes(q)
        if (!matchesId && !matchesDriver && !matchesPlate) return false
      }

      // Date filter
      if (dateFilter === 'TODAY') {
        if (b.date !== '2026-11-03') return false
      }

      return true
    })
  }, [activeTab, selectedChargerId, searchQuery, dateFilter])

  // Tab count badges
  const counts = useMemo(() => {
    return {
      UPCOMING: mockHostBookings.filter((b) => ['CONFIRMED', 'AWAITING_CHECKIN'].includes(b.status)).length,
      IN_PROGRESS: mockHostBookings.filter((b) => ['CHARGING', 'AWAITING_PAYMENT'].includes(b.status)).length,
      COMPLETED: mockHostBookings.filter((b) => b.status === 'COMPLETED').length,
      CANCELLED: mockHostBookings.filter((b) => ['CANCELLED', 'NO_SHOW'].includes(b.status)).length,
    }
  }, [])

  // Export CSV handler
  const handleExportCsv = () => {
    if (filteredBookings.length === 0) return

    const headers = ['Booking ID', 'Date', 'Time Slot', 'Driver', 'Vehicle', 'Plate', 'Charger', 'Status', 'Amount (INR)']
    const rows = filteredBookings.map((b) => [
      b.id,
      b.date,
      `"${b.timeSlot}"`,
      `"${b.driverName}"`,
      `"${b.vehicleModel}"`,
      `"${b.vehiclePlate}"`,
      `"${b.chargerName}"`,
      b.status,
      b.amount.toFixed(2),
    ])

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')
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

  const getStatusBadge = (status) => {
    switch (status) {
      case 'CHARGING':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#eaf5ee', color: '#2E7D4F', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#2E7D4F', animation: 'pulse 1.5s infinite' }} />
            CHARGING
          </span>
        )
      case 'AWAITING_CHECKIN':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#fdf4e7', color: '#9A5B00', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
            CHECK-IN READY
          </span>
        )
      case 'CONFIRMED':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#fdf4e7', color: '#9A5B00', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
            CONFIRMED
          </span>
        )
      case 'AWAITING_PAYMENT':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#fdf4e7', color: '#9A5B00', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
            PAYMENT PENDING
          </span>
        )
      case 'COMPLETED':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#eaf5ee', color: '#2E7D4F', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
            COMPLETED
          </span>
        )
      case 'CANCELLED':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#f3efea', color: '#6F665D', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
            CANCELLED
          </span>
        )
      case 'NO_SHOW':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#fbeae8', color: '#b91c1c', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
            NO SHOW
          </span>
        )
      default:
        return <span>{status}</span>
    }
  }

  return (
    <div style={{ maxWidth: '1120px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
            Bookings & Sessions
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
            Monitor upcoming check-ins, active live charges, and historical booking settlements.
          </p>
        </div>

        <button
          onClick={handleExportCsv}
          disabled={filteredBookings.length === 0}
          style={{
            height: '36px',
            padding: '0 14px',
            background: '#ffffff',
            border: '1px solid #E4DED5',
            borderRadius: '6px',
            color: filteredBookings.length === 0 ? '#b0a9a1' : '#1E1915',
            fontSize: '13px',
            fontWeight: 500,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            cursor: filteredBookings.length === 0 ? 'not-allowed' : 'pointer',
          }}
        >
          <Download size={15} />
          Export CSV
        </button>
      </div>

      {/* Tabs Row */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          borderBottom: '1px solid #E4DED5',
          paddingBottom: '0',
          overflowX: 'auto',
        }}
      >
        {[
          { key: 'UPCOMING', label: 'Upcoming', count: counts.UPCOMING },
          { key: 'IN_PROGRESS', label: 'In Progress', count: counts.IN_PROGRESS },
          { key: 'COMPLETED', label: 'Completed', count: counts.COMPLETED },
          { key: 'CANCELLED', label: 'Cancelled / No Show', count: counts.CANCELLED },
        ].map((tab) => {
          const isActive = activeTab === tab.key
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: '10px 16px',
                background: 'transparent',
                border: 'none',
                borderBottom: isActive ? '2px solid #3A271C' : '2px solid transparent',
                color: isActive ? '#1E1915' : '#6F665D',
                fontWeight: isActive ? 600 : 500,
                fontSize: '13px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                whiteSpace: 'nowrap',
                marginBottom: '-1px',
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
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {tab.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Filter and Search Bar */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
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
            placeholder="Search booking ID, driver name, vehicle plate…"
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
            }}
          >
            <option value="ALL">All chargers</option>
            {mockHostChargers.map((ch) => (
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
            <option value="TODAY">Today (3 Nov 2026)</option>
          </select>
        </div>
      </div>

      {/* Bookings Table / List */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #E4DED5',
          overflow: 'hidden',
        }}
      >
        {filteredBookings.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center' }}>
            <CalendarCheck size={40} style={{ color: '#b0a9a1', margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              No bookings found
            </h3>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '6px 0 0 0' }}>
              There are no bookings matching the selected tab and filter criteria.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#FBF9F6', borderBottom: '1px solid #E4DED5', color: '#6F665D', fontSize: '12px', fontWeight: 600 }}>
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
                        <Clock size={11} /> {b.timeSlot}
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 500, color: '#1E1915', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>{b.driverName}</span>
                        <span style={{ fontSize: '11px', color: '#9A5B00', fontWeight: 600 }}>★ {b.driverRating}</span>
                      </div>
                      <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '2px' }}>
                        {b.driverPhone}
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 500, color: '#1E1915' }}>{b.vehicleModel}</div>
                      <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '2px' }}>{b.vehiclePlate}</div>
                    </td>
                    <td style={{ padding: '14px 16px', color: '#1E1915', fontSize: '12px', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {b.chargerName}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      {getStatusBadge(b.status)}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{b.amount.toFixed(2)}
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

