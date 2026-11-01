'use client'

import { useRouter } from 'next/navigation'
import {
  Zap,
  MapPin,
  Clock,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  Navigation,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  CreditCard,
  BatteryCharging,
  Leaf,
  Calendar,
  Star,
  Info,
  Wifi,
  Video,
  Lock,
  Coffee,
  Check,
  ChevronRight,
} from 'lucide-react'
import { driverSections } from '@/data/mockDriverSections'

export const DRIVER_FLOW_STEPS = [
  { id: 'charger-details', path: '/driver/charger-details', label: '1. Details', step: 1 },
  { id: 'book', path: '/driver/book', label: '2. Book Slot', step: 2 },
  { id: 'ticket', path: '/booking', label: '3. Ticket Pass', step: 3 },
  { id: 'live-session', path: '/driver/live-session', label: '4. Live Session', step: 4 },
  { id: 'payment', path: '/driver/payment', label: '5. UPI Payment', step: 5 },
  { id: 'trip-planner', path: '/driver/trip-planner', label: '6. Trip Route', step: 6 },
  { id: 'impact', path: '/driver/impact', label: '7. Reviews & Impact', step: 7 },
]

// Icon mapper for common EV charging amenities
const getAmenityIcon = (name) => {
  const lower = name.toLowerCase()
  if (lower.includes('cctv')) return <Video size={15} className="amenity-type-icon" />
  if (lower.includes('wi-fi') || lower.includes('wifi')) return <Wifi size={15} className="amenity-type-icon" />
  if (lower.includes('restroom')) return <Coffee size={15} className="amenity-type-icon" />
  if (lower.includes('gate') || lower.includes('security')) return <Lock size={15} className="amenity-type-icon" />
  return <ShieldCheck size={15} className="amenity-type-icon" />
}

export default function DriverSectionView({ section }) {
  const router = useRouter()
  const data = driverSections[section] || driverSections['charger-details']

  const currentStepIndex = DRIVER_FLOW_STEPS.findIndex((s) => s.id === section)
  const currentStepNum = currentStepIndex >= 0 ? currentStepIndex + 1 : 1

  return (
    <div className="section-container">
      {/* ─── Top Sequential Flow Stepper ─── */}
      <div className="sequential-flow-bar">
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
            const isCurrent = s.id === section
            const isCompleted = currentStepIndex > idx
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

      {/* Hero Header */}
      <div className="section-hero">
        <div className="hero-eyebrow-row">
          <span className="hero-eyebrow driver">{data.eyebrow}</span>
          <span className="hero-role-tag">
            Step {currentStepNum} of {DRIVER_FLOW_STEPS.length}
          </span>
        </div>
        <h1>{data.title}</h1>
        <p className="hero-description">{data.description}</p>
      </div>

      {/* Dynamic Content based on section */}
      {section === 'charger-details' && (
        <div className="section-cards-grid">
          <div className="detail-card main-info">
            {/* Header info */}
            <div className="card-header-with-icon">
              <div className="icon-badge green">
                <MapPin size={22} />
              </div>
              <div className="header-info-text">
                <h2>{data.chargerName}</h2>
                <p className="sub-text">{data.address}</p>
              </div>
            </div>

            {/* Metrics pills */}
            <div className="stat-pills-row">
              {data.metrics.map(([val, label]) => (
                <div key={label} className="stat-pill highlight">
                  <strong>{val}</strong>
                  <span>{label}</span>
                </div>
              ))}
            </div>

            {/* Host Instructions Card */}
            <div className="host-instructions-card">
              <div className="instructions-header">
                <div className="instructions-icon-wrap">
                  <Info size={18} />
                </div>
                <div>
                  <h4>Host Access & Instructions</h4>
                  <span className="instructions-sub">Private Residential Node Guidelines</span>
                </div>
              </div>
              <p className="instructions-body">{data.hostNotes}</p>
            </div>

            {/* Available Amenities Component */}
            <div className="amenities-section">
              <h4>Available Amenities & Site Facilities</h4>
              <div className="amenities-grid">
                {data.amenities.map((item) => (
                  <div key={item} className="amenity-card">
                    <div className="amenity-icon-bubble">
                      {getAmenityIcon(item)}
                    </div>
                    <div className="amenity-info">
                      <span className="amenity-name">{item}</span>
                      <span className="amenity-verified">
                        <Check size={11} strokeWidth={3} />
                        Verified Active
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Step Navigation Actions */}
            <div className="card-actions-row">
              <button
                className="btn-primary-action"
                onClick={() => router.push('/driver/book')}
              >
                <span>Continue to Step 2: Book Slot</span>
                <ArrowRight size={15} />
              </button>
              <button
                className="btn-secondary-action"
                onClick={() => router.push('/driver')}
              >
                ← Back to Live Map
              </button>
            </div>
          </div>
        </div>
      )}

      {section === 'book' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <h3>Active Slot</h3>
            <div className="highlight-box">
              <div className="flex-between">
                <strong>{data.activeBooking.location}</strong>
                <span className="status-pill active">{data.activeBooking.status}</span>
              </div>
              <p className="text-muted">{data.activeBooking.slot}</p>
              <p className="text-muted">{data.activeBooking.rate}</p>
              <p className="text-gold font-bold">{data.activeBooking.vehicle}</p>
            </div>

            <h4 style={{ marginTop: '20px' }}>Select / Change Arrival Slot</h4>
            <div className="slots-list">
              {data.availableSlots.map((slot) => (
                <div
                  key={slot.time}
                  className={`slot-row ${slot.current ? 'current' : ''}`}
                >
                  <div className="slot-info">
                    <Calendar size={14} />
                    <span>{slot.time}</span>
                  </div>
                  <span className="slot-badge">{slot.status}</span>
                </div>
              ))}
            </div>

            <div className="card-actions-row">
              <button
                className="btn-primary-action"
                onClick={() => router.push('/booking')}
              >
                <span>Confirm & View Step 3: Ticket Pass</span>
                <ArrowRight size={15} />
              </button>
              <button
                className="btn-secondary-action"
                onClick={() => router.push('/driver/charger-details')}
              >
                ← Step 1: Charger Details
              </button>
            </div>
          </div>
        </div>
      )}

      {section === 'live-session' && (
        <div className="section-cards-grid">
          <div className="detail-card telemetry-card">
            <div className="charging-indicator">
              <div className="pulse-ring" />
              <BatteryCharging size={40} className="charging-icon-glow" />
              <span className="live-badge">CHARGING IN PROGRESS</span>
            </div>

            <div className="stat-pills-row">
              {data.metrics.map(([val, label]) => (
                <div key={label} className="stat-pill highlight">
                  <strong>{val}</strong>
                  <span>{label}</span>
                </div>
              ))}
            </div>

            <div className="session-meta">
              <p>Vehicle: <strong>{data.vehicle}</strong></p>
              <p>Charger: <strong>{data.charger}</strong></p>
              <p>Current Energy Cost: <strong className="text-gold">{data.costAccrued}</strong></p>
              <p className="text-green font-bold">{data.timeRemaining}</p>
            </div>

            <div className="card-actions-row" style={{ justifyContent: 'center' }}>
              <button
                className="btn-danger-action"
                onClick={() => router.push('/driver/payment')}
              >
                <span>Complete Session ➔ Step 5: Pay via UPI</span>
                <ArrowRight size={15} />
              </button>
              <button
                className="btn-secondary-action"
                onClick={() => router.push('/booking')}
              >
                ← Step 3: View Ticket
              </button>
            </div>
          </div>
        </div>
      )}

      {section === 'payment' && (
        <div className="section-cards-grid">
          <div className="detail-card payment-card">
            <div className="payment-head">
              <QrCode size={48} className="qr-preview-icon" />
              <div>
                <h3>Scan & Pay via UPI</h3>
                <p className="text-muted">Direct Host Settlement</p>
              </div>
            </div>

            <div className="upi-box">
              <span>UPI VPA:</span>
              <code>{data.upiId}</code>
            </div>

            <div className="breakdown-table">
              {data.breakdown.map((item) => (
                <div key={item.item} className={`breakdown-row ${item.bold ? 'total' : ''}`}>
                  <span>{item.item}</span>
                  <strong>{item.amount}</strong>
                </div>
              ))}
            </div>

            <div className="card-actions-row">
              <button
                className="btn-primary-action"
                onClick={() => {
                  alert('Payment of ₹225.00 successful via UPI. Receipt confirmed!')
                  router.push('/driver/trip-planner')
                }}
              >
                <CreditCard size={15} />
                <span>Simulate UPI Payment (₹225.00) ➔ Step 6: Trip Route</span>
              </button>
              <button
                className="btn-secondary-action"
                onClick={() => router.push('/driver/live-session')}
              >
                ← Step 4: Live Session
              </button>
            </div>
          </div>
        </div>
      )}

      {section === 'trip-planner' && (
        <div className="section-cards-grid">
          {data.corridors.map((c) => (
            <div key={c.name} className="detail-card corridor-card">
              <div className="corridor-head">
                <Navigation size={20} className="text-green" />
                <div>
                  <h3>{c.name}</h3>
                  <span className="text-muted">{c.distance} · {c.stops}</span>
                </div>
              </div>

              <div className="stops-timeline">
                {c.stopsList.map((stop, i) => (
                  <div key={stop} className="timeline-node">
                    <span className="step-num">{i + 1}</span>
                    <span>{stop}</span>
                  </div>
                ))}
              </div>

              <div className="corridor-footer">
                <span>Estimated Arrival SoC: <strong className="text-green">{c.estArrivalSoC}</strong></span>
                <button
                  className="btn-small-gold"
                  onClick={() => router.push('/driver/impact')}
                >
                  Proceed to Step 7: Reviews & Impact →
                </button>
              </div>
            </div>
          ))}

          <div className="card-actions-row">
            <button
              className="btn-primary-action"
              onClick={() => router.push('/driver/impact')}
            >
              <span>Continue to Step 7: Impact & Reviews</span>
              <ArrowRight size={15} />
            </button>
            <button
              className="btn-secondary-action"
              onClick={() => router.push('/driver/payment')}
            >
              ← Step 5: UPI Payment
            </button>
          </div>
        </div>
      )}

      {section === 'impact' && (
        <div className="section-cards-grid">
          <div className="detail-card impact-card">
            <div className="stat-pills-row">
              {data.metrics.map(([val, label]) => (
                <div key={label} className="stat-pill green">
                  <Leaf size={16} />
                  <strong>{val}</strong>
                  <span>{label}</span>
                </div>
              ))}
            </div>

            <div className="badges-section">
              <h4>Achieved Eco Badges</h4>
              <div className="tags-row">
                {data.badges.map((b) => (
                  <span key={b} className="tag-badge gold">
                    <Sparkles size={12} />
                    {b}
                  </span>
                ))}
              </div>
            </div>

            <div className="review-box">
              <h4>{data.hostReviewPrompt}</h4>
              <div className="stars-row">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} size={22} className="star-filled" />
                ))}
              </div>
              <textarea
                placeholder="Share your feedback about socket condition, ease of access, and host communication…"
                rows={3}
                className="review-textarea"
                defaultValue="Excellent charging speed and clean parking area. Plug-and-charge code worked without issues."
              />
              <button
                className="btn-primary-action"
                style={{ marginTop: '10px' }}
                onClick={() => {
                  alert('Thank you! Your verified review has been published.')
                  router.push('/driver')
                }}
              >
                Submit Review & Finish Journey ↺
              </button>
            </div>

            <div className="card-actions-row">
              <button
                className="btn-primary-action"
                onClick={() => router.push('/driver')}
              >
                <span>Return to Grid Map Search</span>
                <ArrowRight size={15} />
              </button>
              <button
                className="btn-secondary-action"
                onClick={() => router.push('/driver/trip-planner')}
              >
                ← Step 6: Trip Route
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
