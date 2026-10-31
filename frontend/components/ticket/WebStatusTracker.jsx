'use client'

import { CheckCircle2, Clock, Zap, Receipt } from 'lucide-react'

export default function WebStatusTracker({ activeStep = 2 }) {
  const steps = [
    {
      id: 1,
      title: 'Booking Confirmed',
      time: 'Today, 6:40 AM',
      description: 'Slot guaranteed at Anna Nagar Bay #2',
      icon: CheckCircle2,
      status: 'completed',
    },
    {
      id: 2,
      title: 'Waiting for Check-In',
      time: 'Scheduled for 8:00 AM',
      description: 'Check in via PIN 482917 or NFC tap',
      icon: Clock,
      status: 'current',
    },
    {
      id: 3,
      title: 'Charging Session',
      time: 'Est. 55 min duration',
      description: 'Real-time telemetry will stream here',
      icon: Zap,
      status: 'upcoming',
    },
    {
      id: 4,
      title: 'Payment & Receipt',
      time: 'Estimated ₹210.00',
      description: 'Auto-settled via ChargeBuddy Fastag',
      icon: Receipt,
      status: 'upcoming',
    },
  ]

  return (
    <div className="web-status-tracker">
      <div className="web-status-header">
        <div>
          <h3>Live Booking Progress</h3>
          <p>Real-time updates synced with the host charger controller</p>
        </div>
        <span className="live-pulse-badge">
          <span className="pulse-dot" />
          Live sync active
        </span>
      </div>

      <div className="web-status-steps">
        {steps.map((step, idx) => {
          const Icon = step.icon
          const isDone = step.status === 'completed'
          const isCurrent = step.status === 'current'

          return (
            <div
              key={step.id}
              className={`web-step-item ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}
            >
              <div className="step-indicator">
                <div className="step-circle">
                  <Icon size={16} />
                </div>
                {idx < steps.length - 1 && <div className="step-line" />}
              </div>
              <div className="step-content">
                <b>{step.title}</b>
                <span className="step-time">{step.time}</span>
                <p>{step.description}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

