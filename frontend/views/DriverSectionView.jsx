'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import {
  Zap,
  Clock,
  QrCode,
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
  Check,
  ChevronRight,
} from 'lucide-react'
import { driverSections } from '@/data/mockDriverSections'
import DriverBookingFlow from '@/components/driver/DriverBookingFlow'
import ChargerDetailsView from '@/components/driver/ChargerDetailsView'
import LiveSessionDashboard from '@/components/driver/LiveSessionDashboard'
import DriverPaymentView from '@/components/driver/DriverPaymentView'
import TripPlannerView from '@/components/driver/TripPlannerView'

const CHARGER_DETAILS_HERO = {
  title: 'Charger details',
  eyebrow: 'COMMUNITY CHARGER',
  description: 'Specifications, host instructions and operating schedule.',
}

export const DRIVER_FLOW_STEPS = [
  { id: 'charger-details', path: '/driver/charger-details', label: '1. Details', step: 1 },
  { id: 'book', path: '/driver/book', label: '2. Book Slot', step: 2 },
  { id: 'ticket', path: '/booking', label: '3. Ticket Pass', step: 3 },
  { id: 'live-session', path: '/driver/live-session', label: '4. Live Session', step: 4 },
  { id: 'payment', path: '/driver/payment', label: '5. UPI Payment', step: 5 },
  { id: 'trip-planner', path: '/driver/trip-planner', label: '6. Trip Route', step: 6 },
  { id: 'impact', path: '/driver/impact', label: '7. Reviews & Impact', step: 7 },
]

export default function DriverSectionView({ section }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const data = driverSections[section] || CHARGER_DETAILS_HERO

  // Details and booking share the selected charger, so keep it when stepping between them.
  const chargerId = searchParams?.get('chargerId')
  const stepHref = (step) =>
    chargerId && (step.id === 'charger-details' || step.id === 'book')
      ? `${step.path}?chargerId=${encodeURIComponent(chargerId)}`
      : step.path

  const currentStepIndex = DRIVER_FLOW_STEPS.findIndex((s) => s.id === section)
  const currentStepNum = currentStepIndex >= 0 ? currentStepIndex + 1 : 1

  const queryAmount = searchParams?.get('amount')
  const queryKwh = searchParams?.get('kwh')
  const querySessionId = searchParams?.get('sessionId')
  const queryBookingId = searchParams?.get('bookingId')

  const finalAmountNumber = queryAmount ? Number(queryAmount) : 225.0
  const finalAmountString = `₹${finalAmountNumber.toFixed(2)}`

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
                onClick={() => router.push(stepHref(s))}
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
      {section === 'charger-details' && <ChargerDetailsView />}

      {section === 'book' && (
        <DriverBookingFlow />
      )}

      {section === 'live-session' && (
        <LiveSessionDashboard bookingId={queryBookingId} />
      )}

      {section === 'payment' && (
        <DriverPaymentView />
      )}

      {section === 'trip-planner' && (
        <TripPlannerView />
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
