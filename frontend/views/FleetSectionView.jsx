'use client'

import { useRouter } from 'next/navigation'
import { fleetSections } from '@/data/mockFleet'

export default function FleetSectionView({ section }) {
  const router = useRouter()
  const data = fleetSections[section] || fleetSections.vehicles

  return (
    <section className="fleet-section-page">
      <div className="section-toolbar">
        <div>
          <p className="eyebrow">{data.eyebrow}</p>
          <h1>{data.title}</h1>
          <p>{data.description}</p>
        </div>
        <div className="section-actions">
          <button onClick={() => router.push('/fleet')}>Back to live map</button>
          <button className="primary-small">+ Add new</button>
        </div>
      </div>

      <div className="section-metrics">
        {data.metrics.map(([value, label]) => (
          <div key={label}>
            <strong>{value}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>

      <div className="section-table">
        <div className="table-head">
          <span>Item</span>
          <span>Owner / schedule</span>
          <span>Details</span>
          <span>Status</span>
        </div>
        {data.rows.map(([item, owner, details, status]) => (
          <button
            className="table-row"
            key={item}
            onClick={() =>
              router.push(
                `/fleet/${section}/${item.toLowerCase().replaceAll(' ', '-')}`
              )
            }
          >
            <b>{item}</b>
            <span>{owner}</span>
            <span>{details}</span>
            <em
              className={
                status === 'At risk' || status === 'Review' ? 'warning' : ''
              }
            >
              {status}
            </em>
          </button>
        ))}
      </div>
    </section>
  )
}

