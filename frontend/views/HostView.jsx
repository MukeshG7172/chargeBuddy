'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ShieldCheck,
  Zap,
  Clock,
  KeyRound,
  TrendingUp,
  CreditCard,
  Star,
  CheckCircle2,
  AlertTriangle,
  PlusCircle,
  ArrowRight,
  Sliders,
  DollarSign,
} from 'lucide-react'
import { hostSections } from '@/data/mockHost'

export default function HostView({ section = 'kyc' }) {
  const router = useRouter()
  const data = hostSections[section] || hostSections.kyc
  const [inputPin, setInputPin] = useState('')
  const [pinValidationResult, setPinValidationResult] = useState(null)

  const handleVerifyCode = (e) => {
    e.preventDefault()
    if (inputPin === '482917') {
      setPinValidationResult({
        success: true,
        message: 'Code 482917 Validated! Driver Ravi Kumar (Tata Nexon EV) confirmed. Power relay unlocked for 1 hour.',
      })
    } else {
      setPinValidationResult({
        success: false,
        message: 'Invalid code. Please verify the 6-digit handshake OTP with the arriving driver.',
      })
    }
  }

  return (
    <div className="section-container">
      {/* Hero Header */}
      <div className="section-hero">
        <div className="hero-eyebrow-row">
          <span className="hero-eyebrow host">{data.eyebrow}</span>
          <span className="hero-role-tag host">Host Portal</span>
        </div>
        <h1>{data.title}</h1>
        <p className="hero-description">{data.description}</p>
      </div>

      {/* Metrics Row */}
      <div className="stat-pills-row">
        {data.metrics.map(([val, label]) => (
          <div key={label} className="stat-pill host">
            <strong>{val}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>

      {/* Dynamic Sub-View Content */}
      {section === 'kyc' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <div className="flex-between" style={{ marginBottom: '16px' }}>
              <h3>Verified Host Documentation</h3>
              <span className="status-pill active">{data.statusBadge}</span>
            </div>
            <div className="data-table-vertical">
              {data.details.map((item) => (
                <div key={item.label} className="data-row-vertical">
                  <div>
                    <span className="label-dim">{item.label}</span>
                    <strong className="block-val">{item.value}</strong>
                  </div>
                  <span className="badge-verified">
                    <CheckCircle2 size={12} />
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'add-charger' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <div className="flex-between" style={{ marginBottom: '18px' }}>
              <h3>Registered Charging Hardware</h3>
              <button
                className="btn-primary-action host"
                onClick={() => alert('New charger listing wizard opened. Enter socket power and EB phase details.')}
              >
                <PlusCircle size={14} />
                <span>+ Add New Charger</span>
              </button>
            </div>

            <div className="chargers-list">
              {data.chargers.map((ch) => (
                <div key={ch.name} className="charger-list-item">
                  <div className="charger-icon-badge">
                    <Zap size={20} />
                  </div>
                  <div className="charger-content">
                    <h4>{ch.name}</h4>
                    <p className="text-muted">{ch.type} · {ch.access}</p>
                    <span className="rate-text">{ch.rate}</span>
                  </div>
                  <span className="status-pill active">{ch.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'slots' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <h3>Daily Operating Schedule & Quiet Hours</h3>
            <p className="text-muted" style={{ marginBottom: '16px' }}>
              Quiet hours prevent overnight vehicle ingress into residential neighborhoods while permitting daytime fast top-ups.
            </p>

            <div className="rules-table">
              {data.rules.map((rule) => (
                <div key={rule.rule} className="rule-row">
                  <div className="rule-info">
                    <Clock size={16} className="text-teal" />
                    <div>
                      <strong>{rule.rule}</strong>
                      <span className="text-muted block-val">{rule.time}</span>
                    </div>
                  </div>
                  <span className="policy-badge">{rule.policy}</span>
                  <span className="status-pill active">Enforced</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'checkin-codes' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <h3>Validate Arriving Driver PIN</h3>
            <p className="text-muted">
              Enter the 6-digit code shown on the driver&apos;s booking pass to authorize charging power.
            </p>

            <form onSubmit={handleVerifyCode} className="code-verify-form">
              <div className="code-input-group">
                <KeyRound size={20} className="input-icon" />
                <input
                  type="text"
                  maxLength={6}
                  placeholder="Enter 6-digit PIN (e.g. 482917)"
                  value={inputPin}
                  onChange={(e) => setInputPin(e.target.value)}
                  className="code-input"
                  required
                />
              </div>
              <button type="submit" className="btn-primary-action host">
                Verify & Unlock Socket
              </button>
            </form>

            {pinValidationResult && (
              <div className={`validation-alert ${pinValidationResult.success ? 'success' : 'error'}`}>
                {pinValidationResult.success ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                <span>{pinValidationResult.message}</span>
              </div>
            )}

            <h4 style={{ marginTop: '24px' }}>Recent Handshake Log</h4>
            <div className="data-table-vertical">
              {data.recentHandshakes.map((h) => (
                <div key={h.code} className="data-row-vertical">
                  <div>
                    <strong className="code-tag">{h.code}</strong>
                    <span className="driver-label">{h.driver}</span>
                    <small className="time-label">{h.time}</small>
                  </div>
                  <span className={`status-pill ${h.status === 'Success' ? 'active' : 'pending'}`}>
                    {h.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'pricing-hint' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <h3>AI Dynamic Tariff Guidance</h3>
            <p className="text-muted">
              Optimal charging rates calculated based on local solar supply, EB commercial tariff, and neighbor utilization.
            </p>

            <div className="pricing-hints-list">
              {data.hints.map((hint) => (
                <div key={hint.window} className="hint-card">
                  <div className="hint-top">
                    <strong>{hint.window}</strong>
                    <span className="price-tag">{hint.suggested}</span>
                  </div>
                  <p className="hint-reason">{hint.reason}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'earnings' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <h3>Settlement & Bank Payout History</h3>
            <div className="data-table-vertical">
              {data.payouts.map((p) => (
                <div key={p.ref} className="data-row-vertical">
                  <div>
                    <strong className="block-val">{p.amount}</strong>
                    <span className="text-muted">{p.status}</span>
                    <small className="time-label">{p.date} · Ref: {p.ref}</small>
                  </div>
                  <span className="status-pill active">Settled</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'reviews' && (
        <div className="section-cards-grid">
          <div className="detail-card">
            <h3>Driver Ratings & Reviews</h3>
            <div className="reviews-feed">
              {data.reviewsList.map((rev) => (
                <div key={rev.author} className="review-item">
                  <div className="review-header">
                    <strong>{rev.author}</strong>
                    <span className="rating-badge-gold">{rev.rating}</span>
                    <small className="time-label">{rev.date}</small>
                  </div>
                  <p className="review-body">{rev.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

