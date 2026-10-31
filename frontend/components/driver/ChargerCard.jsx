'use client'

import { PlugZap } from 'lucide-react'

export default function ChargerCard({ charger }) {
  return (
    <div className="charger-card">
      <div className={`charger-avatar ${charger.color || 'brown'}`}>
        <PlugZap size={20} />
      </div>
      <div className="charger-info">
        <div className="row">
          <b>{charger.name}</b>
          <strong>
            {charger.price}
            <small>/kWh</small>
          </strong>
        </div>
        <p>{charger.place}</p>
        <p className="muted">
          {charger.type} · {charger.power} · ★ {charger.rating}
        </p>
        <span className={`mini-status ${charger.status === 'Busy' ? 'busy' : ''}`}>
          {charger.status === 'Available' ? 'Compatible · ' : ''}
          {charger.time}
        </span>
      </div>
    </div>
  )
}

