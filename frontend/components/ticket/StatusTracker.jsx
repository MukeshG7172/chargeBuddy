'use client'

export default function StatusTracker({ status = 'Waiting for check-in' }) {
  return (
    <div className="status-card">
      <b>Status</b>
      <p className="done">
        <i />
        Booked
      </p>
      <p className="current">
        <i />
        Waiting for check-in
      </p>
      <p>
        <i />
        Charging
      </p>
      <p>
        <i />
        Paid and completed
      </p>
    </div>
  )
}

