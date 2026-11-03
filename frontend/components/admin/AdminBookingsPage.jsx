'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  CalendarCheck,
  Search,
  Filter,
  AlertOctagon,
  ChevronRight,
  Clock,
  ArrowUpDown,
} from 'lucide-react'
import { mockAdminBookings } from '@/src/mocks/admin'

export default function AdminBookingsPage() {
  const router = useRouter()
  const [bookings, setBookings] = useState(mockAdminBookings)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const filtered = bookings.filter((b) => {
    const q = search.toLowerCase()
    const matchesSearch =
      b.id.toLowerCase().includes(q) ||
      b.driverName.toLowerCase().includes(q) ||
      b.hostName.toLowerCase().includes(q) ||
      b.chargerName.toLowerCase().includes(q)

    const matchesStatus = statusFilter === 'ALL' || b.status.toUpperCase() === statusFilter

    return matchesSearch && matchesStatus
  })

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
      {/* Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', margin: '0 0 4px 0' }}>
            Bookings Ledger
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: 0 }}>
            Inspect all driver reservations, check-in statuses, energy delivery and dispute escalations.
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #E4DED5',
          borderRadius: '8px',
          padding: '16px',
          marginBottom: '20px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          alignItems: 'center',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 260px', minWidth: '220px' }}>
          <Search
            size={16}
            color="#6F665D"
            style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            type="text"
            placeholder="Search by booking ref, driver, host, station..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              height: '38px',
              borderRadius: '6px',
              border: '1px solid #E4DED5',
              paddingLeft: '36px',
              paddingRight: '12px',
              fontSize: '13px',
              background: '#F6F3EE',
            }}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{
            height: '38px',
            borderRadius: '6px',
            border: '1px solid #E4DED5',
            padding: '0 12px',
            fontSize: '13px',
            background: '#ffffff',
            color: '#1E1915',
          }}
        >
          <option value="ALL">All Statuses</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="CHARGING">Charging</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="DISPUTED">Disputed</option>
        </select>
      </div>

      {/* Table */}
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #E4DED5',
          borderRadius: '8px',
          overflow: 'hidden',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#F6F3EE', borderBottom: '1px solid #E4DED5', color: '#6F665D' }}>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Booking Ref</th>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Driver</th>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Host & Station</th>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Scheduled Slot</th>
              <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Total (₹)</th>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Status</th>
              <th style={{ padding: '12px 16px', width: '40px' }}></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: '36px', textAlign: 'center', color: '#6F665D' }}>
                  No bookings found matching criteria.
                </td>
              </tr>
            ) : (
              filtered.map((b) => (
                <tr
                  key={b.id}
                  onClick={() => router.push(`/admin/bookings/${b.id}`)}
                  style={{
                    borderBottom: '1px solid #E4DED5',
                    cursor: 'pointer',
                    transition: 'background 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#FAF8F5')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
                >
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 600, color: '#3A271C' }}>{b.id}</div>
                    <div style={{ fontSize: '11px', color: '#6F665D' }}>OTP: {b.otp || '5921'}</div>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 500 }}>{b.driverName}</div>
                    <div style={{ fontSize: '11px', color: '#6F665D' }}>{b.driverPhone || '+91 98400 12890'}</div>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 500 }}>{b.chargerName}</div>
                    <div style={{ fontSize: '11px', color: '#6F665D' }}>Host: {b.hostName}</div>
                  </td>
                  <td style={{ padding: '12px 16px', color: '#6F665D' }}>
                    <div>{b.startTime}</div>
                    <div style={{ fontSize: '11px' }}>{b.duration || '2 hours'}</div>
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                    ₹{b.amount}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '4px',
                          background:
                            b.status === 'Completed'
                              ? '#EBF5EE'
                              : b.status === 'Charging'
                              ? '#EAF0F6'
                              : b.status === 'Confirmed'
                              ? '#FFF4E5'
                              : b.status === 'Cancelled'
                              ? '#FDE8E8'
                              : '#FFF5F5',
                          color:
                            b.status === 'Completed'
                              ? '#2E7D4F'
                              : b.status === 'Charging'
                              ? '#1A56DB'
                              : b.status === 'Confirmed'
                              ? '#9A5B00'
                              : b.status === 'Cancelled'
                              ? '#9B2C1F'
                              : '#9B2C1F',
                        }}
                      >
                        {b.status}
                      </span>
                      {b.isDisputed && (
                        <span
                          title="Dispute filed"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            background: '#FDE8E8',
                            color: '#9B2C1F',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            fontSize: '10px',
                            fontWeight: 700,
                          }}
                        >
                          DISPUTE
                        </span>
                      )}
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', color: '#6F665D' }}>
                    <ChevronRight size={16} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

