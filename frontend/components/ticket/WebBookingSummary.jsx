'use client'

import { useRouter } from 'next/navigation'
import { Navigation, Phone, Calendar, XCircle, MapPin, Shield, Zap, ExternalLink } from 'lucide-react'

export default function WebBookingSummary() {
  const router = useRouter()

  return (
    <aside className="web-booking-sidebar">
      {/* Primary Action Card */}
      <div className="web-summary-card cta-card">
        <div className="cta-head">
          <div className="pulse-icon">
            <Navigation size={20} />
          </div>
          <div>
            <h4>Turn-by-Turn Navigation</h4>
            <p>12 min drive · 4.2 km via 2nd Ave</p>
          </div>
        </div>
        <button
          className="web-primary-cta"
          onClick={() => router.push('/driver/navigation')}
          type="button"
        >
          <Navigation size={16} />
          <span>Start Navigation</span>
        </button>
        <button
          className="web-secondary-cta"
          onClick={() => router.push('/booking/reschedule')}
          type="button"
        >
          <Calendar size={15} />
          <span>Reschedule Slot (1 of 2 left)</span>
        </button>
      </div>

      {/* Mini Location Map Preview */}
      <div className="web-summary-card map-preview-card">
        <div className="card-heading">
          <h5>Charger Location</h5>
          <span className="dist-tag">0.8 km from hub</span>
        </div>
        <div className="mini-map-box">
          <div className="mini-map-grid" />
          <div className="mini-pin">
            <Zap size={14} />
            <span>₹14/kWh</span>
          </div>
          <div className="mini-user-dot" />
          <div className="mini-route-line" />
          <div className="mini-map-label">
            <b>Anna Nagar Central</b>
            <span>12, 4th Cross Street, Chennai</span>
          </div>
        </div>
        <div className="mini-map-actions">
          <button
            onClick={() => router.push('/driver')}
            type="button"
            className="map-link-btn"
          >
            <MapPin size={13} />
            <span>View on Main Map</span>
          </button>
          <a
            href="https://www.google.com/maps/search/?api=1&query=13.0850,80.2101"
            target="_blank"
            rel="noopener noreferrer"
            className="map-link-btn external"
          >
            <ExternalLink size={13} />
            <span>Google Maps</span>
          </a>
        </div>
      </div>

      {/* Cost & Energy Breakdown */}
      <div className="web-summary-card fare-card">
        <div className="card-heading">
          <h5>Energy & Fare Breakdown</h5>
          <span className="wallet-tag">Fastag Auto-Pay</span>
        </div>
        <div className="fare-breakdown">
          <div className="fare-row">
            <span>Estimated Energy (28% → 80%)</span>
            <b>15.0 kWh</b>
          </div>
          <div className="fare-row">
            <span>Base Unit Rate (@ ₹14.00/kWh)</span>
            <span>₹210.00</span>
          </div>
          <div className="fare-row">
            <span>Platform Service Fee</span>
            <span className="free-tag">₹0.00 (Free)</span>
          </div>
          <div className="fare-row">
            <span>Applicable GST (18%)</span>
            <span>Included</span>
          </div>
          <div className="fare-total">
            <span>Estimated Total</span>
            <strong>₹210.00</strong>
          </div>
        </div>
        <p className="fare-note">
          Final amount will be calculated from exact kilowatt-hours consumed.
        </p>
      </div>

      {/* Host Support & Access Card */}
      <div className="web-summary-card host-card">
        <div className="card-heading">
          <h5>Host Contact & Access</h5>
          <span className="host-status">Online</span>
        </div>
        <div className="host-profile">
          <div className="host-avatar">RK</div>
          <div>
            <b>Ravi Kumar</b>
            <span>Response time: &lt; 5 mins</span>
          </div>
        </div>
        <div className="host-access-notes">
          <p>
            <strong>Bay Access:</strong> Drive into the driveway on 4th Cross St. Bay #2 is immediately on the left.
          </p>
          <p>
            <strong>Amenities:</strong> CCTV 24/7, Covered Bay, Wi-Fi: <code>ChargeGuest_5G</code>
          </p>
        </div>
        <div className="host-actions">
          <button
            type="button"
            className="host-btn"
            onClick={() => window.open('tel:+919840123456')}
          >
            <Phone size={14} />
            <span>Call Host</span>
          </button>
          <button
            type="button"
            className="cancel-btn"
            onClick={() => router.push('/driver')}
          >
            <XCircle size={14} />
            <span>Cancel Reservation</span>
          </button>
        </div>
      </div>
    </aside>
  )
}

