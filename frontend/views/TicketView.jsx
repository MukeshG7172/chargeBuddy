'use client'

import { useRouter } from 'next/navigation'
import {
  Calendar,
  Share2,
  Printer,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  Clock3,
  HelpCircle,
} from 'lucide-react'
import WebTicketCard from '@/components/ticket/WebTicketCard'
import WebStatusTracker from '@/components/ticket/WebStatusTracker'
import WebBookingSummary from '@/components/ticket/WebBookingSummary'

export default function TicketView() {
  const router = useRouter()

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print()
    }
  }

  const handleShare = async () => {
    if (navigator?.share) {
      try {
        await navigator.share({
          title: 'ChargeBuddy Booking Pass',
          text: 'Here is my EV charging pass for Anna Nagar Home Charger (PIN: 482917)',
          url: window.location.href,
        })
      } catch {
        // Ignored if cancelled
      }
    } else {
      navigator?.clipboard?.writeText?.(window.location.href)
      alert('Pass link copied to clipboard!')
    }
  }

  return (
    <div className="booking-web-container">
      {/* Breadcrumb Navigation */}
      <nav className="web-breadcrumbs" aria-label="Breadcrumb">
        <button onClick={() => router.push('/driver')} type="button">
          Home
        </button>
        <ChevronRight size={13} />
        <button onClick={() => router.push('/booking')} type="button">
          Reservations
        </button>
        <ChevronRight size={13} />
        <span aria-current="page">Pass #CB-482917</span>
      </nav>

      {/* Main Web Page Header */}
      <div className="booking-web-header">
        <div className="header-titles">
          <div className="eyebrow-row">
            <span className="eyebrow-tag">CONFIRMED RESERVATION</span>
            <span className="slot-id">ID: CB-2026-482917</span>
          </div>
          <h1>Booking Details & Charging Pass</h1>
          <p>
            Your private EV charging slot is reserved at <strong>Anna Nagar Home Charger</strong>.
            Show the PIN code upon arrival or use contactless NFC at Bay #2.
          </p>
        </div>

        {/* Desktop Header Actions */}
        <div className="header-actions-bar">
          <button
            className="web-action-btn"
            onClick={handleShare}
            type="button"
            title="Share charging pass"
          >
            <Share2 size={15} />
            <span>Share Pass</span>
          </button>
          <button
            className="web-action-btn"
            onClick={handlePrint}
            type="button"
            title="Print charging receipt"
          >
            <Printer size={15} />
            <span>Print Pass</span>
          </button>
          <button
            className="web-action-btn primary"
            onClick={() => router.push('/booking/reschedule')}
            type="button"
            title="Reschedule arrival time"
          >
            <Calendar size={15} />
            <span>Reschedule</span>
          </button>
        </div>
      </div>

      {/* 2-Column Responsive Web Grid */}
      <div className="booking-web-grid">
        {/* Main Column */}
        <div className="booking-main-col">
          {/* Boarding Pass / Ticket Card */}
          <WebTicketCard
            title="Anna Nagar Home Charger"
            address="12, 4th Cross Street, Anna Nagar West, Chennai - 600040"
            code="482917"
            vehicle="Tata Nexon EV (TN-09 EV-2041)"
            connector="Type 2 AC · 7.4 kW Dedicated"
            time="Today, Oct 31 · 8:00 AM – 7:00 PM"
            estimate="₹210.00 (Est. ~15 kWh @ ₹14/kWh)"
            host="Ravi Kumar (Superhost ★ 4.8)"
          />

          {/* Stepper Status Tracker */}
          <WebStatusTracker activeStep={2} />

          {/* Guidelines & Safety Card */}
          <div className="web-guidelines-card">
            <h4>
              <ShieldCheck size={18} />
              <span>Charging Station Community Guidelines</span>
            </h4>
            <div className="guidelines-grid">
              <div>
                <b>Arrival & Parking</b>
                <p>Park strictly inside Bay #2 marked with yellow EV stripes. Do not block the main driveway.</p>
              </div>
              <div>
                <b>Cable Safety</b>
                <p>Plug in firmly until you hear the mechanical lock click. The unit will verify handshake in 15 seconds.</p>
              </div>
              <div>
                <b>Overstay Courtesy</b>
                <p>A grace period of 15 minutes is included after 100% full charge before idle slot fees apply.</p>
              </div>
              <div>
                <b>Host Support</b>
                <p>Need assistance with the lock or gate? Call host Ravi Kumar directly or ping via ChargeBuddy help.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar Column */}
        <div className="booking-side-col">
          <WebBookingSummary />
        </div>
      </div>
    </div>
  )
}
