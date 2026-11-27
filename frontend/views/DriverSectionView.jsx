'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, Check, ChevronRight } from 'lucide-react'
import ChargerDetailsView from '@/components/driver/ChargerDetailsView'
import LiveSessionDashboard from '@/components/driver/LiveSessionDashboard'
import DriverPaymentView from '@/components/driver/DriverPaymentView'
import TripPlannerView from '@/components/driver/TripPlannerView'

const SECTION_HEADINGS = {
  'charger-details': {
    title: 'Charger details',
    eyebrow: 'COMMUNITY CHARGER',
    description: 'Specifications, host instructions and operating schedule.',
  },
  'live-session': {
    title: 'Live session',
    eyebrow: 'REAL-TIME TELEMETRY',
    description: 'Charging session metrics, energy transfer rate and battery percentage.',
  },
  payment: {
    title: 'UPI payment',
    eyebrow: 'DIGITAL SETTLEMENT',
    description: 'Scan the UPI QR code or pay with any UPI app.',
  },
  'trip-planner': {
    title: 'Trip planner',
    eyebrow: 'ROUTE CHARGING',
    description: 'Plan multi-stop routes with charging stops and arrival battery estimates.',
  },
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
  const data = SECTION_HEADINGS[section] || SECTION_HEADINGS['charger-details']

  // Details and booking share the selected charger, so keep it when stepping between them.
  const chargerId = searchParams?.get('chargerId')
  const stepHref = (step) =>
    chargerId && (step.id === 'charger-details' || step.id === 'book')
      ? `${step.path}?chargerId=${encodeURIComponent(chargerId)}`
      : step.path

  const currentStepIndex = DRIVER_FLOW_STEPS.findIndex((s) => s.id === section)
  const currentStepNum = currentStepIndex >= 0 ? currentStepIndex + 1 : 1

  const queryBookingId = searchParams?.get('bookingId')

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

      {section === 'live-session' && (
        <LiveSessionDashboard bookingId={queryBookingId} />
      )}

      {section === 'payment' && (
        <DriverPaymentView />
      )}

      {section === 'trip-planner' && (
        <TripPlannerView />
      )}
    </div>
  )
}
