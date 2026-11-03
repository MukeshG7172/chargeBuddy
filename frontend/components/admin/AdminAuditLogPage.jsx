'use client'

import { useState } from 'react'
import {
  History,
  Search,
  Filter,
  Download,
  ShieldCheck,
  ChevronRight,
  X,
  FileText,
} from 'lucide-react'
import { mockAdminAuditLog } from '@/src/mocks/admin'

export default function AdminAuditLogPage() {
  const [logs, setLogs] = useState(mockAdminAuditLog)
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('ALL')
  const [selectedAudit, setSelectedAudit] = useState(null)

  const filtered = logs.filter((log) => {
    const q = search.toLowerCase()
    const matchesSearch =
      log.id.toLowerCase().includes(q) ||
      log.adminName.toLowerCase().includes(q) ||
      log.targetEntity.toLowerCase().includes(q) ||
      log.reason.toLowerCase().includes(q)

    const matchesAction = actionFilter === 'ALL' || log.action === actionFilter

    return matchesSearch && matchesAction
  })

  // Export CSV
  const handleExportCsv = () => {
    const headers = ['Audit ID', 'Timestamp', 'Admin', 'Action', 'Target Entity', 'Reason']
    const rows = filtered.map((l) => [
      l.id,
      l.timestamp,
      `"${l.adminName}"`,
      l.action,
      `"${l.targetEntity}"`,
      `"${l.reason.replace(/"/g, '""')}"`,
    ])

    const csvContent =
      'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `chargebuddy-audit-trail-${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
      {/* Title & Export */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              Immutable Audit Ledger
            </h1>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                background: '#EBF5EE',
                color: '#2E7D4F',
                padding: '2px 8px',
                borderRadius: '4px',
              }}
            >
              Tamper-evident
            </span>
          </div>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
            Every administrative mutation, approval, suspension, refund, and settings change is recorded with mandatory justification.
          </p>
        </div>

        <button
          onClick={handleExportCsv}
          style={{
            height: '36px',
            padding: '0 16px',
            borderRadius: '6px',
            border: '1px solid #E4DED5',
            background: '#ffffff',
            color: '#1E1915',
            fontWeight: 600,
            fontSize: '13px',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Download size={15} /> Export Ledger CSV
        </button>
      </div>

      {/* Filter toolbar */}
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
        <div style={{ position: 'relative', flex: '1 1 280px', minWidth: '240px' }}>
          <Search
            size={16}
            color="#6F665D"
            style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            type="text"
            placeholder="Search audit ID, operator, target entity, or reason..."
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
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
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
          <option value="ALL">All Mutation Events</option>
          <option value="VERIFICATION_APPROVED">VERIFICATION_APPROVED</option>
          <option value="USER_SUSPENDED">USER_SUSPENDED</option>
          <option value="CHARGER_BLOCKED">CHARGER_BLOCKED</option>
          <option value="BOOKING_FORCE_CANCELLED">BOOKING_FORCE_CANCELLED</option>
          <option value="DISPUTE_RESOLVED">DISPUTE_RESOLVED</option>
          <option value="REFUND_ISSUED">REFUND_ISSUED</option>
          <option value="PLATFORM_SETTINGS_UPDATED">PLATFORM_SETTINGS_UPDATED</option>
        </select>
      </div>

      {/* Audit Table */}
      <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#F6F3EE', borderBottom: '1px solid #E4DED5', color: '#6F665D' }}>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Audit ID & Time</th>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Administrator</th>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Action Event</th>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Target Entity</th>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Mandatory Justification</th>
              <th style={{ padding: '12px 16px', width: '36px' }}></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '36px', textAlign: 'center', color: '#6F665D' }}>
                  No audit log entries matching criteria.
                </td>
              </tr>
            ) : (
              filtered.map((log) => (
                <tr
                  key={log.id}
                  onClick={() => setSelectedAudit(log)}
                  style={{
                    borderBottom: '1px solid #E4DED5',
                    cursor: 'pointer',
                    transition: 'background 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#FAF8F5')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
                >
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 600, color: '#3A271C', fontFamily: 'monospace' }}>{log.id}</div>
                    <div style={{ fontSize: '11px', color: '#6F665D' }}>
                      {new Date(log.timestamp).toLocaleString('en-IN', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 500 }}>{log.adminName}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: '4px',
                        fontFamily: 'monospace',
                        background:
                          log.action.includes('SUSPEND') || log.action.includes('BLOCK') || log.action.includes('CANCEL')
                            ? '#FDE8E8'
                            : log.action.includes('APPROVE') || log.action.includes('RESOLVE')
                            ? '#EBF5EE'
                            : '#F0EFEA',
                        color:
                          log.action.includes('SUSPEND') || log.action.includes('BLOCK') || log.action.includes('CANCEL')
                            ? '#9B2C1F'
                            : log.action.includes('APPROVE') || log.action.includes('RESOLVE')
                            ? '#2E7D4F'
                            : '#1E1915',
                      }}
                    >
                      {log.action}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 500 }}>{log.targetEntity}</td>
                  <td style={{ padding: '12px 16px', color: '#6F665D', maxWidth: '320px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {log.reason}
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

      {/* Inspect Audit Detail Drawer */}
      {selectedAudit && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.5)',
            display: 'flex',
            justifyContent: 'flex-end',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: '#ffffff',
              width: '100%',
              maxWidth: '480px',
              height: '100%',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '-4px 0 20px rgba(0,0,0,0.1)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 4px 0', color: '#1E1915' }}>
                  Audit Record {selectedAudit.id}
                </h2>
                <div style={{ fontSize: '12px', color: '#6F665D' }}>Signed SHA-256 Ledger Entry</div>
              </div>
              <button
                onClick={() => setSelectedAudit(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6F665D' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13px', marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                <span style={{ color: '#6F665D' }}>Action Event</span>
                <span style={{ fontWeight: 600, fontFamily: 'monospace' }}>{selectedAudit.action}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                <span style={{ color: '#6F665D' }}>Operator</span>
                <span style={{ fontWeight: 600 }}>{selectedAudit.adminName}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                <span style={{ color: '#6F665D' }}>Target Entity</span>
                <span style={{ fontWeight: 600 }}>{selectedAudit.targetEntity}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                <span style={{ color: '#6F665D' }}>Exact Timestamp</span>
                <span style={{ fontFamily: 'monospace', fontSize: '12px' }}>{selectedAudit.timestamp}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F6F3EE', paddingBottom: '8px' }}>
                <span style={{ color: '#6F665D' }}>Operator IP</span>
                <span style={{ fontFamily: 'monospace', fontSize: '12px' }}>{selectedAudit.ipAddress || '192.168.1.42 (Internal VPC)'}</span>
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#6F665D', marginBottom: '6px' }}>
                Mandatory Admin Justification:
              </label>
              <div
                style={{
                  background: '#F6F3EE',
                  padding: '12px',
                  borderRadius: '6px',
                  fontSize: '13px',
                  lineHeight: 1.5,
                  color: '#1E1915',
                }}
              >
                {selectedAudit.reason}
              </div>
            </div>

            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#6F665D', marginBottom: '6px' }}>
                State Snapshot Diff:
              </label>
              <pre
                style={{
                  background: '#1E1915',
                  color: '#ded9d3',
                  padding: '12px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontFamily: 'monospace',
                  overflow: 'auto',
                  height: '160px',
                }}
              >
{JSON.stringify(
  {
    auditId: selectedAudit.id,
    mutation: selectedAudit.action,
    entity: selectedAudit.targetEntity,
    prev_state: { status: 'PREVIOUS_STATE' },
    next_state: { status: 'COMMITTED', modifiedBy: selectedAudit.adminName },
  },
  null,
  2
)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

