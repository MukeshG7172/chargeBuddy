'use client'

import { Download, Truck } from 'lucide-react'
import Pill from '@/components/common/Pill'
import { mockFleetVehicles } from '@/data/mockFleet'

export default function FleetSidebar({ selected = 0, onSelect = () => {} }) {
  return (
    <aside className="fleet-list">
      <div className="fleet-list-head">
        <div>
          <h2>Fleet today</h2>
          <p>Chennai hub · Fri 30 Oct</p>
        </div>
        <button
          className="top-icon"
          aria-label="Download fleet report"
          style={{ border: 0, background: 'none', color: 'inherit', cursor: 'pointer' }}
        >
          <Download size={17} />
        </button>
      </div>

      <div className="fleet-filters">
        <Pill active>All 21</Pill>
        <Pill>Moving 11</Pill>
        <Pill>Charging 5</Pill>
        <Pill>At risk 2</Pill>
      </div>

      {mockFleetVehicles.map((v, i) => {
        const isSelected = selected === i
        const isRisk = v.status === 'At risk'
        const isCharging = v.status === 'Charging'

        return (
          <button
            key={v.reg}
            onClick={() => onSelect(i)}
            className={`van-card ${isSelected ? 'selected' : ''}`}
          >
            <div className={`van-icon ${isRisk ? 'danger' : ''}`}>
              <Truck size={15} />
            </div>
            <div>
              <div className="row">
                <b>{v.reg}</b>
                <span className={`status-tag ${isRisk ? 'risk' : isCharging ? 'charging' : ''}`}>
                  {v.status}
                </span>
              </div>
              <p>
                {v.driver} · {v.stops}
              </p>
              <div className="battery">
                <span
                  style={{
                    width: `${v.battery}%`,
                    backgroundColor: isRisk ? 'var(--red)' : isCharging ? 'var(--gold)' : 'var(--green)',
                  }}
                />
              </div>
            </div>
          </button>
        )
      })}
    </aside>
  )
}

