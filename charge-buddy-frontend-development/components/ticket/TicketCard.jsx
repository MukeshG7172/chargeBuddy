'use client'

export default function TicketCard({
  title = 'Anna Nagar Home Charger',
  time = 'Today · 8:00 to 7:00 PM · Starts in 1h 20 min',
  code = '482917',
  vehicle = 'Tata Nexon EV',
  connector = 'Type 2 · 7.4 kW',
  estimate = '₹210',
}) {
  return (
    <div className="ticket-card">
      <div className="ticket-top">
        <b>{title}</b>
        <span>{time}</span>
      </div>
      <div className="ticket-code">
        <div className="fake-qr">
          ▥▥
          <br />
          ▥▥
          <br />
          ▥▥
        </div>
        <div>
          <small>Check-in code</small>
          <strong>{code}</strong>
          <p>Show this to the host</p>
        </div>
      </div>
      <div className="tear-line" />
      <div className="ticket-meta">
        <span>
          <small>Vehicle</small>
          {vehicle}
        </span>
        <span>
          <small>Connector</small>
          {connector}
        </span>
        <span>
          <small>Estimate</small>
          {estimate}
        </span>
      </div>
    </div>
  )
}

