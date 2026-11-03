'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  CheckCircle2,
  BellOff,
  Zap,
  Clock,
  ArrowRight,
  Filter,
} from 'lucide-react'
import { mockFleetAlerts, USE_MOCKS } from '@/src/mocks/fleet'

export default function FleetAlertsPage({ onShowToast }) {
  const router = useRouter()

  const [alerts, setAlerts] = useState(mockFleetAlerts)
  const [activeTab, setActiveTab] = useState('Open') // 'Open' | 'Acknowledged' | 'Resolved'

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => a.status === activeTab)
  }, [alerts, activeTab])

  // Acknowledge alert
  const handleAcknowledge = (id) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: 'Acknowledged' } : a))
    )
    if (onShowToast) {
      onShowToast({
        type: 'info',
        message: `Alert #${id} moved to Acknowledged.`,
      })
    }
  }

  // Resolve alert
  const handleResolve = (id) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: 'Resolved' } : a))
    )
    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Alert #${id} marked as Resolved.`,
      })
    }
  }

  // Mute alert type
  const handleMute = (type) => {
    if (onShowToast) {
      onShowToast({
        type: 'info',
        message: `Toasts for alert category "${type}" muted for 24 hours.`,
      })
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
          Fleet Dispatch Alerts
        </h1>
        <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
          Automated telematics warnings: low state-of-charge, at-risk delivery corridors, and charging reservation events.
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid #E4DED5' }}>
        {['Open', 'Acknowledged', 'Resolved'].map((tab) => {
          const isCurrent = activeTab === tab
          const count = alerts.filter((a) => a.status === tab).length
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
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
              <span>{tab}</span>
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

      {/* Alerts List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {filteredAlerts.length === 0 ? (
          <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '50px 20px', textAlign: 'center' }}>
            <CheckCircle2 size={36} style={{ color: '#2E7D4F', margin: '0 auto 10px' }} />
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              No {activeTab.toLowerCase()} alerts
            </h3>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
              All delivery vehicles and routes are operating within safe charging bounds.
            </p>
          </div>
        ) : (
          filteredAlerts.map((alt) => (
            <div
              key={alt.id}
              style={{
                background: '#ffffff',
                borderRadius: '8px',
                border: alt.severity === 'CRITICAL' ? '1px solid #fad9a6' : '1px solid #E4DED5',
                padding: '18px 22px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '16px',
              }}
            >
              <div style={{ display: 'flex', gap: '14px', maxWidth: '75%' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    background: alt.severity === 'CRITICAL' ? '#fbeae8' : '#fdf4e7',
                    display: 'grid',
                    placeItems: 'center',
                    color: alt.severity === 'CRITICAL' ? '#9B2C1F' : '#9A5B00',
                    flexShrink: 0,
                  }}
                >
                  <AlertTriangle size={18} />
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '2px 6px',
                        borderRadius: '4px',
                        background: alt.severity === 'CRITICAL' ? '#fbeae8' : '#fdf4e7',
                        color: alt.severity === 'CRITICAL' ? '#9B2C1F' : '#9A5B00',
                      }}
                    >
                      {alt.type.toUpperCase()}
                    </span>
                    <span style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915' }}>
                      {alt.vehicleReg} ({alt.routeId})
                    </span>
                    <span style={{ fontSize: '12px', color: '#6F665D' }}>• {alt.time}</span>
                  </div>

                  <p style={{ fontSize: '13px', color: '#1E1915', margin: '6px 0 4px 0', lineHeight: 1.4 }}>
                    {alt.message}
                  </p>

                  <div style={{ fontSize: '12px', color: '#2E7D4F', fontWeight: 500 }}>
                    Suggested action: {alt.suggestedAction}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                {alt.routeId && (
                  <button
                    onClick={() => router.push(`/fleet/routes/${alt.routeId}/plan`)}
                    style={{
                      height: '34px',
                      padding: '0 14px',
                      background: '#F0A500',
                      border: 'none',
                      borderRadius: '6px',
                      color: '#1E1915',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Fix plan →
                  </button>
                )}

                {alt.status === 'Open' && (
                  <button
                    onClick={() => handleAcknowledge(alt.id)}
                    style={{
                      height: '34px',
                      padding: '0 12px',
                      background: '#ffffff',
                      border: '1px solid #E4DED5',
                      borderRadius: '6px',
                      color: '#1E1915',
                      fontSize: '12px',
                      cursor: 'pointer',
                    }}
                  >
                    Acknowledge
                  </button>
                )}

                {alt.status !== 'Resolved' && (
                  <button
                    onClick={() => handleResolve(alt.id)}
                    style={{
                      height: '34px',
                      padding: '0 12px',
                      background: '#ffffff',
                      border: '1px solid #E4DED5',
                      borderRadius: '6px',
                      color: '#2E7D4F',
                      fontSize: '12px',
                      cursor: 'pointer',
                    }}
                  >
                    Mark resolved
                  </button>
                )}

                <button
                  onClick={() => handleMute(alt.type)}
                  style={{
                    height: '34px',
                    padding: '0 10px',
                    background: '#ffffff',
                    border: '1px solid #E4DED5',
                    borderRadius: '6px',
                    color: '#6F665D',
                    fontSize: '12px',
                    cursor: 'pointer',
                  }}
                  title="Mute this alert category"
                >
                  <BellOff size={13} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

