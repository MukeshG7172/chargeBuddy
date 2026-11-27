'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { AlertTriangle, ArrowRight, Info, Loader2, MapPin } from 'lucide-react'
import { CONNECTOR_LABELS } from '@/components/driver/ChargerCard'
import useCharger from '@/components/driver/useCharger'

// Backend day numbering: 1 = Monday … 7 = Sunday
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const dayName = (day) => (day == null ? 'Every day' : (DAYS[day - 1] ?? `Day ${day}`))
const byDay = (a, b) => (a.dayOfWeek ?? 0) - (b.dayOfWeek ?? 0)

function Schedule({ title, entries, emptyText, renderTime }) {
  return (
    <div className="amenities-section">
      <h4>{title}</h4>
      {entries.length === 0 ? (
        <p className="sub-text">{emptyText}</p>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {[...entries].sort(byDay).map((entry, i) => (
            <li
              key={i}
              style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', padding: '8px 0', borderBottom: '1px solid #E4DED5', fontSize: '13px' }}
            >
              <span>{dayName(entry.dayOfWeek)}</span>
              <strong>{renderTime(entry)}</strong>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function ChargerDetailsView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const chargerId = searchParams.get('chargerId') || searchParams.get('id') || ''
  const { charger, error, loading, retry } = useCharger(chargerId)

  if (!charger) {
    return (
      <div className="section-cards-grid">
        <div className="detail-card main-info" role={error ? 'alert' : 'status'}>
          <div className="card-header-with-icon">
            <div className="icon-badge green">
              {loading ? <Loader2 size={22} className="cb-spin" /> : <AlertTriangle size={22} />}
            </div>
            <div className="header-info-text">
              <h2>
                {loading ? 'Loading charger…' : error ? 'Could not load this charger' : 'No charger selected'}
              </h2>
              <p className="sub-text">
                {loading ? 'Fetching live details.' : error || 'Pick a charger on the live map.'}
              </p>
            </div>
          </div>
          {!loading && (
            <div className="card-actions-row">
              {error && (
                <button type="button" className="btn-primary-action" onClick={retry}>
                  Try again
                </button>
              )}
              <button type="button" className="btn-secondary-action" onClick={() => router.push('/driver')}>
                ← Back to Live Map
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  const hourly = charger.pricingModel === 'PER_HOUR'
  const rate = hourly ? charger.pricePerHour : charger.pricePerKwh
  const isUnbookable = ['OFFLINE', 'MAINTENANCE'].includes(charger.status)
  const metrics = [
    [charger.powerOutputKw != null ? `${charger.powerOutputKw} kW` : '—', 'Power Output'],
    [CONNECTOR_LABELS[charger.connectorType] ?? charger.connectorType ?? '—', 'Connector'],
    [rate != null ? `₹${Number(rate).toFixed(2)}` : '—', hourly ? 'Tariff per hour' : 'Tariff per kWh'],
    [charger.status ?? '—', 'Status'],
  ]

  return (
    <div className="section-cards-grid">
      <div className="detail-card main-info">
        <div className="card-header-with-icon">
          <div className="icon-badge green">
            <MapPin size={22} />
          </div>
          <div className="header-info-text">
            <h2>{charger.title || 'Unnamed charger'}</h2>
            <p className="sub-text">{charger.address || 'Address not provided'}</p>
            <p className="sub-text">Host: {charger.hostName || '—'}</p>
          </div>
        </div>

        <div className="stat-pills-row">
          {metrics.map(([value, label]) => (
            <div key={label} className="stat-pill highlight">
              <strong>{value}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>

        <div className="host-instructions-card">
          <div className="instructions-header">
            <div className="instructions-icon-wrap">
              <Info size={18} />
            </div>
            <div>
              <h4>Host Access & Instructions</h4>
            </div>
          </div>
          <p className="instructions-body">
            {charger.accessInstructions || 'The host has not added access instructions.'}
          </p>
        </div>

        <Schedule
          title="Operating Hours"
          entries={charger.availabilitySlots ?? []}
          emptyText="No operating schedule set. Bookable at any time."
          renderTime={(s) => `${s.startTime} – ${s.endTime}`}
        />
        <Schedule
          title="Quiet Hours"
          entries={charger.quietHours ?? []}
          emptyText="No quiet hours set."
          renderTime={(q) => `${q.quietStart} – ${q.quietEnd}${q.reason ? ` · ${q.reason}` : ''}`}
        />

        {isUnbookable && (
          <p role="status" className="sub-text" style={{ color: '#B42323' }}>
            This charger is {charger.status.toLowerCase()} and cannot be booked right now.
          </p>
        )}

        <div className="card-actions-row">
          <button
            type="button"
            className="btn-primary-action"
            disabled={isUnbookable}
            style={isUnbookable ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
            onClick={() => router.push(`/driver/book?chargerId=${encodeURIComponent(charger.id)}`)}
          >
            <span>Continue to Step 2: Book Slot</span>
            <ArrowRight size={15} />
          </button>
          <button type="button" className="btn-secondary-action" onClick={() => router.push('/driver')}>
            ← Back to Live Map
          </button>
        </div>
      </div>
    </div>
  )
}
