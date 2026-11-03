'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
  Users,
  Search,
  Download,
  Filter,
  ShieldCheck,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react'
import { mockAdminUsers, USE_MOCKS } from '@/src/mocks/admin'

export default function AdminUsersPage() {
  const router = useRouter()

  const [roleFilter, setRoleFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')

  // Filter users
  const filteredUsers = useMemo(() => {
    return mockAdminUsers.filter((u) => {
      if (roleFilter !== 'ALL' && u.role.toLowerCase() !== roleFilter.toLowerCase()) return false
      if (statusFilter !== 'ALL' && u.status !== statusFilter) return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchName = u.name.toLowerCase().includes(q)
        const matchEmail = u.email.toLowerCase().includes(q)
        const matchPhone = u.phone.toLowerCase().includes(q)
        if (!matchName && !matchEmail && !matchPhone) return false
      }
      return true
    })
  }, [roleFilter, statusFilter, searchQuery])

  // Export CSV
  const handleExportCsv = () => {
    const headers = ['User ID', 'Name', 'Role', 'Email', 'Joined', 'Bookings', 'Rating', 'Status']
    const rows = filteredUsers.map((u) => [
      u.id,
      `"${u.name}"`,
      u.role,
      u.email,
      u.joined,
      u.bookingsCount,
      u.rating,
      u.status,
    ])

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `ChargeBuddy_Admin_Users_${Date.now()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
            Platform Users Directory
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
            {filteredUsers.length} enrolled EV drivers, residential hosts, and logistics fleet accounts.
          </p>
        </div>

        <button
          onClick={handleExportCsv}
          style={{
            height: '38px',
            padding: '0 14px',
            background: '#ffffff',
            border: '1px solid #E4DED5',
            borderRadius: '6px',
            color: '#1E1915',
            fontSize: '13px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            cursor: 'pointer',
          }}
        >
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div style={{ background: '#ffffff', padding: '12px 16px', borderRadius: '8px', border: '1px solid #E4DED5', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
          <Search size={15} style={{ position: 'absolute', left: '10px', top: '10px', color: '#6F665D' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search user name, email, phone…"
            style={{ width: '100%', height: '34px', paddingLeft: '32px', paddingRight: '12px', background: '#F6F3EE', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '12px', outline: 'none' }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '12px', color: '#6F665D' }}>Role:</span>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            style={{ height: '34px', padding: '0 10px', background: '#F6F3EE', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '12px' }}
          >
            <option value="ALL">All Roles</option>
            <option value="Driver">Driver</option>
            <option value="Host">Host</option>
            <option value="Fleet manager">Fleet Manager</option>
            <option value="Admin">Admin</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '12px', color: '#6F665D' }}>Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ height: '34px', padding: '0 10px', background: '#F6F3EE', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '12px' }}
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Suspended">Suspended</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#FBF9F6', borderBottom: '1px solid #E4DED5', color: '#6F665D', fontSize: '12px', fontWeight: 600 }}>
              <th style={{ padding: '12px 16px' }}>User Name</th>
              <th style={{ padding: '12px 16px' }}>Role</th>
              <th style={{ padding: '12px 16px' }}>Email</th>
              <th style={{ padding: '12px 16px' }}>Phone (Masked)</th>
              <th style={{ padding: '12px 16px' }}>Joined Date</th>
              <th style={{ padding: '12px 16px' }}>Bookings</th>
              <th style={{ padding: '12px 16px' }}>Rating</th>
              <th style={{ padding: '12px 16px' }}>Status</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((u) => (
              <tr
                key={u.id}
                onClick={() => router.push(`/admin/users/${u.id}`)}
                style={{ borderBottom: '1px solid #E4DED5', cursor: 'pointer', transition: 'background 0.15s ease' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#F6F3EE')}
                onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
              >
                <td style={{ padding: '14px 16px' }}>
                  <div style={{ fontWeight: 600, color: '#1E1915' }}>{u.name}</div>
                  {u.cancellationRate > 15 && (
                    <span style={{ fontSize: '10px', color: '#9B2C1F', fontWeight: 700 }}>
                      ⚠️ High cancellation ({u.cancellationRate}%)
                    </span>
                  )}
                </td>
                <td style={{ padding: '14px 16px' }}>
                  <span style={{ background: '#F6F3EE', padding: '2px 6px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
                    {u.role}
                  </span>
                </td>
                <td style={{ padding: '14px 16px', color: '#6F665D' }}>{u.email}</td>
                <td style={{ padding: '14px 16px', fontFamily: 'monospace', fontSize: '12px' }}>{u.phone}</td>
                <td style={{ padding: '14px 16px', color: '#6F665D' }}>{u.joined}</td>
                <td style={{ padding: '14px 16px', fontVariantNumeric: 'tabular-nums' }}>{u.bookingsCount}</td>
                <td style={{ padding: '14px 16px', fontWeight: 600, color: '#9A5B00' }}>★ {u.rating}</td>
                <td style={{ padding: '14px 16px' }}>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: u.status === 'Active' ? '#eaf5ee' : '#fbeae8',
                      color: u.status === 'Active' ? '#2E7D4F' : '#9B2C1F',
                    }}
                  >
                    {u.status}
                  </span>
                </td>
                <td style={{ padding: '14px 16px', textAlign: 'right', color: '#3A271C', fontWeight: 600, fontSize: '12px' }}>
                  View →
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

