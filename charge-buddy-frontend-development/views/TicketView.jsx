'use client'

import { useRouter } from 'next/navigation'
import { Bell, MoreHorizontal } from 'lucide-react'
import Brand from '@/components/common/Brand'
import BottomNav from '@/components/driver/BottomNav'
import TicketCard from '@/components/ticket/TicketCard'
import StatusTracker from '@/components/ticket/StatusTracker'

export default function TicketView() {
  const router = useRouter()

  return (
    <section className="mobile-layout booking-screen">
      <header className="mobile-header">
        <Brand />
        <div className="header-actions">
          <button
            className="top-icon"
            onClick={() => router.push('/help')}
            aria-label="Open notifications"
            style={{ border: 0, background: 'none', color: '#fff', cursor: 'pointer' }}
          >
            <Bell size={18} />
          </button>
          <button
            className="top-icon"
            onClick={() => router.push('/booking/reschedule')}
            aria-label="More options"
            style={{ border: 0, background: 'none', color: '#fff', cursor: 'pointer' }}
          >
            <MoreHorizontal size={19} />
          </button>
        </div>
      </header>

      <div className="ticket-content">
        <div className="screen-title">
          <div>
            <p className="eyebrow">BOOKING TICKET</p>
            <h1>Anna Nagar Home Charger</h1>
          </div>
          <span className="confirmed">CONFIRMED</span>
        </div>

        <TicketCard />

        <StatusTracker />

        <button
          className="primary-button"
          onClick={() => router.push('/driver/navigation')}
        >
          Navigate to charger
        </button>

        <div className="secondary-actions">
          <button onClick={() => router.push('/booking/reschedule')}>
            Reschedule · 1 of 2 left
          </button>
          <button className="cancel" onClick={() => router.push('/driver')}>
            Cancel
          </button>
        </div>
      </div>

      <BottomNav active="Bookings" />
    </section>
  )
}

