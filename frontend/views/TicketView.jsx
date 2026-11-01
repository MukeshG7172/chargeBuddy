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
  ArrowRight,
  ArrowLeft,
  Check,
  Zap,
} from 'lucide-react'
import WebTicketCard from '@/components/ticket/WebTicketCard'
import WebStatusTracker from '@/components/ticket/WebStatusTracker'
import WebBookingSummary from '@/components/ticket/WebBookingSummary'
import { DRIVER_FLOW_STEPS } from '@/views/DriverSectionView'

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
      {/* ─── Top Sequential Flow Stepper (Step 3: Ticket Pass) ─── */}
      <div className="sequential-flow-bar" style={{ marginBottom: '22px' }}>
        <button
          className="btn-back-to-map"
          onClick={() => router.push('/driver')}
          type="button"
        >
          <ArrowLeft size={14} />
          <span>Back to Live Map</span>
        </button>

        <div className="stepper-progress-track">
          {DRIVER_FLOW_STEPS.map((s, idx) => {
            const isCurrent = s.id === 'ticket'
            const isCompleted = idx < 2 // steps 1 & 2 completed
            return (
              <div
                key={s.id}
                className={`stepper-node ${isCurrent ? 'active' : isCompleted ? 'completed' : ''}`}
                onClick={() => router.push(s.path)}
                role="button"
                tabIndex={0}
              >
                <div className="node-circle">
                  {isCompleted ? <Check size={12} strokeWidth={3} /> : s.step}
                </div>
                <span className="node-label">{s.label}</span>
                {idx < DRIVER_FLOW_STEPS.length - 1 && (
                  <ChevronRight size={13} className="node-arrow" />
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Main Web Page Header */}
      <div className="booking-web-header">
        <div className="header-titles">
          <div className="eyebrow-row">
            <span className="eyebrow-tag">CONFIRMED RESERVATION · STEP 3 OF 7</span>
            <span className="slot-id">PASS #CB-482917</span>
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
            onClick={() => router.push('/driver/live-session')}
            type="button"
            title="Proceed to Step 4"
          >
            <Zap size={15} />
            <span>Start Live Session →</span>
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

          {/* Next Step Action Box */}
          <div className="ticket-next-step-box">
            <div className="next-step-info">
              <h4>Arrived at Anna Nagar Charger?</h4>
              <p>Host verified your 6-digit code. Connect cable and start real-time telemetry.</p>
            </div>
            <div className="next-step-actions">
              <button
                className="btn-primary-action"
                onClick={() => router.push('/driver/live-session')}
              >
                <span>Proceed to Step 4: Live Session</span>
                <ArrowRight size={15} />
              </button>
              <button
                className="btn-secondary-action"
                onClick={() => router.push('/driver/book')}
              >
                ← Step 2: Reschedule
              </button>
            </div>
          </div>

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
