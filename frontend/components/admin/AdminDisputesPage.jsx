'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertOctagon,
  Clock,
  Filter,
  Kanban,
  List,
  AlertTriangle,
  ChevronRight,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react'
import { mockAdminDisputes } from '@/src/mocks/admin'

export default function AdminDisputesPage() {
  const router = useRouter()
  const [disputes, setDisputes] = useState(mockAdminDisputes)
  const [viewMode, setViewMode] = useState('board') // 'board' or 'table'
  const [filterCategory, setFilterCategory] = useState('ALL')

  const getWaitingHours = (openedAt) => {
    const diffMs = new Date() - new Date(openedAt)
    return Math.floor(diffMs / (1000 * 60 * 60))
  }

  const filteredDisputes = disputes.filter((d) => {
    if (filterCategory === 'ALL') return true
    return d.category === filterCategory
  })

  const columns = [
    { key: 'Open', label: 'Open / Triage', color: '#9B2C1F' },
    { key: 'Under review', label: 'Under Review', color: '#9A5B00' },
    { key: 'Resolved', label: 'Resolved / Closed', color: '#2E7D4F' },
  ]

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
      {/* Page Title & View Switch */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              Dispute Resolution Board
            </h1>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                background: '#FDE8E8',
                color: '#9B2C1F',
                padding: '2px 8px',
                borderRadius: '4px',
              }}
            >
              48h Strict SLA
            </span>
          </div>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
            Arbitrate payment holds, charger outages and host-driver grievances.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {/* Category Filter */}
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            style={{
              height: '34px',
              borderRadius: '6px',
              border: '1px solid #E4DED5',
              padding: '0 10px',
              fontSize: '13px',
              background: '#ffffff',
            }}
          >
            <option value="ALL">All Categories</option>
            <option value="Charger unavailable">Charger unavailable</option>
            <option value="Power cut / trip">Power cut / trip</option>
            <option value="Host no-show">Host no-show</option>
            <option value="Meter discrepancy">Meter discrepancy</option>
          </select>

          {/* Toggle buttons */}
          <div style={{ display: 'flex', border: '1px solid #E4DED5', borderRadius: '6px', overflow: 'hidden' }}>
            <button
              onClick={() => setViewMode('board')}
              style={{
                height: '34px',
                padding: '0 12px',
                background: viewMode === 'board' ? '#3A271C' : '#ffffff',
                color: viewMode === 'board' ? '#ffffff' : '#6F665D',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '12px',
                fontWeight: 500,
              }}
            >
              <Kanban size={14} /> Board
            </button>
            <button
              onClick={() => setViewMode('table')}
              style={{
                height: '34px',
                padding: '0 12px',
                background: viewMode === 'table' ? '#3A271C' : '#ffffff',
                color: viewMode === 'table' ? '#ffffff' : '#6F665D',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '12px',
                fontWeight: 500,
              }}
            >
              <List size={14} /> Table
            </button>
          </div>
        </div>
      </div>

      {/* Kanban Board View */}
      {viewMode === 'board' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', alignItems: 'start' }}>
          {columns.map((col) => {
            const colDisputes = filteredDisputes.filter((d) => d.status === col.key)
            return (
              <div
                key={col.key}
                style={{
                  background: '#F0EFEA',
                  borderRadius: '8px',
                  border: '1px solid #E4DED5',
                  padding: '16px',
                  minHeight: '400px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: col.color }} />
                    <h2 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                      {col.label}
                    </h2>
                  </div>
                  <span
                    style={{
                      fontSize: '12px',
                      fontWeight: 600,
                      background: '#ffffff',
                      border: '1px solid #E4DED5',
                      padding: '1px 8px',
                      borderRadius: '12px',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {colDisputes.length}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {colDisputes.length === 0 ? (
                    <div style={{ padding: '24px 12px', textAlign: 'center', fontSize: '12px', color: '#6F665D' }}>
                      No disputes in this column.
                    </div>
                  ) : (
                    colDisputes.map((d) => {
                      const waitingHours = getWaitingHours(d.openedAt)
                      const isOverdue = waitingHours >= 48
                      const isWarning = waitingHours >= 24 && waitingHours < 48

                      return (
                        <div
                          key={d.id}
                          onClick={() => router.push(`/admin/disputes/${d.id}`)}
                          style={{
                            background: '#ffffff',
                            border: `1px solid ${isOverdue ? '#9B2C1F' : isWarning ? '#F0A500' : '#E4DED5'}`,
                            borderRadius: '6px',
                            padding: '14px',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                            <span style={{ fontSize: '11px', fontWeight: 600, color: '#3A271C' }}>
                              {d.id} · {d.bookingId}
                            </span>
                            {d.status !== 'Resolved' && (
                              <span
                                style={{
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  padding: '2px 6px',
                                  borderRadius: '4px',
                                  background: isOverdue ? '#FDE8E8' : isWarning ? '#FFF4E5' : '#F6F3EE',
                                  color: isOverdue ? '#9B2C1F' : isWarning ? '#9A5B00' : '#6F665D',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                }}
                              >
                                <Clock size={10} /> {waitingHours}h open
                              </span>
                            )}
                          </div>

                          <div style={{ fontSize: '13px', fontWeight: 600, color: '#1E1915', marginBottom: '4px' }}>
                            {d.category}
                          </div>

                          <p style={{ fontSize: '12px', color: '#6F665D', margin: '0 0 10px 0', lineHeight: 1.4 }}>
                            {d.description ? d.description.slice(0, 75) + '…' : 'Driver contested session.'}
                          </p>

                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              fontSize: '11px',
                              borderTop: '1px solid #F6F3EE',
                              paddingTop: '8px',
                              color: '#6F665D',
                            }}
                          >
                            <span>
                              {d.driverName} vs {d.hostName}
                            </span>
                            <strong style={{ color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
                              ₹{d.amountInDispute || 340}
                            </strong>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* Table List View */
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: '#F6F3EE', borderBottom: '1px solid #E4DED5', color: '#6F665D' }}>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Dispute & Booking</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Parties</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Grievance Category</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Waiting SLA</th>
                <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Amount</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Status</th>
                <th style={{ padding: '12px 16px', width: '40px' }}></th>
              </tr>
            </thead>
            <tbody>
              {filteredDisputes.map((d) => {
                const waitingHours = getWaitingHours(d.openedAt)
                const isOverdue = waitingHours >= 48
                return (
                  <tr
                    key={d.id}
                    onClick={() => router.push(`/admin/disputes/${d.id}`)}
                    style={{ borderBottom: '1px solid #E4DED5', cursor: 'pointer' }}
                  >
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 600, color: '#3A271C' }}>{d.id}</div>
                      <div style={{ fontSize: '11px', color: '#6F665D' }}>{d.bookingId}</div>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 500 }}>{d.driverName}</div>
                      <div style={{ fontSize: '11px', color: '#6F665D' }}>vs {d.hostName}</div>
                    </td>
                    <td style={{ padding: '12px 16px', fontWeight: 500 }}>{d.category}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '4px',
                          background: isOverdue ? '#FDE8E8' : '#FFF4E5',
                          color: isOverdue ? '#9B2C1F' : '#9A5B00',
                        }}
                      >
                        {waitingHours}h elapsed
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                      ₹{d.amountInDispute || 340}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '4px',
                          background: d.status === 'Resolved' ? '#EBF5EE' : '#FFF4E5',
                          color: d.status === 'Resolved' ? '#2E7D4F' : '#9A5B00',
                        }}
                      >
                        {d.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: '#6F665D' }}>
                      <ChevronRight size={16} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

