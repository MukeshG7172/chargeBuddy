'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Repeat,
  Check,
  Clock,
  ArrowRight,
} from 'lucide-react'
import { mockFleetNotifications, USE_MOCKS } from '@/src/mocks/fleet'

export default function FleetNotificationsPage({ onShowToast }) {
  const router = useRouter()
  const [notifications, setNotifications] = useState(mockFleetNotifications)

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    if (onShowToast) {
      onShowToast({
        type: 'info',
        message: 'All fleet dispatch notifications marked as read.',
      })
    }
  }

  const handleNotificationClick = (notif) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
    )
    if (notif.targetUrl) {
      router.push(notif.targetUrl)
    }
  }

  return (
    <div style={{ maxWidth: '840px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
            Fleet Notifications
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
            Real-time event stream from automated charging schedulers and driver telematics.
          </p>
        </div>

        <button
          onClick={handleMarkAllRead}
          style={{
            height: '34px',
            padding: '0 12px',
            background: '#ffffff',
            border: '1px solid #E4DED5',
            borderRadius: '6px',
            color: '#1E1915',
            fontSize: '12px',
            fontWeight: 500,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            cursor: 'pointer',
          }}
        >
          <Check size={14} /> Mark all as read
        </button>
      </div>

      {/* Notifications list */}
      <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', overflow: 'hidden' }}>
        {notifications.map((notif) => (
          <div
            key={notif.id}
            onClick={() => handleNotificationClick(notif)}
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid #E4DED5',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: notif.read ? '#ffffff' : '#FBF9F6',
              transition: 'background 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#F6F3EE')}
            onMouseLeave={(e) => (e.currentTarget.style.background = notif.read ? '#ffffff' : '#FBF9F6')}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: notif.read ? 'transparent' : '#F0A500',
                  flexShrink: 0,
                }}
              />
              <div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: '#1E1915' }}>
                  {notif.title}
                </div>
                <div style={{ fontSize: '12px', color: '#6F665D', marginTop: '2px' }}>
                  {notif.description}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: '#6F665D' }}>
              <span>{notif.timestamp}</span>
              <ArrowRight size={13} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

