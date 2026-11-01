'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Activity,
  Layers,
  Users,
  AlertOctagon,
  ArrowRight,
  Zap,
  Flame,
} from 'lucide-react'
import { adminSections } from '@/data/mockAdmin'

export default function AdminView({ section = 'host-approvals' }) {
  const router = useRouter()
  const data = adminSections[section] || adminSections['host-approvals']
  const [approvedHosts, setApprovedHosts] = useState({})

  const handleApprove = (name) => {
    setApprovedHosts((prev) => ({ ...prev, [name]: 'Approved' }))
  }

  const handleReject = (name) => {
    setApprovedHosts((prev) => ({ ...prev, [name]: 'Rejected' }))
  }

  return (
    <div className="section-container">
      {/* Hero Header */}
      <div className="section-hero">
        <div className="hero-eyebrow-row">
          <span className="hero-eyebrow admin">{data.eyebrow}</span>
          <span className="hero-role-tag admin">Administrator Console</span>
        </div>
        <h1>{data.title}</h1>
        <p className="hero-description">{data.description}</p>
      </div>

      {/* Metrics Row */}
      <div className="stat-pills-row">
        {data.metrics.map(([val, label]) => (
          <div key={label} className="stat-pill admin">
            <strong>{val}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>

      {/* Sub-section Content */}
      {section === 'host-approvals' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <h3>Pending Host Applications</h3>
            <div className="data-table-vertical">
              {data.applications.map((app) => {
                const status = approvedHosts[app.host] || app.status
                return (
                  <div key={app.host} className="data-row-vertical admin-app-row">
                    <div>
                      <strong className="block-val">{app.host}</strong>
                      <span className="text-muted">{app.location} · {app.charger}</span>
                      <small className="time-label">TNEB Account: {app.ebNo}</small>
                    </div>

                    <div className="app-actions">
                      {status === 'Pending Review' || status === 'Documents Verified' ? (
                        <>
                          <button
                            className="btn-approve"
                            onClick={() => handleApprove(app.host)}
                          >
                            <CheckCircle2 size={13} />
                            <span>Approve</span>
                          </button>
                          <button
                            className="btn-reject"
                            onClick={() => handleReject(app.host)}
                          >
                            <XCircle size={13} />
                            <span>Reject</span>
                          </button>
                        </>
                      ) : (
                        <span className={`status-pill ${status === 'Approved' ? 'active' : 'warning'}`}>
                          {status}
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {section === 'disputes' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <h3>Driver vs Host Dispute Queue</h3>
            <div className="data-table-vertical">
              {data.cases.map((c) => (
                <div key={c.caseId} className="data-row-vertical">
                  <div>
                    <div className="flex-align gap-2">
                      <strong className="code-tag">{c.caseId}</strong>
                      <span>{c.driver} vs {c.host}</span>
                    </div>
                    <p className="text-muted" style={{ margin: '6px 0 2px' }}>{c.issue}</p>
                    <small className="text-gold font-bold">{c.amount}</small>
                  </div>
                  <span className={`status-pill ${c.status.includes('Resolved') ? 'active' : 'pending'}`}>
                    {c.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'platform-stats' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <h3>Key Macro Growth Metrics</h3>
            <div className="stats-2x2-grid">
              {data.statsGrid.map((st) => (
                <div key={st.label} className="metric-box">
                  <span className="label-dim">{st.label}</span>
                  <strong className="metric-large">{st.value}</strong>
                  <span className="change-tag">{st.change}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'grid-heatmap' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <div className="flex-between" style={{ marginBottom: '14px' }}>
              <h3>Chennai TNEB Substation Load Heatmap</h3>
              <span className="status-pill active">Real-Time Telemetry</span>
            </div>

            <div className="heatmap-list">
              {data.zones.map((z) => (
                <div key={z.substation} className="heatmap-zone-card">
                  <div className="zone-header">
                    <div className="flex-align gap-2">
                      <Flame size={16} className={z.status === 'Congested' ? 'text-red' : z.status === 'High Load' ? 'text-gold' : 'text-green'} />
                      <strong>{z.substation}</strong>
                    </div>
                    <span className={`status-pill ${z.status === 'Optimal' || z.status === 'Stable' ? 'active' : 'warning'}`}>
                      {z.status} ({z.load})
                    </span>
                  </div>
                  <p className="text-muted hint-text">{z.hint}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'users-chargers' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <h3>Registered Community Members & Sockets</h3>
            <div className="data-table-vertical">
              {data.directory.map((u) => (
                <div key={u.id} className="data-row-vertical">
                  <div>
                    <strong className="block-val">{u.name}</strong>
                    <span className="text-muted">{u.role}</span>
                    <small className="time-label">ID: {u.id}</small>
                  </div>
                  <span className="status-pill active">{u.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

