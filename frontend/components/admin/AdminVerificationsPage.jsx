'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
  FileCheck,
  Search,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Filter,
} from 'lucide-react'
import { mockAdminVerifications, USE_MOCKS } from '@/src/mocks/admin'

export default function AdminVerificationsPage() {
  const router = useRouter()
  const [tab, setTab] = useState('Pending') // 'Pending' | 'Approved' | 'Rejected'
  const [searchQuery, setSearchQuery] = useState('')

  // Filter verifications
  const filteredList = useMemo(() => {
    return mockAdminVerifications.filter((v) => {
      if (tab !== 'ALL' && v.status !== tab) return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchName = v.hostName.toLowerCase().includes(q)
        const matchEmail = v.hostEmail.toLowerCase().includes(q)
        const matchPhone = v.hostPhone.toLowerCase().includes(q)
        if (!matchName && !matchEmail && !matchPhone) return false
      }
      return true
    })
  }, [tab, searchQuery])

  // Calculate waiting time
  const getWaitingTime = (submittedAt) => {
    const hours = Math.round((Date.now() - new Date(submittedAt).getTime()) / (1000 * 60 * 60))
    if (hours >= 48) {
      return { text: `${hours}h (Overdue)`, color: '#9B2C1F', bg: '#fbeae8' }
    }
    if (hours >= 24) {
      return { text: `${hours}h`, color: '#9A5B00', bg: '#fdf4e7' }
    }
    return { text: `${hours}h`, color: '#6F665D', bg: '#f3efea' }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
          Host KYC Verification Queue
        </h1>
        <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
          Evaluate residential and commercial host identity proofs and electricity consumer numbers.
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid #E4DED5' }}>
        {['Pending', 'Approved', 'Rejected'].map((t) => {
          const isCurrent = tab === t
          const count = mockAdminVerifications.filter((v) => v.status === t).length
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                padding: '10px 16px',
                background: 'transparent',
                border: 'none',
                borderBottom: isCurrent ? '2px solid #3A271C' : '2px solid transparent',
                color: isCurrent ? '#1E1915' : '#6F665D',
                fontSize: '13px',
                fontWeight: isCurrent ? 600 : 500,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '-1px',
              }}
            >
              <span>{t} Applications</span>
              <span
                style={{
                  background: isCurrent ? '#3A271C' : '#E4DED5',
                  color: isCurrent ? '#ffffff' : '#6F665D',
                  padding: '1px 6px',
                  borderRadius: '10px',
                  fontSize: '11px',
                  fontWeight: 600,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Search Input */}
      <div style={{ background: '#ffffff', padding: '12px 16px', borderRadius: '8px', border: '1px solid #E4DED5', display: 'flex', gap: '12px' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={15} style={{ position: 'absolute', left: '10px', top: '10px', color: '#6F665D' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search host by name, email, phone number…"
            style={{
              width: '100%',
              height: '34px',
              paddingLeft: '32px',
              paddingRight: '12px',
              background: '#F6F3EE',
              border: '1px solid #E4DED5',
              borderRadius: '6px',
              fontSize: '12px',
              outline: 'none',
            }}
          />
        </div>
      </div>

      {/* Verifications Table */}
      <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', overflow: 'hidden' }}>
        {filteredList.length === 0 ? (
          <div style={{ padding: '50px 20px', textAlign: 'center' }}>
            <FileCheck size={36} style={{ color: '#2E7D4F', margin: '0 auto 10px' }} />
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              Queue Clear
            </h3>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
              No {tab.toLowerCase()} verification records found.
            </p>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: '#FBF9F6', borderBottom: '1px solid #E4DED5', color: '#6F665D', fontSize: '12px', fontWeight: 600 }}>
                <th style={{ padding: '12px 16px' }}>Host Name & Contact</th>
                <th style={{ padding: '12px 16px' }}>Submitted Date</th>
                <th style={{ padding: '12px 16px' }}>Document Type</th>
                <th style={{ padding: '12px 16px' }}>Waiting Time</th>
                <th style={{ padding: '12px 16px' }}>Chargers Listed</th>
                <th style={{ padding: '12px 16px' }}>Risk / Duplicate Flag</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredList.map((v) => {
                const wait = getWaitingTime(v.submittedAt)
                return (
                  <tr
                    key={v.id}
                    onClick={() => router.push(`/admin/verifications/${v.id}`)}
                    style={{ borderBottom: '1px solid #E4DED5', cursor: 'pointer', transition: 'background 0.15s ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#F6F3EE')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
                  >
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 600, color: '#1E1915' }}>{v.hostName}</div>
                      <div style={{ fontSize: '11px', color: '#6F665D' }}>{v.hostEmail} • {v.hostPhone}</div>
                    </td>
                    <td style={{ padding: '14px 16px', color: '#1E1915' }}>
                      {new Date(v.submittedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{ fontWeight: 500 }}>{v.idType}</span>
                      <div style={{ fontSize: '11px', color: '#6F665D', fontFamily: 'monospace' }}>{v.maskedIdNumber}</div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '4px',
                          background: wait.bg,
                          color: wait.color,
                        }}
                      >
                        {wait.text}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px', fontVariantNumeric: 'tabular-nums' }}>
                      {v.chargersListedCount} charger{v.chargersListedCount > 1 ? 's' : ''}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      {v.possibleDuplicate ? (
                        <span style={{ color: '#9B2C1F', fontWeight: 600, fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <AlertTriangle size={13} /> Suspected Duplicate
                        </span>
                      ) : (
                        <span style={{ color: '#2E7D4F', fontSize: '11px' }}>Clean</span>
                      )}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          router.push(`/admin/verifications/${v.id}`)
                        }}
                        style={{
                          padding: '6px 12px',
                          background: '#3A271C',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '4px',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Review →
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

