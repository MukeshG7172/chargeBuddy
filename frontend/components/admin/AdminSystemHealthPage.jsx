'use client'

import { useState } from 'react'
import {
  Activity,
  Server,
  Database,
  Radio,
  RotateCw,
  Trash2,
  Play,
  AlertTriangle,
  CheckCircle2,
  Code,
  Clock,
  ShieldAlert,
} from 'lucide-react'
import {
  mockAdminSystemHealth,
  mockAdminAuditLog,
} from '@/src/mocks/admin'

export default function AdminSystemHealthPage({ onShowToast }) {
  const [healthData, setHealthData] = useState(mockAdminSystemHealth)
  const [selectedDlq, setSelectedDlq] = useState(null)
  const [showDiscardModal, setShowDiscardModal] = useState(false)
  const [discardReason, setDiscardReason] = useState('')

  // Retry DLQ Message
  const handleRetryDlq = (msg) => {
    const auditId = `AUD-${Math.floor(1000 + Math.random() * 9000)}`
    mockAdminAuditLog.unshift({
      id: auditId,
      timestamp: new Date().toISOString(),
      adminName: 'Admin (You)',
      action: 'DLQ_MESSAGE_RETRIED',
      targetEntity: `DLQ Message #${msg.id}`,
      reason: `Re-enqueued payload into ${msg.queue} queue`,
    })

    const updated = healthData.deadLetters.filter((m) => m.id !== msg.id)
    setHealthData({ ...healthData, deadLetters: updated })

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Message #${msg.id} re-enqueued to active broker`,
        auditId,
      })
    }
  }

  // Discard DLQ Message
  const handleConfirmDiscard = () => {
    if (discardReason.trim().length < 10 || !selectedDlq) return

    const auditId = `AUD-${Math.floor(1000 + Math.random() * 9000)}`
    mockAdminAuditLog.unshift({
      id: auditId,
      timestamp: new Date().toISOString(),
      adminName: 'Admin (You)',
      action: 'DLQ_MESSAGE_DISCARDED',
      targetEntity: `DLQ Message #${selectedDlq.id}`,
      reason: discardReason,
    })

    const updated = healthData.deadLetters.filter((m) => m.id !== selectedDlq.id)
    setHealthData({ ...healthData, deadLetters: updated })
    setShowDiscardModal(false)
    setDiscardReason('')
    setSelectedDlq(null)

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Dead-letter message #${selectedDlq.id} purged`,
        auditId,
      })
    }
  }

  // Trigger Cron Job
  const handleRunJob = (job) => {
    const auditId = `AUD-${Math.floor(1000 + Math.random() * 9000)}`
    mockAdminAuditLog.unshift({
      id: auditId,
      timestamp: new Date().toISOString(),
      adminName: 'Admin (You)',
      action: 'SCHEDULED_JOB_TRIGGERED',
      targetEntity: `Cron Job #${job.name}`,
      reason: 'Admin triggered ad-hoc job execution',
    })

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Cron job '${job.name}' initiated in background worker`,
        auditId,
      })
    }
  }

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
      {/* Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', margin: '0 0 4px 0' }}>
            System Infrastructure & Health
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: 0 }}>
            RabbitMQ message brokers, PostgreSQL replicas, Redis cache and dead-letter queue (DLQ) recovery.
          </p>
        </div>
      </div>

      {/* Cluster Status Pills */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        {[
          { name: 'API Gateway', status: 'Operational', latency: '24ms', icon: Server, color: '#2E7D4F' },
          { name: 'PostgreSQL Primary', status: 'Operational', latency: '4ms', icon: Database, color: '#2E7D4F' },
          { name: 'Redis Cache Cluster', status: 'Operational', latency: '1ms', icon: Radio, color: '#2E7D4F' },
          { name: 'RabbitMQ Message Broker', status: 'Degraded (DLQ > 0)', latency: '12ms', icon: Activity, color: '#9A5B00' },
        ].map((svc) => {
          const Icon = svc.icon
          return (
            <div key={svc.name} style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#1E1915' }}>{svc.name}</span>
                <Icon size={16} color={svc.color} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: svc.color }} />
                <span style={{ fontSize: '12px', fontWeight: 600, color: svc.color }}>{svc.status}</span>
              </div>
              <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '4px' }}>Latency: {svc.latency}</div>
            </div>
          )
        })}
      </div>

      {/* RabbitMQ Queues Status */}
      <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', overflow: 'hidden', marginBottom: '20px' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #E4DED5', background: '#F6F3EE' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, margin: 0, color: '#1E1915' }}>
            Active Message Queues
          </h3>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#ffffff', borderBottom: '1px solid #E4DED5', color: '#6F665D' }}>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Queue Name</th>
              <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Depth (Queued)</th>
              <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Throughput</th>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Consumer Health</th>
            </tr>
          </thead>
          <tbody>
            {(healthData.queues || []).map((q) => (
              <tr key={q.name} style={{ borderBottom: '1px solid #E4DED5' }}>
                <td style={{ padding: '12px 16px', fontWeight: 600, color: '#3A271C', fontFamily: 'monospace' }}>
                  {q.name}
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                  {q.messages} msgs
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                  {q.rate}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: q.status === 'Healthy' ? '#EBF5EE' : '#FFF4E5',
                      color: q.status === 'Healthy' ? '#2E7D4F' : '#9A5B00',
                    }}
                  >
                    {q.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Dead-Letter Queue (DLQ) Inspector */}
      <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', overflow: 'hidden', marginBottom: '20px' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #E4DED5', background: '#FDE8E8', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={18} color="#9B2C1F" />
            <h3 style={{ fontSize: '15px', fontWeight: 600, margin: 0, color: '#9B2C1F' }}>
              Dead-Letter Queue (DLQ) Failures ({healthData.deadLetters.length})
            </h3>
          </div>
          <span style={{ fontSize: '12px', color: '#6F665D' }}>
            Failed event payloads awaiting retry or administrative purge.
          </span>
        </div>

        {healthData.deadLetters.length === 0 ? (
          <div style={{ padding: '36px', textAlign: 'center', color: '#6F665D', fontSize: '13px' }}>
            No dead-letter messages. All pipeline consumers operating cleanly.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {healthData.deadLetters.map((msg) => (
              <div
                key={msg.id}
                style={{
                  padding: '16px 20px',
                  borderBottom: '1px solid #E4DED5',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '16px',
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 600, color: '#3A271C', fontFamily: 'monospace' }}>{msg.id}</span>
                    <span style={{ fontSize: '11px', background: '#F6F3EE', padding: '2px 6px', borderRadius: '4px' }}>
                      Queue: {msg.queue}
                    </span>
                    <span style={{ fontSize: '11px', color: '#9B2C1F', fontWeight: 600 }}>
                      Retries: {msg.retries}
                    </span>
                  </div>

                  <div style={{ fontSize: '13px', color: '#9B2C1F', fontWeight: 500, marginBottom: '6px' }}>
                    Error: {msg.error}
                  </div>

                  <pre
                    style={{
                      background: '#F6F3EE',
                      padding: '8px 10px',
                      borderRadius: '4px',
                      fontSize: '11px',
                      fontFamily: 'monospace',
                      color: '#1E1915',
                      margin: 0,
                      maxHeight: '60px',
                      overflow: 'auto',
                    }}
                  >
                    {typeof msg.payload === 'object' ? JSON.stringify(msg.payload, null, 2) : msg.payload}
                  </pre>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => handleRetryDlq(msg)}
                    style={{
                      height: '32px',
                      padding: '0 12px',
                      borderRadius: '4px',
                      border: '1px solid #E4DED5',
                      background: '#ffffff',
                      color: '#1E1915',
                      fontWeight: 600,
                      fontSize: '12px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <RotateCw size={12} /> Retry
                  </button>

                  <button
                    onClick={() => {
                      setSelectedDlq(msg)
                      setShowDiscardModal(true)
                    }}
                    style={{
                      height: '32px',
                      padding: '0 12px',
                      borderRadius: '4px',
                      border: 'none',
                      background: '#9B2C1F',
                      color: '#ffffff',
                      fontWeight: 600,
                      fontSize: '12px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Trash2 size={12} /> Discard
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Scheduled Background Jobs */}
      <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #E4DED5', background: '#F6F3EE' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, margin: 0, color: '#1E1915' }}>
            Scheduled Cron Jobs & Automation Workers
          </h3>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#ffffff', borderBottom: '1px solid #E4DED5', color: '#6F665D' }}>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Job Name</th>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Cron Schedule</th>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Last Execution</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Trigger</th>
            </tr>
          </thead>
          <tbody>
            {(healthData.scheduledJobs || []).map((job) => (
              <tr key={job.name} style={{ borderBottom: '1px solid #E4DED5' }}>
                <td style={{ padding: '12px 16px', fontWeight: 600, color: '#3A271C' }}>
                  {job.name}
                </td>
                <td style={{ padding: '12px 16px', fontFamily: 'monospace', color: '#6F665D' }}>
                  {job.schedule}
                </td>
                <td style={{ padding: '12px 16px', color: '#6F665D' }}>
                  {job.lastRun}
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                  <button
                    onClick={() => handleRunJob(job)}
                    style={{
                      height: '28px',
                      padding: '0 12px',
                      borderRadius: '4px',
                      border: '1px solid #E4DED5',
                      background: '#F6F3EE',
                      color: '#1E1915',
                      fontWeight: 600,
                      fontSize: '12px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Play size={12} /> Run Now
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Discard Confirmation Modal */}
      {showDiscardModal && selectedDlq && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              maxWidth: '480px',
              width: '100%',
              padding: '24px',
              border: '1px solid #E4DED5',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#9B2C1F', marginBottom: '14px' }}>
              <ShieldAlert size={22} />
              <h2 style={{ fontSize: '18px', fontWeight: 600, margin: 0 }}>Discard Dead-Letter Message</h2>
            </div>
            <p style={{ fontSize: '13px', color: '#6F665D', marginBottom: '16px' }}>
              Discarding message <strong>#{selectedDlq.id}</strong> will permanently remove it from the dead-letter queue without re-processing.
            </p>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                Reason for Discarding (Mandatory, min 10 chars)
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Corrupt payload from legacy mobile app version, duplicate handled..."
                value={discardReason}
                onChange={(e) => setDiscardReason(e.target.value)}
                style={{ width: '100%', borderRadius: '6px', border: '1px solid #E4DED5', padding: '8px 10px', fontSize: '13px' }}
              />
              {discardReason.trim().length < 10 && (
                <span style={{ fontSize: '11px', color: '#9B2C1F' }}>
                  Please enter at least 10 characters.
                </span>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setShowDiscardModal(false)}
                style={{
                  height: '36px',
                  padding: '0 16px',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  background: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDiscard}
                disabled={discardReason.trim().length < 10}
                style={{
                  height: '36px',
                  padding: '0 18px',
                  borderRadius: '6px',
                  border: 'none',
                  background: '#9B2C1F',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  opacity: discardReason.trim().length < 10 ? 0.5 : 1,
                }}
              >
                Confirm Purge
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
