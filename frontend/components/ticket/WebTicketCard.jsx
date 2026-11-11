'use client'

import { useState } from 'react'
import { Copy, CheckCircle2, Zap, Car, ShieldCheck, MapPin, Clock } from 'lucide-react'

export default function WebTicketCard({
  title = 'Anna Nagar Home Charger',
  address = '12, 4th Cross Street, Anna Nagar West, Chennai - 600040',
  code = '482917',
  vehicle = 'Tata Nexon EV (TN-09 EV-2041)',
  connector = 'Type 2 AC · 7.4 kW Dedicated',
  time = 'Today · 10:00 AM – 12:00 PM',
  estimate = '₹210.00 (Est. ~15 kWh @ ₹14/kWh)',
  host = 'Ravi Kumar (Superhost ★ 4.8)',
  status = 'CONFIRMED',
  hint = '',
}) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator?.clipboard?.writeText?.(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="web-ticket-card">
      {/* Top Banner */}
      <div className="web-ticket-header">
        <div>
          <div className="web-ticket-brand">
            <span className="brand-dot"><Zap size={14} /></span>
            <span>COMMUNITY EV CHARGING PASS</span>
          </div>
          <h2>{title}</h2>
          <p className="web-ticket-address">
            <MapPin size={13} />
            <span>{address}</span>
          </p>
        </div>
        <div className="web-ticket-badge" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            <span
              style={{
                padding: '3px 8px',
                borderRadius: '4px',
                fontSize: '11px',
                fontWeight: 700,
                background: status === 'IN_PROGRESS' ? '#FEF7E6' : status === 'CONFIRMED' ? '#EBF5EE' : status === 'CANCELLED' ? '#FDF2F2' : '#F5EBE6',
                color: status === 'IN_PROGRESS' ? '#8B5000' : status === 'CONFIRMED' ? '#2E7D4F' : status === 'CANCELLED' ? '#B42323' : '#351c15',
                border: `1px solid ${status === 'IN_PROGRESS' ? '#FFE082' : status === 'CONFIRMED' ? '#C2E2CC' : status === 'CANCELLED' ? '#F4BDBA' : '#E8D5CE'}`,
              }}
            >
              {status === 'IN_PROGRESS' ? '⚡ Active Session' : status === 'CONFIRMED' ? '✓ Reserved' : status}
            </span>
            <span className="verified-pill">
              <ShieldCheck size={13} />
              Verified Host
            </span>
          </div>
          <small>{host}</small>
        </div>
      </div>

      {/* Ticket Body */}
      <div className="web-ticket-body">
        {/* QR & Check-in PIN */}
        <div className="web-ticket-checkin">
          <div className="web-qr-box" title="Scan at charger bay">
            <div className="web-fake-qr">
              <span>██ ▄▄▄▄▄ ██</span>
              <span>██ █   █ ██</span>
              <span>██ ▀▀▀▀▀ ██</span>
              <span>▄▄▄ ▄▄▄ ▄▄▄</span>
              <span>██ ▄▄▄▄▄ ██</span>
            </div>
            <span className="qr-caption">Scan at Bay #2</span>
          </div>

          <div className="web-pin-box">
            <small>6-DIGIT CHECK-IN PIN</small>
            <div className="pin-number-row">
              <strong>{code}</strong>
              <button
                className={`copy-pin-btn ${copied ? 'copied' : ''}`}
                onClick={handleCopy}
                type="button"
                title="Copy Check-In PIN"
              >
                {copied ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <p>Show code to host or punch into keypad on wall unit.</p>
          </div>
        </div>

        {/* Perforated Divider */}
        <div className="web-ticket-divider">
          <div className="notch-top" />
          <div className="dashed-line" />
          <div className="notch-bottom" />
        </div>

        {/* Fast Facts Grid */}
        <div className="web-ticket-specs">
          <div className="spec-item">
            <div className="spec-label">
              <Clock size={13} />
              <span>Arrival Window</span>
            </div>
            <b>{time}</b>
            <span className="spec-hint">Starts in 1h 20 min</span>
          </div>

          <div className="spec-item">
            <div className="spec-label">
              <Car size={13} />
              <span>Assigned Vehicle</span>
            </div>
            <b>{vehicle}</b>
            <span className="spec-hint">Battery currently at 28%</span>
          </div>

          <div className="spec-item">
            <div className="spec-label">
              <Zap size={13} />
              <span>Connector & Speed</span>
            </div>
            <b>{connector}</b>
            <span className="spec-hint">Lockable cable supplied</span>
          </div>

          <div className="spec-item">
            <div className="spec-label">
              <Zap size={13} />
              <span>Rate & Estimated Cost</span>
            </div>
            <b className="price-highlight">{estimate}</b>
            <span className="spec-hint">Auto-deducted via EV Wallet</span>
          </div>
        </div>
      </div>

      {/* Ticket Footer / NFC Bar */}
      <div className="web-ticket-footer">
        <div className="nfc-notice">
          <span className="nfc-pill">NFC / RFID READY</span>
          <span>Tap your phone or RFID keyfob against the ChargeBuddy unit reader.</span>
        </div>
        <div className="pass-serial">Pass Ref: CB-2026-CHN-482917</div>
      </div>
    </div>
  )
}

