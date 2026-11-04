'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Zap,
  Search,
  Filter,
  AlertTriangle,
  ChevronRight,
  ShieldAlert,
  ArrowUpDown,
} from 'lucide-react'
import { mockAdminChargers } from '@/src/mocks/admin'

export default function AdminChargersPage() {
  const router = useRouter()
  const [chargers, setChargers] = useState(mockAdminChargers)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [connectorFilter, setConnectorFilter] = useState('ALL')
  const [powerFilter, setPowerFilter] = useState('ALL')

  const filtered = chargers.filter((c) => {
    const q = search.toLowerCase()
    const matchesSearch =
      c.name.toLowerCase().includes(q) ||
      c.hostName.toLowerCase().includes(q) ||
      c.address.toLowerCase().includes(q) ||
      c.id.toLowerCase().includes(q)

    const matchesStatus = statusFilter === 'ALL' || c.status.toUpperCase() === statusFilter
    const matchesConnector = connectorFilter === 'ALL' || c.connector === connectorFilter
    
    let matchesPower = true
    if (powerFilter === 'SLOW') matchesPower = c.powerKw <= 7.4
    if (powerFilter === 'FAST') matchesPower = c.powerKw > 7.4 && c.powerKw <= 22
    if (powerFilter === 'DC') matchesPower = c.powerKw > 22

    return matchesSearch && matchesStatus && matchesConnector && matchesPower
  })

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
      {/* Page Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', margin: '0 0 4px 0' }}>
            Charger Registry
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: 0 }}>
            Monitor and moderate all {chargers.length} community charging stations across the network.
          </p>
        </div>
      </div>

      {/* Filters Bar */}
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
        <div style={{ position: 'relative', flex: '1 1 240px', minWidth: '220px' }}>
          <Search
            size={16}
            color="#6F665D"
            style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            type="text"
            placeholder="Search by charger, host, address, or ID..."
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

        {/* Status Filter */}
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
          <option value="ACTIVE">Active</option>
          <option value="BUSY">Busy</option>
          <option value="OFFLINE">Offline</option>
          <option value="BLOCKED">Blocked</option>
        </select>

        {/* Connector Filter */}
        <select
          value={connectorFilter}
          onChange={(e) => setConnectorFilter(e.target.value)}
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
          <option value="ALL">All Connectors</option>
          <option value="Type 2">Type 2</option>
          <option value="CCS2">CCS2</option>
          <option value="Bharat AC001">Bharat AC001</option>
        </select>

        {/* Power Filter */}
        <select
          value={powerFilter}
          onChange={(e) => setPowerFilter(e.target.value)}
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
          <option value="ALL">All Power Outputs</option>
          <option value="SLOW">Slow (≤ 7.4 kW)</option>
          <option value="FAST">Fast (11 – 22 kW)</option>
          <option value="DC">DC Rapid (&gt; 22 kW)</option>
        </select>
      </div>

      {/* Chargers Table */}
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
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Station & ID</th>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Host</th>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Location</th>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Specs</th>
              <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Tariff</th>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Reports</th>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Status</th>
              <th style={{ padding: '12px 16px', width: '40px' }}></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ padding: '36px', textAlign: 'center', color: '#6F665D' }}>
                  No charging stations match the selected filters.
                </td>
              </tr>
            ) : (
              filtered.map((c) => {
                const hasComplaints = (c.complaintsCount || 0) > 0
                return (
                  <tr
                    key={c.id}
                    onClick={() => router.push(`/admin/chargers/${c.id}`)}
                    style={{
                      borderBottom: '1px solid #E4DED5',
                      cursor: 'pointer',
                      transition: 'background 0.15s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#FAF8F5')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
                  >
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 600, color: '#1E1915' }}>{c.name}</div>
                      <div style={{ fontSize: '11px', color: '#6F665D' }}>{c.id}</div>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 500, color: '#3A271C' }}>{c.hostName}</div>
                      <div style={{ fontSize: '11px', color: '#6F665D' }}>{c.hostPhone}</div>
                    </td>
                    <td style={{ padding: '12px 16px', color: '#6F665D', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {c.address}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 500 }}>{c.powerKw} kW</div>
                      <div style={{ fontSize: '11px', color: '#6F665D' }}>{c.connector}</div>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                      ₹{c.pricePerUnit} / kWh
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      {hasComplaints ? (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '11px',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: '4px',
                            background: c.complaintsCount >= 3 ? '#FDE8E8' : '#FFF4E5',
                            color: c.complaintsCount >= 3 ? '#9B2C1F' : '#9A5B00',
                          }}
                        >
                          <AlertTriangle size={12} /> {c.complaintsCount} {c.complaintsCount === 1 ? 'report' : 'reports'}
                        </span>
                      ) : (
                        <span style={{ fontSize: '12px', color: '#6F665D' }}>0 reports</span>
                      )}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '4px',
                          background:
                            c.status === 'Active'
                              ? '#EBF5EE'
                              : c.status === 'Busy'
                              ? '#EAF0F6'
                              : c.status === 'Blocked'
                              ? '#FDE8E8'
                              : '#F0EFEA',
                          color:
                            c.status === 'Active'
                              ? '#2E7D4F'
                              : c.status === 'Busy'
                              ? '#1A56DB'
                              : c.status === 'Blocked'
                              ? '#9B2C1F'
                              : '#6F665D',
                        }}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: '#6F665D' }}>
                      <ChevronRight size={16} />
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

